create or replace function public.edit_finance_order(p_id uuid, p_expected_updated_at timestamptz, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare saved public.finance_orders%rowtype; entry jsonb; original jsonb; result_items jsonb:='[]';
  quantity_value integer; price_value numeric; cost_value numeric; fee numeric; total numeric:=0;
  date_value date; ordinal integer:=0;
begin
  if auth.uid() is distinct from '5d86c4c6-a328-47ae-8f8e-4fa97339de14'::uuid then raise exception 'Admin access required'; end if;
  select * into saved from public.finance_orders where id=p_id for update;
  if not found then raise exception 'Order not found'; end if;
  if p_expected_updated_at is null or saved.updated_at is distinct from p_expected_updated_at then
    raise exception 'Պատվերը փոփոխվել է։ Թարմացրու ցուցակը և կրկին փորձիր։'; end if;
  if jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>250000
    or jsonb_typeof(p_payload->'items') is distinct from 'array' then raise exception 'Invalid order'; end if;
  if jsonb_array_length(p_payload->'items')<>jsonb_array_length(saved.items) then raise exception 'Order items changed'; end if;
  if length(coalesce(p_payload->>'phone',''))>50 or length(coalesce(p_payload->>'address',''))>500
    or length(coalesce(p_payload->>'notes',''))>2000 or length(coalesce(p_payload->>'nationality',''))>100
    then raise exception 'Customer details too long'; end if;
  if coalesce(p_payload->>'deliveryDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid delivery date'; end if;
  date_value:=(p_payload->>'deliveryDate')::date;
  if jsonb_typeof(p_payload->'deliveryFee') is distinct from 'number' then raise exception 'Invalid delivery fee'; end if;
  fee:=(p_payload->>'deliveryFee')::numeric;
  if fee<0 or fee>9999999999.99 then raise exception 'Invalid delivery fee'; end if;
  if saved.delivery_trash is not null then fee:=0; end if;
  for entry in select value from jsonb_array_elements(p_payload->'items') loop
    original:=saved.items->ordinal;
    -- Archived lines are retained byte-for-byte and cannot be modified or removed by this editor.
    if nullif(original->>'deleted_at','') is not null then
      result_items:=result_items||jsonb_build_array(original);
      ordinal:=ordinal+1;
      continue;
    end if;
    if length(trim(coalesce(entry->>'name',''))) not between 1 and 200
      or jsonb_typeof(entry->'quantity') is distinct from 'number'
      or jsonb_typeof(entry->'unit_price') is distinct from 'number'
      or (entry->>'quantity')::numeric<>trunc((entry->>'quantity')::numeric)
      then raise exception 'Invalid item'; end if;
    quantity_value:=(entry->>'quantity')::integer;
    price_value:=(entry->>'unit_price')::numeric;
    if quantity_value not between 1 and 10000 or price_value<0 or price_value>9999999999.99 then raise exception 'Invalid quantity or price'; end if;
    cost_value:=null;
    if original->>'section'='party' then
      cost_value:=nullif(entry->>'unit_cost','')::numeric;
      if cost_value<0 or cost_value>9999999999.99 then raise exception 'Invalid unit cost'; end if;
    end if;
    total:=total+round(price_value,2)*quantity_value;
    if total>999999999999.99 then raise exception 'Order total too large'; end if;
    result_items:=result_items||jsonb_build_array(original||jsonb_build_object(
      'name',trim(entry->>'name'),'quantity',quantity_value,'unit_price',round(price_value,2),'unit_cost',round(cost_value,2)));
    if original->>'section'<>'party' and entry ? 'preparation' then
      if jsonb_typeof(entry->'preparation') is distinct from 'object'
        or coalesce(entry#>>'{preparation,size}','?') not in ('','MINI','MIDI','STANDARD','DONUT')
        or jsonb_typeof(entry#>'{preparation,photo}') is distinct from 'boolean'
        then raise exception 'Invalid preparation details'; end if;
      if entry#>>'{preparation,size}'='DONUT' and coalesce(entry#>>'{preparation,donutCount}','') not in ('2','4','6') then raise exception 'Invalid donut count'; end if;
      result_items:=jsonb_set(result_items,array[ordinal::text,'preparation'],
        jsonb_build_object('size',entry#>>'{preparation,size}','photo',entry#>'{preparation,photo}','donutCount',entry#>'{preparation,donutCount}'),true);
    end if;
    ordinal:=ordinal+1;
  end loop;
  update public.finance_orders set phone=trim(coalesce(p_payload->>'phone','')),
    business_date=date_value,items=result_items,delivery_fee=round(fee,2),product_total=total,
    delivery_info=saved.delivery_info||jsonb_build_object('deliveryDate',date_value::text,
      'deliveryAddress',trim(coalesce(p_payload->>'address','')),'notes',coalesce(p_payload->>'notes',''),
      'nationality',trim(coalesce(p_payload->>'nationality','')),'month',to_char(date_value,'YYYY-MM'))
    where id=p_id;
  return p_id;
end;
$$;
revoke all on function public.edit_finance_order(uuid,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.edit_finance_order(uuid,timestamptz,jsonb) to authenticated;
