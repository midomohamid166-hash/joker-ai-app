-- Joker public storefront migration
-- Run after supabase/schema.sql in the Supabase SQL Editor.
alter table public.products
  add column if not exists is_published boolean not null default false;

drop policy if exists "public can view published products" on public.products;
create policy "public can view published products"
on public.products for select to anon, authenticated
using (is_published = true);

create index if not exists products_published_created_idx
on public.products(is_published, created_at desc);

-- Atomic checkout: prices and stock are read from locked database rows, never trusted from the browser.
create or replace function public.create_store_order(p_items jsonb, p_customer jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_order public.orders%rowtype;
  v_product public.products%rowtype;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_total numeric(12,2) := 0;
begin
  if v_user is null then raise exception 'يجب تسجيل الدخول لإتمام الطلب.'; end if;
  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'السلة فارغة.';
  end if;

  insert into public.orders(owner_id, total, customer_data)
  values (v_user, 0, coalesce(p_customer, '{}'::jsonb))
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity is null or v_quantity < 1 then raise exception 'كمية المنتج غير صحيحة.'; end if;

    select * into v_product
    from public.products
    where id = v_product_id and is_published = true
    for update;

    if not found then raise exception 'أحد المنتجات لم يعد متاحًا.'; end if;
    if v_product.stock < v_quantity then
      raise exception 'الكمية المطلوبة غير متاحة للمنتج: %', v_product.name;
    end if;

    v_total := v_total + (v_product.price * v_quantity);
    update public.products
    set stock = stock - v_quantity, updated_at = now()
    where id = v_product.id;

    insert into public.order_items(order_id, product_id, item_data, quantity, unit_price)
    values (
      v_order.id,
      v_product.id,
      jsonb_build_object('name', v_product.name, 'description', v_product.description, 'image_url', v_product.image_url),
      v_quantity,
      v_product.price
    );
  end loop;

  update public.orders set total = v_total where id = v_order.id returning * into v_order;
  return to_jsonb(v_order);
end;
$$;
revoke all on function public.create_store_order(jsonb, jsonb) from public, anon;
grant execute on function public.create_store_order(jsonb, jsonb) to authenticated;
