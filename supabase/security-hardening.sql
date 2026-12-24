-- Joker Store security hardening
-- Safe to run after schema.sql and storefront-migration.sql.
-- Customers can read only their own orders and line items. Checkout writes are
-- performed only by the SECURITY DEFINER RPC create_store_order().
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "orders owner access" on public.orders;
drop policy if exists "orders owner read" on public.orders;
create policy "orders owner read"
on public.orders for select to authenticated
using (owner_id = auth.uid());

drop policy if exists "order items owner access" on public.order_items;
drop policy if exists "order items owner read" on public.order_items;
create policy "order items owner read"
on public.order_items for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and o.owner_id = auth.uid()
  )
);

-- The RPC remains the sole client-facing order creation path.
revoke all on function public.create_store_order(jsonb, jsonb) from public, anon;
grant execute on function public.create_store_order(jsonb, jsonb) to authenticated;
