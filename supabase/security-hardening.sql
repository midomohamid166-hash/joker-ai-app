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


-- Roles are server-managed. A user may read their own profile and update only
-- display_name; the role column can never be changed through the public client.
alter table public.profiles
  add column if not exists role text not null default 'user'
  check (role in ('user','moderator','admin'));

drop policy if exists "profile owner access" on public.profiles;
drop policy if exists "profile owner read" on public.profiles;
drop policy if exists "profile owner update" on public.profiles;
create policy "profile owner read"
  on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "profile owner update"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Durable per-user API rate limits. Clients cannot read, update, or delete counters.
create table if not exists public.api_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, endpoint, window_start),
  check (endpoint in ('chat','dev_task','evolution','runway_image','runway_video','runway_status','discovery','agent_plan'))
);
alter table public.api_rate_limits enable row level security;
revoke all on public.api_rate_limits from public, anon, authenticated;
create index if not exists api_rate_limits_window_idx
  on public.api_rate_limits(window_start);

create or replace function public.consume_api_rate_limit(
  p_endpoint text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_window timestamptz;
  v_count integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_endpoint not in ('chat','dev_task','evolution','runway_image','runway_video','runway_status','discovery','agent_plan')
     or p_limit < 1 or p_limit > 1000
     or p_window_seconds < 1 or p_window_seconds > 3600 then
    raise exception 'Invalid rate limit parameters';
  end if;

  v_window := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into public.api_rate_limits(user_id, endpoint, window_start, request_count)
  values (v_user, p_endpoint, v_window, 1)
  on conflict (user_id, endpoint, window_start)
  do update set request_count = public.api_rate_limits.request_count + 1
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;
revoke all on function public.consume_api_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_api_rate_limit(text, integer, integer) to authenticated;

-- Append-only audit trail. Authenticated users can insert only through the
-- bounded RPC and can read events only if their profile role is admin.
create table if not exists public.security_audit_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (length(event_type) between 1 and 80),
  endpoint text not null check (length(endpoint) between 1 and 80),
  status_code integer check (status_code between 100 and 599),
  request_id text not null default '' check (length(request_id) <= 128),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.security_audit_events enable row level security;
revoke all on public.security_audit_events from public, anon, authenticated;
grant select on public.security_audit_events to authenticated;
drop policy if exists "security audit admin read" on public.security_audit_events;
create policy "security audit admin read"
  on public.security_audit_events for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
create index if not exists security_audit_user_created_idx
  on public.security_audit_events(user_id, created_at desc);
create index if not exists security_audit_created_idx
  on public.security_audit_events(created_at desc);

create or replace function public.record_security_event(
  p_event_type text,
  p_endpoint text,
  p_status_code integer default null,
  p_request_id text default '',
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_event_type is null or length(p_event_type) not between 1 and 80
     or p_endpoint is null or length(p_endpoint) not between 1 and 80
     or (p_status_code is not null and p_status_code not between 100 and 599)
     or length(coalesce(p_request_id,'')) > 128
     or jsonb_typeof(coalesce(p_details, '{}'::jsonb)) is distinct from 'object'
     or octet_length(coalesce(p_details, '{}'::jsonb)::text) > 2048 then
    raise exception 'Invalid audit event';
  end if;

  insert into public.security_audit_events(
    user_id, event_type, endpoint, status_code, request_id, details
  ) values (
    v_user, p_event_type, p_endpoint, p_status_code,
    coalesce(p_request_id,''), coalesce(p_details,'{}'::jsonb)
  );
end;
$$;
revoke all on function public.record_security_event(text, text, integer, text, jsonb) from public, anon;
grant execute on function public.record_security_event(text, text, integer, text, jsonb) to authenticated;

-- Remove stale rate-limit counters and retain audit events for a bounded period.
delete from public.api_rate_limits where window_start < now() - interval '2 days';
delete from public.security_audit_events where created_at < now() - interval '365 days';
