-- The catalog is now digital-only. Disable the legacy physical-cart checkout path.
-- Digital purchases use public.purchase_digital_product(uuid) and do not consume inventory.
revoke all on function public.create_store_order(jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.create_store_order_impl(jsonb, jsonb) from public, anon, authenticated;
