alter table public.promo_codes add column if not exists reusable boolean not null default false, add column if not exists expires_at timestamptz;
alter table public.promo_codes drop constraint promo_codes_code_check;
alter table public.promo_codes add constraint promo_codes_code_check check (code ~ '^[A-ZԱ-Ֆ0-9_-]{3,40}$');
create or replace function public.promo_submit_order(p_code text,p_percent integer,p_scope text,p_id uuid,p_payload jsonb,p_gift jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $function$
declare c public.promo_codes%rowtype; result jsonb;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Server access required';end if;
 select * into c from public.promo_codes where code=p_code for update;
 if not found then return jsonb_build_object('error','PROMO_UNAVAILABLE');end if;
 -- Persisted orders may retry even after expiry; the original payload is verified downstream.
 if c.order_id=p_id or exists(select 1 from public.finance_orders where id=p_id and delivery_info->'promo_code'->>'code'=p_code) then
  perform public.submit_website_order(p_id,p_payload);
  if p_gift is not null then
   result:=public.gift_submit_order(p_id,p_payload,p_gift->>'identifier',p_gift->>'pin',p_gift->>'client',(p_gift->>'eligible')::bigint);
   if result ? 'error' then raise exception 'Gift payment failed';end if;
   return result;
  end if;
  return jsonb_build_object('id',p_id);
 end if;
 if not c.active or (not c.reusable and c.used_at is not null) or (c.expires_at is not null and c.expires_at<=now()) then return jsonb_build_object('error','PROMO_UNAVAILABLE');end if;
 if c.percent<>p_percent or c.scope<>p_scope then return jsonb_build_object('error','PROMO_CHANGED');end if;
 if exists(select 1 from public.finance_orders where id=p_id) then return jsonb_build_object('error','ORDER_EXISTS');end if;
 if p_gift is not null then
  result:=public.gift_submit_order(p_id,p_payload,p_gift->>'identifier',p_gift->>'pin',p_gift->>'client',(p_gift->>'eligible')::bigint);
  if result ? 'error' then return result;end if;
 else
  perform public.submit_website_order(p_id,p_payload);result:=jsonb_build_object('id',p_id);
 end if;
 update public.finance_orders set delivery_info=delivery_info||jsonb_build_object('promo_code',p_payload->'delivery'->'promo_code') where id=p_id;
 if not c.reusable then update public.promo_codes set used_at=now(),order_id=p_id where id=c.id;end if;
 return result;
end;$function$;
