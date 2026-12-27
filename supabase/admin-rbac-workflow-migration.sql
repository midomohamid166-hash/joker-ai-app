-- Joker Admin RBAC and workflow migration
-- Run after schema.sql, storefront-migration.sql, and store-seller-orders-migration.sql.
-- Roles are trusted JWT app_metadata claims; never accept role from browser/user_metadata.

create or replace function public.joker_has_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select coalesce(auth.jwt()->'app_metadata'->>'joker_role', 'customer') = any(coalesce(p_roles, array[]::text[]));
$$;
revoke all on function public.joker_has_role(text[]) from public, anon;
grant execute on function public.joker_has_role(text[]) to authenticated;

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id),
  action text not null check (length(action) between 1 and 100),
  target_type text not null check (length(target_type) between 1 and 80),
  target_id uuid,
  before_data jsonb not null default '{}'::jsonb,
  after_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
drop policy if exists "admin audit read" on public.admin_audit_log;
create policy "admin audit read"
on public.admin_audit_log for select to authenticated
using (public.joker_has_role(array['admin']));
revoke all on table public.admin_audit_log from anon, authenticated;
grant select on table public.admin_audit_log to authenticated;
create index if not exists admin_audit_created_idx on public.admin_audit_log(created_at desc);
create index if not exists admin_audit_actor_idx on public.admin_audit_log(actor_id, created_at desc);

create or replace function public.get_admin_dashboard(p_limit integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_role text := coalesce(auth.jwt()->'app_metadata'->>'joker_role', 'customer');
  v_can_manage boolean := public.joker_has_role(array['admin','manager']);
  v_result jsonb;
begin
  if not public.joker_has_role(array['admin','manager','support']) then
    raise exception 'ROLE_REQUIRED';
  end if;
  select jsonb_build_object(
    'role', v_role,
    'permissions', jsonb_build_object(
      'canManageOrders', v_can_manage,
      'canViewSales', v_can_manage,
      'canViewAudit', public.joker_has_role(array['admin'])
    ),
    'metrics', jsonb_build_object(
      'ordersTotal', (select count(*) from public.orders),
      'pendingOrders', (select count(*) from public.orders where status = 'pending'),
      'productsTotal', (select count(*) from public.products),
      'salesTotal', case when v_can_manage then coalesce((select sum(total) from public.orders where status in ('paid','processing','shipped','completed')),0) else null end
    ),
    'recentOrders', coalesce((
      select jsonb_agg(row_to_json(q) order by q.created_at desc)
      from (
        select o.id, o.status, o.total, o.created_at,
          case when v_can_manage then o.customer_data else '{}'::jsonb end as customer_data,
          case when v_can_manage then o.total else null end as total
        from public.orders o
        order by o.created_at desc
        limit greatest(1, least(coalesce(p_limit,20),50))
      ) q
    ), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_admin_dashboard(integer) from public, anon;
grant execute on function public.get_admin_dashboard(integer) to authenticated;

create or replace function public.admin_update_order_status(p_order_id uuid, p_new_status text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_role text := coalesce(auth.jwt()->'app_metadata'->>'joker_role', 'customer');
  v_old_status text;
  v_updated public.orders%rowtype;
begin
  if not public.joker_has_role(array['admin','manager']) then
    raise exception 'ROLE_REQUIRED';
  end if;
  if p_order_id is null or p_new_status not in ('processing','shipped','completed','cancelled') then
    raise exception 'INVALID_ORDER_UPDATE';
  end if;
  select status into v_old_status from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if not (
    (v_old_status = 'pending' and p_new_status = 'cancelled') or
    (v_old_status = 'paid' and p_new_status in ('processing','cancelled')) or
    (v_old_status = 'processing' and p_new_status in ('shipped','cancelled')) or
    (v_old_status = 'shipped' and p_new_status = 'completed')
  ) then raise exception 'INVALID_STATUS_TRANSITION'; end if;
  update public.orders set status = p_new_status
  where id = p_order_id returning * into v_updated;
  insert into public.admin_audit_log(actor_id, action, target_type, target_id, before_data, after_data)
  values (auth.uid(), 'order.status.updated', 'order', p_order_id,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', p_new_status, 'role', v_role));
  return jsonb_build_object('id', v_updated.id, 'status', v_updated.status, 'previousStatus', v_old_status);
end;
$$;
revoke all on function public.admin_update_order_status(uuid,text) from public, anon;
grant execute on function public.admin_update_order_status(uuid,text) to authenticated;

create or replace function public.get_admin_audit_log(p_limit integer default 50)
returns setof public.admin_audit_log
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.joker_has_role(array['admin']) then raise exception 'ROLE_REQUIRED'; end if;
  return query
    select * from public.admin_audit_log
    order by created_at desc
    limit greatest(1, least(coalesce(p_limit,50),100));
end;
$$;
revoke all on function public.get_admin_audit_log(integer) from public, anon;
grant execute on function public.get_admin_audit_log(integer) to authenticated;
