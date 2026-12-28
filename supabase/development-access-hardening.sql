-- Development-only hardening after schema.sql and digital-store-migration.sql.
-- Mirrors the tested development database changes. Never apply to Production without approval.

grant select,insert,update,delete on public.profiles,public.products,public.cart_items,public.app_records to authenticated;
grant select on public.orders,public.order_items to authenticated;
grant select,insert,update,delete on public.digital_apps,public.digital_app_versions to authenticated;
grant select on public.products,public.digital_apps,public.digital_app_versions to anon;

revoke all on function public.handle_new_user() from public,anon,authenticated;
alter function public.handle_new_user() set search_path = '';

create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

do $$
declare v_definition text;
begin
  if to_regprocedure('private.create_store_order_impl(jsonb,jsonb)') is null then
    select pg_get_functiondef('public.create_store_order(jsonb,jsonb)'::regprocedure) into v_definition;
    v_definition := replace(v_definition,'FUNCTION public.create_store_order','FUNCTION private.create_store_order_impl');
    execute v_definition;
  end if;
end $$;

alter function private.create_store_order_impl(jsonb,jsonb) set search_path = '';
revoke all on function private.create_store_order_impl(jsonb,jsonb) from public,anon,authenticated;
grant execute on function private.create_store_order_impl(jsonb,jsonb) to authenticated;

create or replace function public.create_store_order(p_items jsonb,p_customer jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.create_store_order_impl(p_items,p_customer); $$;
revoke all on function public.create_store_order(jsonb,jsonb) from public,anon;
grant execute on function public.create_store_order(jsonb,jsonb) to authenticated;

-- Cache auth.uid() per statement and avoid overlapping SELECT policies.
drop policy if exists "profile owner access" on public.profiles;
create policy "profile owner access" on public.profiles for all to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "products owner access" on public.products;
drop policy if exists "public can view published products" on public.products;
create policy "products owner or published read" on public.products for select to authenticated
using (owner_id = (select auth.uid()) or is_published = true);
create policy "products anon published read" on public.products for select to anon using (is_published = true);
create policy "products owner insert" on public.products for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "products owner update" on public.products for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "products owner delete" on public.products for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "cart owner access" on public.cart_items;
create policy "cart owner access" on public.cart_items for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "orders owner read" on public.orders;
create policy "orders owner read" on public.orders for select to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "order items owner read" on public.order_items;
create policy "order items owner read" on public.order_items for select to authenticated
using (exists(select 1 from public.orders o where o.id = order_id and o.owner_id = (select auth.uid())));

drop policy if exists "app records owner access" on public.app_records;
create policy "app records owner access" on public.app_records for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "digital apps owner manage" on public.digital_apps;
drop policy if exists "digital apps public published read" on public.digital_apps;
create policy "digital apps owner or published read" on public.digital_apps for select to authenticated
using (owner_id = (select auth.uid()) or is_published = true);
create policy "digital apps anon published read" on public.digital_apps for select to anon using (is_published = true);
create policy "digital apps owner insert" on public.digital_apps for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "digital apps owner update" on public.digital_apps for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "digital apps owner delete" on public.digital_apps for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "digital versions owner manage" on public.digital_app_versions;
drop policy if exists "digital versions published read" on public.digital_app_versions;
create policy "digital versions owner or published read" on public.digital_app_versions for select to authenticated
using (owner_id = (select auth.uid()) or exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));
create policy "digital versions anon published read" on public.digital_app_versions for select to anon
using (exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));
create policy "digital versions owner insert" on public.digital_app_versions for insert to authenticated
with check (owner_id = (select auth.uid()) and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = (select auth.uid())));
create policy "digital versions owner update" on public.digital_app_versions for update to authenticated
using (owner_id = (select auth.uid()) and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = (select auth.uid())))
with check (owner_id = (select auth.uid()) and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = (select auth.uid())));
create policy "digital versions owner delete" on public.digital_app_versions for delete to authenticated
using (owner_id = (select auth.uid()) and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = (select auth.uid())));
