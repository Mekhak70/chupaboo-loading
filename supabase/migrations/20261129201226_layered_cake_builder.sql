-- Each layered product owns its layer appearances, top designs and pricing rules.
create function public.valid_layered_cake_config(config jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare group_key text; part jsonb; price_key text; price_value jsonb; ids text[];
begin
  if config is null or jsonb_typeof(config)<>'object'
    or not(config ?& array['minLayers','maxLayers','pricing','ingredientExtras','layers','toppings'])
    or octet_length(config::text)>250000
    or jsonb_typeof(config->'minLayers') is distinct from 'number'
    or (config->>'minLayers')::numeric<1
    or (config->>'minLayers')::numeric<>trunc((config->>'minLayers')::numeric)
    then return false; end if;
  if config->'maxLayers'<>'null'::jsonb and (jsonb_typeof(config->'maxLayers') is distinct from 'number'
    or (config->>'maxLayers')::numeric<(config->>'minLayers')::numeric
    or (config->>'maxLayers')::numeric<>trunc((config->>'maxLayers')::numeric)) then return false; end if;
  if jsonb_typeof(config->'pricing') is distinct from 'object' or jsonb_typeof(config->'ingredientExtras') is distinct from 'object' then return false; end if;
  foreach price_key in array array['one','two','three','additional'] loop
    price_value:=config->'pricing'->price_key;
    if jsonb_typeof(price_value) is distinct from 'number' or (price_value::text)::numeric<0 or (price_value::text)::numeric>9999999999.99 then return false; end if;
  end loop;
  for price_key,price_value in select * from jsonb_each(config->'ingredientExtras') loop
    if not(price_key=any(array['CHICKEN','BEEF','LAMB','TURKEY','SALMON','POTATO','CARROT','BROCCOLI','PUMPKIN','PEPPER','ZUCCHINI','CAULIFLOWER','SWEET_POTATO','SPINACH','RICE','WHEAT','OATS','APPLE','BANANA','PEAR','ELDERBERRY','STRAWBERRY','MANGO','DAIRY','PLANTBASEDMILK','PLANTBASED']))
      or jsonb_typeof(price_value) is distinct from 'number' or (price_value::text)::numeric<0 or (price_value::text)::numeric>9999999999.99 then return false; end if;
  end loop;
  foreach group_key in array array['layers','toppings'] loop
    if jsonb_typeof(config->group_key) is distinct from 'array' or jsonb_array_length(config->group_key) not between 1 and 30 then return false; end if;
    ids:=array[]::text[];
    for part in select value from jsonb_array_elements(config->group_key) loop
      if jsonb_typeof(part->'id') is distinct from 'string' or length(part->>'id') not between 1 and 100 or (part->>'id')=any(ids)
        or jsonb_typeof(part->'name') is distinct from 'string' or length(trim(part->>'name')) not between 1 and 100
        or jsonb_typeof(part->'image_path') is distinct from 'string' or (part->>'image_path') not like 'catalog/%'
        or jsonb_typeof(part->'price') is distinct from 'number' or (part->>'price')::numeric<0 or (part->>'price')::numeric>9999999999.99 then return false; end if;
      ids:=array_append(ids,part->>'id');
    end loop;
  end loop;
  return true;
exception when others then return false;
end;
$$;
alter table public.catalog_products add column layer_config jsonb;
alter table public.catalog_products drop constraint catalog_products_product_kind_check;
alter table public.catalog_products add constraint catalog_products_product_kind_check check(
  product_kind in ('CAKE','DONUT_BOX','LAYERED_CAKE') and (product_kind='CAKE' or section='cake')
);
alter table public.catalog_products add constraint catalog_layered_cake_config_valid check(
  product_kind<>'LAYERED_CAKE' or public.valid_layered_cake_config(layer_config)
);
comment on column public.catalog_products.layer_config is 'Layered cake: ordered customer layers have independent recipes; count-based base pricing plus appearance, recipe and topping extras. Null maxLayers means no business count limit.';
