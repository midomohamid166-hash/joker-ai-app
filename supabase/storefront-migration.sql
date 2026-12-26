-- Joker public storefront migration
-- After this migration, run supabase/store-seller-orders-migration.sql to enable seller order fulfillment.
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
  v_customer jsonb;
begin
  if v_user is null then raise exception 'يجب تسجيل الدخول لإتمام الطلب.'; end if;
  if p_items is null then raise exception 'السلة فارغة.'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'صيغة السلة غير صحيحة.'; end if;
  if jsonb_array_length(p_items) = 0 then raise exception 'السلة فارغة.'; end if;

  if jsonb_array_length(p_items) > 50 then raise exception 'عدد المنتجات في الطلب أكبر من المسموح.'; end if;
  if jsonb_typeof(coalesce(p_customer, '{}'::jsonb)) is distinct from 'object' then raise exception 'بيانات العميل غير صحيحة.'; end if;
  if jsonb_typeof(p_customer->'name') is distinct from 'string' or length(trim(p_customer->>'name')) not between 1 and 120 then raise exception 'اسم العميل غير صحيح.'; end if;
  if jsonb_typeof(p_customer->'phone') is distinct from 'string' or length(trim(p_customer->>'phone')) not between 7 and 32 then raise exception 'رقم الهاتف غير صحيح.'; end if;
  if jsonb_typeof(p_customer->'address') is distinct from 'string' or length(trim(p_customer->>'address')) not between 1 and 500 then raise exception 'عنوان التوصيل غير صحيح.'; end if;
  v_customer := jsonb_build_object('name', trim(p_customer->>'name'), 'phone', trim(p_customer->>'phone'), 'address', trim(p_customer->>'address'));

  insert into public.orders(owner_id, total, customer_data)
  values (v_user, 0, v_customer)
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) is distinct from 'object' then raise exception 'عنصر السلة غير صحيح.'; end if;
    if coalesce(v_item->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then raise exception 'معرّف المنتج غير صحيح.'; end if;
    if coalesce(v_item->>'quantity', '') !~ '^[1-9][0-9]?$' then raise exception 'كمية المنتج غير صحيحة.'; end if;
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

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

-- Existing customer order data must remain immutable from the browser.
drop policy if exists "orders owner access" on public.orders;
drop policy if exists "orders owner read" on public.orders;
create policy "orders owner read" on public.orders for select to authenticated
using (owner_id = auth.uid());
drop policy if exists "order items owner access" on public.order_items;
drop policy if exists "order items owner read" on public.order_items;
create policy "order items owner read" on public.order_items for select to authenticated
using (exists(select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()));
