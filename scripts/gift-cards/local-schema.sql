-- LOCAL TEST DATABASE ONLY. Minimal existing-order dependencies, not production DDL.
create schema auth;create schema extensions;create extension pgcrypto with schema extensions;
do $$begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon;end if;if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated;end if;if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls;end if;end;$$;
create function auth.role() returns text language sql as $$select current_setting('request.jwt.claim.role',true)$$;
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create table public.finance_orders(id uuid primary key,status text default 'pending',items jsonb default '[]',product_total numeric not null,delivery_info jsonb default '{}',delivery_fee numeric default 0,request_payload jsonb);
create function public.submit_website_order(p_id uuid,p_payload jsonb) returns uuid language plpgsql as $$
begin
 if exists(select 1 from public.finance_orders where id=p_id) then
  if (select request_payload from public.finance_orders where id=p_id) is distinct from p_payload then raise exception 'Checkout key reused';end if;
  return p_id;
 end if;
 insert into public.finance_orders(id,product_total,request_payload) values(p_id,(select sum((v->>'price')::numeric*(v->>'quantity')::integer) from jsonb_array_elements(p_payload->'items')v),p_payload);return p_id;
end;$$;
