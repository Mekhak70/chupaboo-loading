alter table public.catalog_products drop constraint catalog_ingredient_prices_valid;
alter table public.catalog_products add constraint catalog_ingredient_prices_valid check (
  ingredient_prices is null or (
    section = 'cake' and product_kind in ('CAKE','LAYERED_CAKE')
    and jsonb_typeof(ingredient_prices) = 'object'
    and ingredient_prices ?& array['CHICKEN','BEEF','LAMB','TURKEY','SALMON','POTATO','CARROT','BROCCOLI','PUMPKIN','PEPPER','ZUCCHINI','CAULIFLOWER','SWEET_POTATO','SPINACH','RICE','WHEAT','OATS','APPLE','BANANA','PEAR','ELDERBERRY','STRAWBERRY','MANGO','DAIRY','PLANTBASEDMILK','PLANTBASED']
    and not jsonb_path_exists(ingredient_prices, '$.* ? (@.type() != "number" || @ < 0 || @ > 100000000)')
  )
);
