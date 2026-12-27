-- Joker admin RBAC and order workflow migration.
-- Apply only to a disposable/staging Supabase project after schema.sql and security-hardening.sql.
-- This file is not applied to Production by this repository change.

begin;

alter table public.profiles
  add column if not exists role text not null default 'user';

alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user','moderator','manager','admin'));

-- The authenticated user can read their own role, but cannot assign or edit it.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = auth.uid()),
    'user'
  );
$$;
revoke all on function public.current_user_role() from public, anon;
grant execute on function public.current_user_role() to authenticated;

alter table public.products enable row level security;
drop policy if exists "admin manage all products" on public.products;
create policy "admin manage all products"
  on public.products for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

alter table public.profiles enable row level security;
drop policy if exists "admin read profiles" on public.profiles;
create policy "admin read profiles"
  on public.profiles for select to authenticated
  using (public.current_user_role() = 'admin');

alter table public.orders enable row level security;
drop policy if exists "admin read all orders" on public.orders;
create policy "admin read all orders"
  on public.orders for select to authenticated
  using (public.current_user_role() in ('manager','admin'));

alter table public.order_items enable row level security;
drop policy if exists "admin read all order items" on public.order_items;
create policy "admin read all order items"
  on public.order_items for select to authenticated
  using (public.current_user_role() in ('manager','admin'));

-- Order status changes are intentionally not granted as direct table updates.
-- They must pass through the narrow, audited transition RPC below.
revoke insert, update, delete on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

create table if not exists public.admin_order_events (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique check (length(request_id) between 8 and 128),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  actor_role text not null check (actor_role in ('manager','admin')),
  from_status text not null,
  to_status text not null,
  reason text not null check (length(reason) between 5 and 500),
  created_at timestamptz not null default now()
);
alter table public.admin_order_events enable row level security;
revoke all on public.admin_order_events from public, anon, authenticated;
grant select on public.admin_order_events to authenticated;
drop policy if exists "managers read admin order events" on public.admin_order_events;
create policy "managers read admin order events"
  on public.admin_order_events for select to authenticated
  using (public.current_user_role() in ('manager','admin'));

create or replace function public.admin_transition_order(
  p_order_id uuid,
  p_next_status text,
  p_reason text,
  p_request_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
  v_order public.orders%rowtype;
  v_event public.admin_order_events%rowtype;
  v_allowed boolean := false;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  v_role := public.current_user_role();
  if v_role not in ('manager','admin') then
    raise exception 'Insufficient role for order workflow';
  end if;
  if p_order_id is null
     or p_next_status not in ('processing','shipped','completed','cancelled')
     or p_reason is null or length(trim(p_reason)) not between 5 and 500
     or p_request_id is null or length(p_request_id) not between 8 and 128 then
    raise exception 'Invalid workflow request';
  end if;

  select * into v_event
  from public.admin_order_events
  where request_id = p_request_id;
  if found then
    if v_event.order_id <> p_order_id or v_event.to_status <> p_next_status then
      raise exception 'Idempotency key reused for a different operation';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'event_id', v_event.id,
      'order_id', v_event.order_id, 'status', v_event.to_status);
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;
  if not found then raise exception 'Order not found'; end if;

  -- Recheck after acquiring the order lock to serialize duplicate requests.
  select * into v_event
  from public.admin_order_events
  where request_id = p_request_id;
  if found then
    if v_event.order_id <> p_order_id or v_event.to_status <> p_next_status then
      raise exception 'Idempotency key reused for a different operation';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'event_id', v_event.id,
      'order_id', v_event.order_id, 'status', v_event.to_status);
  end if;

  v_allowed :=
    (v_order.status = 'paid' and p_next_status = 'processing')
    or (v_order.status = 'processing' and p_next_status = 'shipped')
    or (v_order.status = 'shipped' and p_next_status = 'completed')
    or (v_order.status = 'pending' and p_next_status = 'cancelled');
  if not v_allowed then
    raise exception 'Invalid order status transition: % -> %', v_order.status, p_next_status;
  end if;

  update public.orders set status = p_next_status where id = p_order_id;
  insert into public.admin_order_events(request_id, order_id, actor_id, actor_role,
    from_status, to_status, reason)
  values (p_request_id, p_order_id, v_user, v_role, v_order.status,
    p_next_status, trim(p_reason))
  returning * into v_event;

  return jsonb_build_object('ok', true, 'duplicate', false, 'event_id', v_event.id,
    'order_id', v_event.order_id, 'from_status', v_event.from_status,
    'status', v_event.to_status, 'actor_role', v_event.actor_role);
end;
$$;
revoke all on function public.admin_transition_order(uuid, text, text, text) from public, anon;
grant execute on function public.admin_transition_order(uuid, text, text, text) to authenticated;

commit;
