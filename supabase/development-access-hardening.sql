-- Apply after schema.sql and digital-store-migration.sql on development.
-- Mirrors the live development hardening migration; never run against Production without approval.

-- The application needs explicit table privileges in addition to RLS policies.
grant select,insert,update,delete on public.profiles,public.products,public.cart_items,public.app_records to authenticated;
grant select on public.orders,public.order_items to authenticated;
grant select,insert,update,delete on public.digital_apps,public.digital_app_versions to authenticated;
grant select on public.products,public.digital_apps,public.digital_app_versions to anon;

-- The auth trigger must only run through the trigger, never as a Data API RPC.
revoke all on function public.handle_new_user() from public,anon,authenticated;

-- Keep the SECURITY DEFINER implementation outside the exposed public schema.
create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

do $$
declare
  v_definition text;
begin
  if to_regprocedure('private.create_store_order_impl(jsonb,jsonb)') is null then
    select pg_get_functiondef('public.create_store_order(jsonb,jsonb)'::regprocedure)
      into v_definition;
    v_definition := replace(v_definition,
      'FUNCTION public.create_store_order',
      'FUNCTION private.create_store_order_impl');
    execute v_definition;
  end if;
end $$;

alter function private.create_store_order_impl(jsonb,jsonb) set search_path = '';
revoke all on function private.create_store_order_impl(jsonb,jsonb) from public,anon,authenticated;
grant execute on function private.create_store_order_impl(jsonb,jsonb) to authenticated;

create or replace function public.create_store_order(p_items jsonb,p_customer jsonb default '{}'::jsonb)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.create_store_order_impl(p_items,p_customer);
$$;
revoke all on function public.create_store_order(jsonb,jsonb) from public,anon;
grant execute on function public.create_store_order(jsonb,jsonb) to authenticated;
