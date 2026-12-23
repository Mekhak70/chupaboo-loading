-- Apply only after the owner's explicit production approval.
create sequence public.gift_card_number_seq;
create function public.gift_card_next_number() returns text language sql volatile set search_path='' as $$select lpad(n,greatest(6,length(n)),'0') from (select nextval('public.gift_card_number_seq')::text n)s;$$;
revoke all on function public.gift_card_next_number() from public,anon,authenticated;
grant execute on function public.gift_card_next_number() to service_role;
create table public.gift_cards (
 id uuid primary key default gen_random_uuid(),
 card_number text not null unique default ('CH-'||public.gift_card_next_number()),
 public_token text not null unique check(length(public_token)>=40),
 pin_hash text not null,
 initial_amount bigint not null default 0 check(initial_amount>=0),
 balance bigint not null default 0 check(balance>=0),
 currency text not null default 'AMD' check(currency='AMD'),
 status text not null default 'inactive' check(status in ('inactive','active','depleted','blocked','expired')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 activated_at timestamptz,expires_at timestamptz,
 constraint gift_inactive_zero check(status<>'inactive' or (balance=0 and initial_amount=0 and activated_at is null)),
 constraint gift_active_activated check(status not in ('active','depleted') or activated_at is not null)
);
create index gift_cards_status_idx on public.gift_cards(status,created_at desc);
create table public.gift_card_transactions (
 id uuid primary key default gen_random_uuid(),gift_card_id uuid not null references public.gift_cards(id),
 type text not null check(type in ('activation','top_up','purchase','refund','adjustment')),
 amount bigint not null check(amount<>0),balance_before bigint not null check(balance_before>=0),
 balance_after bigint not null check(balance_after>=0),order_id uuid references public.finance_orders(id),
 idempotency_key text not null unique,description text not null default '',created_by uuid,
 created_at timestamptz not null default now(),
 check(balance_after=balance_before+amount),
 check((type in ('activation','top_up','refund') and amount>0) or (type='purchase' and amount<0) or type='adjustment')
);
create index gift_transactions_card_idx on public.gift_card_transactions(gift_card_id,created_at desc);
create index gift_transactions_order_idx on public.gift_card_transactions(order_id) where order_id is not null;
create table public.gift_card_audit (
 id uuid primary key default gen_random_uuid(),gift_card_id uuid references public.gift_cards(id),
 action text not null,details jsonb not null default '{}',created_by uuid,created_at timestamptz not null default now()
);
create unique index gift_audit_key_idx on public.gift_card_audit((details->>'key')) where details ? 'key';
create index gift_audit_card_idx on public.gift_card_audit(gift_card_id,created_at desc);
-- No raw IP or PIN is kept. Shared counters work across server instances.
create table public.gift_card_rate_limits (key text primary key,window_start timestamptz not null,attempts integer not null);
create index gift_rate_window_idx on public.gift_card_rate_limits(window_start);
create table public.gift_card_orders (
 order_id uuid primary key references public.finance_orders(id),gift_card_id uuid not null references public.gift_cards(id),
 authorized_amount bigint not null check(authorized_amount>0),applied_amount bigint not null default 0 check(applied_amount>=0),
 state text not null default 'pending' check(state in ('pending','captured','refunded','cancelled')),
 revision integer not null default 0,created_at timestamptz not null default now(),
 check(applied_amount<=authorized_amount),
 check((state='captured' and applied_amount>0) or (state<>'captured' and applied_amount=0))
);
create index gift_card_orders_card_idx on public.gift_card_orders(gift_card_id);
alter table public.finance_orders add column gift_card_amount bigint not null default 0 check(gift_card_amount>=0);
-- No browser role can read the PIN hash or write a financial table.
alter table public.gift_cards enable row level security;
alter table public.gift_card_transactions enable row level security;
alter table public.gift_card_orders enable row level security;
alter table public.gift_card_rate_limits enable row level security;
alter table public.gift_card_audit enable row level security;
revoke all on public.gift_cards,public.gift_card_transactions,public.gift_card_orders,public.gift_card_rate_limits,public.gift_card_audit from public,anon,authenticated;
grant select,insert,update,delete on public.gift_cards,public.gift_card_transactions,public.gift_card_orders,public.gift_card_rate_limits,public.gift_card_audit to service_role;
grant usage,select on sequence public.gift_card_number_seq to service_role;

create function public.gift_service_only() returns void language plpgsql set search_path='' as $$
begin if auth.role() is distinct from 'service_role' then raise exception 'Server access required';end if;end;$$;

create function public.gift_rate_limit(p_key text) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 perform public.gift_service_only();
 insert into public.gift_card_rate_limits values(p_key,now(),1)
 on conflict(key) do update set attempts=case when gift_card_rate_limits.window_start<now()-interval '15 minutes' then 1 else gift_card_rate_limits.attempts+1 end,
 window_start=case when gift_card_rate_limits.window_start<now()-interval '15 minutes' then now() else gift_card_rate_limits.window_start end
 returning attempts into n;
 delete from public.gift_card_rate_limits where key in (select key from public.gift_card_rate_limits where window_start<now()-interval '1 day' limit 100);
 return n<=10;
end;$$;

create function public.gift_verify(p_identifier text,p_pin text,p_client text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.gift_cards%rowtype; ip_ok boolean;card_ok boolean;
begin
 perform public.gift_service_only();
 ip_ok:=public.gift_rate_limit('ip:'||p_client);
 if not ip_ok then return jsonb_build_object('error','RATE_LIMIT');end if;
 card_ok:=public.gift_rate_limit('card:'||p_identifier);
 if not ip_ok or not card_ok then return jsonb_build_object('error','RATE_LIMIT');end if;
 select * into c from public.gift_cards where card_number=upper(p_identifier) or public_token=p_identifier;
 if not found or p_pin is null or p_pin !~ '^[0-9]{8}$' then return jsonb_build_object('error','INVALID_PIN');end if;
 if extensions.crypt(p_pin,c.pin_hash)<>c.pin_hash then return jsonb_build_object('error','INVALID_PIN');end if;
 return jsonb_build_object('id',c.id,'card_number',c.card_number,'balance',c.balance,'currency',c.currency,
  'status',case when c.expires_at<=now() then 'expired' else c.status end,'expires_at',c.expires_at);
end;$$;

create function public.gift_create_batch(p_cards jsonb,p_actor uuid,p_key uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare entry jsonb;c public.gift_cards%rowtype; result jsonb:='[]';
begin
 perform public.gift_service_only();
 if p_actor is distinct from '5d86c4c6-a328-47ae-8f8e-4fa97339de14'::uuid then raise exception 'Admin required';end if;
 if jsonb_typeof(p_cards)<>'array' or jsonb_array_length(p_cards) not between 1 and 500 then raise exception 'Invalid batch';end if;
 -- A lost response must not generate a second print batch. Raw PINs cannot be recovered.
 perform pg_advisory_xact_lock(hashtextextended(p_key::text,1));
 if exists(select 1 from public.gift_card_audit where action='batch' and details->>'key'=p_key::text) then raise exception 'Batch already created. PINs are not recoverable.';end if;
 for entry in select value from jsonb_array_elements(p_cards) loop
  if entry->>'pin' !~ '^[0-9]{8}$' or length(entry->>'token')<40 then raise exception 'Invalid secret';end if;
  insert into public.gift_cards(public_token,pin_hash) values(entry->>'token',extensions.crypt(entry->>'pin',extensions.gen_salt('bf',10))) returning * into c;
  insert into public.gift_card_audit(gift_card_id,action,created_by) values(c.id,'created',p_actor);
  result:=result||jsonb_build_array(jsonb_build_object('id',c.id,'card_number',c.card_number,'public_token',c.public_token,'pin',entry->>'pin','status',c.status,'balance',0));
 end loop;
 insert into public.gift_card_audit(action,details,created_by) values('batch',jsonb_build_object('key',p_key,'count',jsonb_array_length(p_cards)),p_actor);
 return result;
end;$$;

create function public.gift_admin_update(p_id uuid,p_action text,p_amount bigint,p_expires timestamptz,p_key uuid,p_actor uuid,p_description text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.gift_cards%rowtype;t public.gift_card_transactions%rowtype;delta bigint;
begin
 perform public.gift_service_only();
 if p_actor is distinct from '5d86c4c6-a328-47ae-8f8e-4fa97339de14'::uuid then raise exception 'Admin required';end if;
 select * into c from public.gift_cards where id=p_id for update;if not found then raise exception 'Card not found';end if;
 if exists(select 1 from public.gift_card_audit where details->>'key'=p_key::text) then
  if not exists(select 1 from public.gift_card_audit where details->>'key'=p_key::text and gift_card_id=c.id and action=p_action and details->>'amount' is not distinct from p_amount::text and details->>'expires_at' is not distinct from to_jsonb(p_expires)#>>'{}') then raise exception 'Idempotency key reused';end if;
  return jsonb_build_object('id',c.id,'balance',c.balance,'status',c.status);
 end if;
 if length(p_description)>500 then raise exception 'Description too long';end if;
 if p_action in ('activation','top_up') then
  if p_amount is null or p_amount not between 1 and 10000000 then raise exception 'Amount must be 1–10000000 AMD';end if;
  if p_action='activation' and c.status<>'inactive' then raise exception 'Already activated';end if;
  if p_action='top_up' and (c.status not in ('active','depleted') or c.expires_at<=now()) then raise exception 'Card is not available';end if;
  if p_action='activation' and p_expires<=now() then raise exception 'Expiry is in the past';end if;
  delta:=p_amount;
  insert into public.gift_card_transactions(gift_card_id,type,amount,balance_before,balance_after,idempotency_key,created_by,description)
   values(c.id,p_action,delta,c.balance,c.balance+delta,p_key::text,p_actor,p_description);
  update public.gift_cards set balance=balance+delta,status='active',updated_at=now(),
   initial_amount=case when p_action='activation' then delta else initial_amount end,
   activated_at=coalesce(activated_at,now()),expires_at=case when p_action='activation' then p_expires else expires_at end where id=c.id;
 elsif p_action='block' then
  update public.gift_cards set status='blocked',updated_at=now() where id=c.id;
 elsif p_action='unblock' then
  if c.status<>'blocked' then raise exception 'Card is not blocked';end if;
  update public.gift_cards set status=case when expires_at<=now() then 'expired' when activated_at is null then 'inactive' when balance=0 then 'depleted' else 'active' end,updated_at=now() where id=c.id;
 elsif p_action='expiry' then
  if p_expires<=now() then raise exception 'Expiry is in the past';end if;
  update public.gift_cards set expires_at=p_expires,status=case when status='expired' then case when balance>0 then 'active' else 'depleted' end else status end,updated_at=now() where id=c.id;
 else raise exception 'Invalid action';end if;
 insert into public.gift_card_audit(gift_card_id,action,created_by,details) values(c.id,p_action,p_actor,jsonb_build_object('key',p_key,'amount',p_amount,'expires_at',p_expires,'description',p_description));
 select * into c from public.gift_cards where id=p_id;
 return jsonb_build_object('id',c.id,'balance',c.balance,'status',c.status);
end;$$;

-- Private server endpoint verifies PIN and records authorization without spending.
create function public.gift_submit_order(p_id uuid,p_payload jsonb,p_identifier text,p_pin text,p_client text,p_eligible bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare verified jsonb;c public.gift_cards%rowtype;o public.gift_card_orders%rowtype;amount bigint;
begin
 perform public.gift_service_only();
 verified:=public.gift_verify(p_identifier,p_pin,p_client);
 if verified ? 'error' then return verified;end if;
 select * into c from public.gift_cards where id=(verified->>'id')::uuid;
 if c.status<>'active' or c.expires_at<=now() then return jsonb_build_object('error','UNAVAILABLE');end if;
 if p_eligible is null or p_eligible<1 or c.balance<1 then return jsonb_build_object('error','NO_BALANCE');end if;
 amount:=least(p_eligible,c.balance);
 perform public.submit_website_order(p_id,p_payload);
 -- Order lock always precedes intent lookup; the card lock also serializes same-card retries.
 perform 1 from public.finance_orders where id=p_id for update;
 select * into c from public.gift_cards where id=(verified->>'id')::uuid for update;
 if c.status<>'active' or c.expires_at<=now() then raise exception 'Gift card unavailable';end if;
 amount:=least(p_eligible,c.balance);
 if amount<1 then raise exception 'No balance';end if;
 select * into o from public.gift_card_orders where order_id=p_id;
 if found then
  if o.gift_card_id<>c.id then raise exception 'Order already linked to another card';end if;
  return jsonb_build_object('id',p_id,'giftAmount',o.authorized_amount);
 end if;
 if (select status from public.finance_orders where id=p_id)<>'pending' then raise exception 'Order is not pending';end if;
 insert into public.gift_card_orders(order_id,gift_card_id,authorized_amount) values(p_id,c.id,amount);
 update public.finance_orders set delivery_info=delivery_info||jsonb_build_object('gift_card',jsonb_build_object('card_number',c.card_number,'authorized_amount',amount)) where id=p_id;
 return jsonb_build_object('id',p_id,'giftAmount',amount);
end;$$;

-- Runs inside the existing admin status transaction. Row locks prevent double spending.
create function public.gift_order_settlement() returns trigger language plpgsql security definer set search_path='' as $$
declare o public.gift_card_orders%rowtype;c public.gift_cards%rowtype;amount bigint;key text;
begin
 if new.status=old.status then return new;end if;
 select * into o from public.gift_card_orders where order_id=new.id for update;if not found then return new;end if;
 select * into c from public.gift_cards where id=o.gift_card_id for update;
 if new.status='sold' and o.state<>'captured' then
  if c.status<>'active' or c.expires_at<=now() then raise exception 'Gift card unavailable';end if;
  amount:=least(o.authorized_amount,floor(new.product_total)::bigint);
  if amount<1 or c.balance<amount then raise exception 'Gift card balance insufficient; do not confirm sale';end if;
  key:='order:'||new.id::text||':purchase:'||(o.revision+1)::text;
  insert into public.gift_card_transactions(gift_card_id,type,amount,balance_before,balance_after,order_id,idempotency_key,created_by)
   values(c.id,'purchase',-amount,c.balance,c.balance-amount,new.id,key,auth.uid());
  update public.gift_cards set balance=balance-amount,status=case when balance=amount then 'depleted' else 'active' end,updated_at=now() where id=c.id;
  update public.gift_card_orders set state='captured',applied_amount=amount,revision=revision+1 where order_id=new.id;
  insert into public.gift_card_audit(gift_card_id,action,created_by,details) values(c.id,'purchase',auth.uid(),jsonb_build_object('order_id',new.id,'amount',amount));
  new.delivery_info:=new.delivery_info||jsonb_build_object('gift_card',jsonb_build_object('card_number',c.card_number,'amount',amount,'authorized_amount',o.authorized_amount,'state','captured'));
  new.gift_card_amount:=amount;
 elsif new.status='cancelled' then
  if o.state='captured' then
   key:='order:'||new.id::text||':refund:'||o.revision::text;
   insert into public.gift_card_transactions(gift_card_id,type,amount,balance_before,balance_after,order_id,idempotency_key,created_by)
    values(c.id,'refund',o.applied_amount,c.balance,c.balance+o.applied_amount,new.id,key,auth.uid());
   update public.gift_cards set balance=balance+o.applied_amount,status=case when status='depleted' then 'active' else status end,updated_at=now() where id=c.id;
   update public.gift_card_orders set state='refunded',applied_amount=0 where order_id=new.id;
  else update public.gift_card_orders set state='cancelled' where order_id=new.id;end if;
  insert into public.gift_card_audit(gift_card_id,action,created_by,details) values(c.id,'cancelled',auth.uid(),jsonb_build_object('order_id',new.id));
  new.delivery_info:=new.delivery_info||jsonb_build_object('gift_card',jsonb_build_object('card_number',c.card_number,'amount',0,'authorized_amount',o.authorized_amount,'state','cancelled'));
  new.gift_card_amount:=0;
 end if;
 return new;
end;$$;
create trigger gift_order_settlement before update of status on public.finance_orders for each row execute function public.gift_order_settlement();

create function public.gift_stats() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform public.gift_service_only();
 return (select jsonb_build_object('total',count(*),'active',count(*) filter(where status='active' and (expires_at is null or expires_at>now())),
  'inactive',count(*) filter(where status='inactive'),'balance',coalesce(sum(balance),0)) from public.gift_cards)
  ||(select jsonb_build_object('sold',coalesce(sum(amount) filter(where type='activation'),0),'used',-coalesce(sum(amount) filter(where type='purchase'),0)-coalesce(sum(amount) filter(where type='refund'),0),'topUps',coalesce(sum(amount) filter(where type='top_up'),0)) from public.gift_card_transactions);
end;$$;
-- Only explicitly authenticated server routes may call these helpers.
revoke all on function public.gift_service_only(),public.gift_rate_limit(text),public.gift_verify(text,text,text),public.gift_create_batch(jsonb,uuid,uuid),public.gift_admin_update(uuid,text,bigint,timestamptz,uuid,uuid,text),public.gift_submit_order(uuid,jsonb,text,text,text,bigint),public.gift_stats(),public.gift_order_settlement() from public,anon,authenticated;
grant execute on function public.gift_service_only(),public.gift_rate_limit(text),public.gift_verify(text,text,text),public.gift_create_batch(jsonb,uuid,uuid),public.gift_admin_update(uuid,text,bigint,timestamptz,uuid,uuid,text),public.gift_submit_order(uuid,jsonb,text,text,text,bigint),public.gift_stats() to service_role;

-- Captured gift payments must be reversed before changing the sale's financial lines.
create function public.gift_guard_sale_edit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.gift_card_amount>0 and (new.items is distinct from old.items or new.product_total is distinct from old.product_total) then
  raise exception 'Cancel the gift-card sale before changing its items or price';
 end if;
 return new;
end;$$;
create trigger gift_guard_sale_edit before update of items,product_total on public.finance_orders for each row execute function public.gift_guard_sale_edit();
revoke all on function public.gift_guard_sale_edit() from public,anon,authenticated;

create function public.gift_immutable_ledger() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Gift card audit and transactions are immutable';end;$$;
create trigger gift_immutable_transactions before update or delete on public.gift_card_transactions for each row execute function public.gift_immutable_ledger();
create trigger gift_immutable_audit before update or delete on public.gift_card_audit for each row execute function public.gift_immutable_ledger();
revoke all on function public.gift_immutable_ledger() from public,anon,authenticated;
