-- Seller order fulfillment for Joker Store.
-- Apply after schema.sql, storefront-migration.sql, and development-access-hardening.sql.
-- Sellers see only orders containing their products. Customer line items stay read-only
-- except for the seller-owned fulfillment_status field.
alter table public.order_items add column if not exists fulfillment_status text not null default 'pending'
 check (fulfillment_status in ('pending','accepted','preparing','shipped','delivered','cancelled'));
create index if not exists order_items_product_order_idx on public.order_items(product_id,order_id);
drop policy if exists "protect products with order history" on public.products;
create policy "protect products with order history" on public.products as restrictive for delete to authenticated
using (not exists(select 1 from public.order_items oi where oi.product_id=public.products.id));
drop policy if exists "seller can read own order items" on public.order_items;
drop policy if exists "order items owner read" on public.order_items;
drop policy if exists "buyer or seller can read order items" on public.order_items;
create policy "buyer or seller can read order items" on public.order_items for select to authenticated
using (
 exists(select 1 from public.orders o where o.id=order_id and o.owner_id=(select auth.uid()))
 or exists(select 1 from public.products p where p.id=product_id and p.owner_id=(select auth.uid()))
);
drop policy if exists "seller can update own order item fulfillment" on public.order_items;
create policy "seller can update own order item fulfillment" on public.order_items for update to authenticated
using (product_id is not null and exists(select 1 from public.products p where p.id=product_id and p.owner_id=(select auth.uid())))
with check (product_id is not null and exists(select 1 from public.products p where p.id=product_id and p.owner_id=(select auth.uid())));
revoke update on table public.order_items from authenticated;
grant update (fulfillment_status) on table public.order_items to authenticated;
create or replace function private.list_seller_orders_impl()
returns table(order_id uuid,order_status text,customer_data jsonb,created_at timestamptz,items jsonb)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid := auth.uid();
begin
 if v_user is null then raise exception 'يجب تسجيل الدخول لعرض طلبات منتجاتك.'; end if;
 return query
 select o.id,o.status,o.customer_data,o.created_at,
  coalesce(jsonb_agg(jsonb_build_object('id',oi.id,'product_id',oi.product_id,'item_data',oi.item_data,
   'quantity',oi.quantity,'unit_price',oi.unit_price,'fulfillment_status',oi.fulfillment_status)
   order by oi.id) filter(where oi.id is not null),'[]'::jsonb)
 from public.orders o join public.order_items oi on oi.order_id=o.id
 join public.products p on p.id=oi.product_id and p.owner_id=v_user
 group by o.id order by o.created_at desc;
end $$;
revoke all on function private.list_seller_orders_impl() from public,anon,authenticated;
grant execute on function private.list_seller_orders_impl() to authenticated;
create or replace function public.list_seller_orders()
returns table(order_id uuid,order_status text,customer_data jsonb,created_at timestamptz,items jsonb)
language sql stable security invoker set search_path=''
as $$ select * from private.list_seller_orders_impl(); $$;
revoke all on function public.list_seller_orders() from public,anon;
grant execute on function public.list_seller_orders() to authenticated;
