-- Seller order fulfillment for Joker Store.
-- Run after schema.sql and storefront-migration.sql.
-- Sellers receive only their own line items and the customer delivery details needed to fulfill them.

alter table public.order_items
  add column if not exists fulfillment_status text not null default 'pending'
  check (fulfillment_status in ('pending','accepted','preparing','shipped','delivered','cancelled'));

create index if not exists order_items_product_order_idx
  on public.order_items(product_id, order_id);

-- Keep products that already have order history so sellers can still fulfill it.
drop policy if exists "protect products with order history" on public.products;
create policy "protect products with order history"
on public.products as restrictive for delete to authenticated
using (
  not exists (
    select 1 from public.order_items oi
    where oi.product_id = public.products.id
  )
);

drop policy if exists "seller can read own order items" on public.order_items;
create policy "seller can read own order items"
on public.order_items for select to authenticated
using (
  product_id is not null and exists (
    select 1 from public.products p
    where p.id = product_id and p.owner_id = auth.uid()
  )
);

drop policy if exists "seller can update own order item fulfillment" on public.order_items;
create policy "seller can update own order item fulfillment"
on public.order_items for update to authenticated
using (
  product_id is not null and exists (
    select 1 from public.products p
    where p.id = product_id and p.owner_id = auth.uid()
  )
)
with check (
  product_id is not null and exists (
    select 1 from public.products p
    where p.id = product_id and p.owner_id = auth.uid()
  )
);

-- Prevent sellers from editing quantity, price, product, or order ownership.
revoke update on table public.order_items from authenticated;
grant update (fulfillment_status) on table public.order_items to authenticated;

create or replace function public.list_seller_orders()
returns table (
  order_id uuid,
  order_status text,
  customer_data jsonb,
  created_at timestamptz,
  items jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'يجب تسجيل الدخول لعرض طلبات منتجاتك.';
  end if;

  return query
  select
    o.id,
    o.status,
    o.customer_data,
    o.created_at,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'item_data', oi.item_data,
          'quantity', oi.quantity,
          'unit_price', oi.unit_price,
          'fulfillment_status', oi.fulfillment_status
        ) order by oi.id
      ) filter (where oi.id is not null),
      '[]'::jsonb
    )
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  join public.products p on p.id = oi.product_id and p.owner_id = v_user
  group by o.id
  order by o.created_at desc;
end;
$$;

revoke all on function public.list_seller_orders() from public, anon;
grant execute on function public.list_seller_orders() to authenticated;
