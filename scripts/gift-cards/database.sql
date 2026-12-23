\set ON_ERROR_STOP on
select set_config('request.jwt.claim.role','service_role',false);
select set_config('request.jwt.claim.sub','5d86c4c6-a328-47ae-8f8e-4fa97339de14',false);
do $$
declare batch jsonb;c uuid;card text;key uuid:=gen_random_uuid();r jsonb;o uuid:=gen_random_uuid();o2 uuid:=gen_random_uuid();before_balance bigint;
begin
 if has_table_privilege('anon','gift_cards','SELECT') or has_table_privilege('authenticated','gift_cards','UPDATE') then raise exception 'RLS/grant failure';end if;
 if has_function_privilege('anon','gift_verify(text,text,text)','EXECUTE') then raise exception 'Public PIN RPC';end if;
 batch:=public.gift_create_batch('[{"token":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","pin":"12345678"}]','5d86c4c6-a328-47ae-8f8e-4fa97339de14',key);c:=(batch->0->>'id')::uuid;card:=batch->0->>'card_number';
 if (select balance<>0 or status<>'inactive' or pin_hash='12345678' from gift_cards where id=c) then raise exception 'Initial state/hash';end if;
 r:=public.gift_verify(card,'11111111','test1');if r->>'error'<>'INVALID_PIN' then raise exception 'Wrong PIN';end if;
 r:=public.gift_submit_order(o,'{"items":[{"price":12000,"quantity":1}]}',card,'12345678','test2',12000);if r->>'error'<>'UNAVAILABLE' then raise exception 'Inactive card accepted';end if;
 key:=gen_random_uuid();perform public.gift_admin_update(c,'activation',20000,null,key,'5d86c4c6-a328-47ae-8f8e-4fa97339de14');perform public.gift_admin_update(c,'activation',20000,null,key,'5d86c4c6-a328-47ae-8f8e-4fa97339de14');
 if (select balance from gift_cards where id=c)<>20000 then raise exception 'Idempotency activation';end if;
 r:=public.gift_submit_order(o,'{"items":[{"price":12000,"quantity":1}]}',card,'12345678','test3',12000);if r->>'id'<>o::text then raise exception 'Order submit';end if;
 if (select balance from gift_cards where id=c)<>20000 then raise exception 'Premature charge';end if;
 update finance_orders set status='sold' where id=o;
 update finance_orders set status='sold' where id=o;
 if (select balance from gift_cards where id=c)<>8000 or (select count(*) from gift_card_transactions where type='purchase')<>1 then raise exception 'Capture/retry';end if;
 r:=public.gift_submit_order(o2,'{"items":[{"price":25000,"quantity":1}]}',card,'12345678','test4',25000);if (r->>'giftAmount')::bigint<>8000 then raise exception 'Partial authorization';end if;
 update finance_orders set status='sold' where id=o2;
 if (select balance from gift_cards where id=c)<>0 or (select gift_card_amount from finance_orders where id=o2)<>8000 then raise exception 'Partial capture';end if;
 update finance_orders set status='cancelled' where id=o;update finance_orders set status='cancelled' where id=o;
 if (select balance from gift_cards where id=c)<>12000 then raise exception 'Refund/retry';end if;
 key:=gen_random_uuid();perform public.gift_admin_update(c,'top_up',5000,null,key,'5d86c4c6-a328-47ae-8f8e-4fa97339de14');perform public.gift_admin_update(c,'top_up',5000,null,key,'5d86c4c6-a328-47ae-8f8e-4fa97339de14');
 if (select balance from gift_cards where id=c)<>17000 then raise exception 'Top up/retry';end if;
 perform public.gift_admin_update(c,'block',null,null,gen_random_uuid(),'5d86c4c6-a328-47ae-8f8e-4fa97339de14');
 r:=public.gift_submit_order(gen_random_uuid(),'{"items":[{"price":1000,"quantity":1}]}',card,'12345678','test5',1000);if r->>'error'<>'UNAVAILABLE' then raise exception 'Blocked accepted';end if;
 perform public.gift_admin_update(c,'unblock',null,null,gen_random_uuid(),'5d86c4c6-a328-47ae-8f8e-4fa97339de14');
 update gift_cards set expires_at=now()-interval '1 day' where id=c;
 r:=public.gift_submit_order(gen_random_uuid(),'{"items":[{"price":1000,"quantity":1}]}',card,'12345678','test6',1000);if r->>'error'<>'UNAVAILABLE' then raise exception 'Expired accepted';end if;
 update gift_cards set expires_at=null where id=c;
 for i in 1..11 loop r:=public.gift_verify(card,'11111111','rate-test');end loop;
 if r->>'error'<>'RATE_LIMIT' then raise exception 'Rate limiting';end if;
 raise notice 'PASS inactive, activation, top-up, PIN, partial/full capture, refund, retries, blocked, expired, RLS, rate limits';
end;$$;
