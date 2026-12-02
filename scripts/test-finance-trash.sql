-- Transactional integration test: no real orders are changed and fixtures are rolled back.
begin;
do $$
declare id_value uuid:=gen_random_uuid(); saved public.finance_orders%rowtype; previous public.finance_orders%rowtype;
  party jsonb; payload jsonb; failed boolean; i integer;
begin
  if has_table_privilege('authenticated','public.finance_orders','DELETE') then raise exception 'Permanent deletion must not be granted'; end if;
  if has_function_privilege('anon','public.set_finance_item_trashed(uuid,integer,boolean,timestamptz)','EXECUTE') then raise exception 'Anonymous trash access'; end if;
  insert into public.finance_orders(id,status,sold_at,phone,delivery_info,items,delivery_fee,product_total,request_payload)
  values(id_value,'sold',now(),'test-only','{"deliveryDate":"2026-12-02"}',
    '[{"product_id":"duplicate","name":"Cake","section":"cake","quantity":1,"unit_price":12000,"unit_cost":null,"image":"cake.png","options":{"petName":"Luna"}},
      {"product_id":"duplicate","name":"Party","section":"party","quantity":2,"unit_price":3000,"unit_cost":1000,"image":"party.png","options":{"color":"purple"}},
      {"product_id":"available","name":"Available","section":"available","quantity":1,"unit_price":4500,"unit_cost":null,"image":"available.png","options":null}]',1000,22500,'{}');
  select * into saved from public.finance_orders where id=id_value;party:=saved.items->1;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
  failed:=false;
  begin perform public.set_finance_item_trashed(id_value,1,true,saved.updated_at);
  exception when others then if sqlerrm<>'Admin access required' then raise; end if;failed:=true;end;
  if not failed then raise exception 'Non-admin was allowed';end if;
  perform set_config('request.jwt.claim.sub','5d86c4c6-a328-47ae-8f8e-4fa97339de14',true);
  previous:=saved;
  perform public.set_finance_item_trashed(id_value,1,true,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  if saved.product_total<>16500 or saved.cake_total<>12000 or saved.party_total<>0 or saved.available_total<>4500 or saved.delivery_fee<>1000 then raise exception 'Trash totals wrong';end if;
  if ((saved.items->1)-'deleted_at'-'deleted_by')<>party or jsonb_array_length(saved.items)<>3 then raise exception 'Trash lost item fields or positions';end if;
  failed:=false;
  begin perform public.set_finance_item_trashed(id_value,1,false,previous.updated_at);
  exception when others then if sqlerrm not like 'Պատվերը փոփոխվել է%' then raise;end if;failed:=true;end;
  if not failed then raise exception 'Stale revision accepted';end if;
  payload:='{"phone":"test-only","address":"","nationality":"","notes":"Edited","deliveryDate":"2026-12-02","deliveryFee":1500,"items":[{"name":"Cake edited","quantity":1,"unit_price":13000,"unit_cost":null},{"name":"Must stay archived","quantity":0,"unit_price":0,"unit_cost":0},{"name":"Available","quantity":1,"unit_price":4500,"unit_cost":null}]}'::jsonb;
  previous:=saved;
  perform public.edit_finance_order(id_value,saved.updated_at,payload);
  select * into saved from public.finance_orders where id=id_value;
  if saved.product_total<>17500 or saved.party_total<>0 or saved.items->1<>previous.items->1 or saved.items->0->'options'<>previous.items->0->'options' then raise exception 'Editor changed trash or lost options';end if;
  failed:=false;
  begin perform public.edit_finance_order(id_value,saved.updated_at,jsonb_set(payload,'{items}','[]'));
  exception when others then if sqlerrm<>'Order items changed' then raise;end if;failed:=true;end;
  if not failed then raise exception 'Editor allowed removing archived lines';end if;
  perform public.set_finance_item_trashed(id_value,1,false,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  if saved.product_total<>23500 or saved.party_total<>6000 or saved.items->1<>party or saved.delivery_fee<>1500 or saved.status<>'sold' or saved.request_payload<>'{}'::jsonb then raise exception 'Restore lost original data or totals';end if;
  for i in 0..2 loop
    select * into saved from public.finance_orders where id=id_value;
    perform public.set_finance_item_trashed(id_value,i,true,saved.updated_at);
  end loop;
  select * into saved from public.finance_orders where id=id_value;
  if saved.product_total<>0 or saved.cake_total<>0 or saved.party_total<>0 or saved.available_total<>0 or saved.delivery_fee<>1500 then raise exception 'All-trash totals wrong';end if;
  update public.finance_orders set status='cancelled' where id=id_value;
  select * into saved from public.finance_orders where id=id_value;
  perform public.set_finance_item_trashed(id_value,1,false,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  if saved.status<>'cancelled' or saved.items->1<>party then raise exception 'Restoration changed order status';end if;
  -- Delivery has its own recoverable archive, independent from product lines.
  update public.finance_orders set status='sold' where id=id_value;
  select * into saved from public.finance_orders where id=id_value;
  previous:=saved;
  perform public.set_finance_delivery_trashed(id_value,true,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  if saved.delivery_fee<>0 or (saved.delivery_trash->>'amount')::numeric<>1500 or saved.items<>previous.items or saved.product_total<>previous.product_total then raise exception 'Delivery trash changed products or lost amount';end if;
  failed:=false;
  begin perform public.set_finance_delivery_trashed(id_value,false,previous.updated_at);
  exception when others then if sqlerrm not like 'Պատվերը փոփոխվել է%' then raise;end if;failed:=true;end;
  if not failed then raise exception 'Stale delivery restore accepted';end if;
  payload:=jsonb_set(payload,'{items}',(select jsonb_agg(jsonb_build_object('name',value->'name','quantity',value->'quantity','unit_price',value->'unit_price','unit_cost',value->'unit_cost')) from jsonb_array_elements(saved.items)));
  payload:=jsonb_set(payload,'{deliveryFee}','999');
  perform public.edit_finance_order(id_value,saved.updated_at,payload);
  select * into saved from public.finance_orders where id=id_value;
  if saved.delivery_fee<>0 or (saved.delivery_trash->>'amount')::numeric<>1500 then raise exception 'Editor overwrote archived delivery';end if;
  perform public.set_finance_delivery_trashed(id_value,false,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  if saved.delivery_fee<>1500 or saved.delivery_trash is not null then raise exception 'Delivery restore failed';end if;
  -- Preparation classification edits never overwrite a recipe or photo.
  perform public.set_finance_item_trashed(id_value,0,false,saved.updated_at);
  select * into saved from public.finance_orders where id=id_value;
  payload:=jsonb_set(payload,'{items,0,preparation}','{"size":"MINI","photo":false,"donutCount":null}');
  previous:=saved;
  perform public.edit_finance_order(id_value,saved.updated_at,payload);
  select * into saved from public.finance_orders where id=id_value;
  if saved.items#>>'{0,preparation,size}'<>'MINI' or saved.items#>'{0,options}'<>previous.items#>'{0,options}' then raise exception 'Preparation classification lost recipe';end if;
  if has_function_privilege('anon','public.set_finance_delivery_trashed(uuid,boolean,timestamptz)','EXECUTE') then raise exception 'Anonymous delivery trash access';end if;
end $$;
rollback;
select 'passed: trash, restore, edit, totals, snapshots, concurrency, permissions and cancelled orders; fixtures rolled back' as result;
