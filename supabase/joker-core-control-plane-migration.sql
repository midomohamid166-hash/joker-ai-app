-- Joker Core Control Plane
-- Canonical owner-scoped state for issue ledger, provider inventory/health,
-- agent assignments, memory verification, release evidence and cleanup review.
-- This migration is intentionally committed but NOT applied to the live database.

create table if not exists public.joker_control_plane (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  state jsonb not null default jsonb_build_object(
    'schemaVersion', 1,
    'issues', '[]'::jsonb,
    'providerInventory', '[]'::jsonb,
    'providerObservations', '[]'::jsonb,
    'agentAssignments', '[]'::jsonb,
    'memoryEvents', '[]'::jsonb,
    'testRuns', '[]'::jsonb,
    'cleanupCandidates', '[]'::jsonb,
    'runtime', jsonb_build_object('activeChatFile', 'api/chat.js', 'deploymentTarget', 'preview', 'commitSha', null, 'deploymentUrl', null),
    'agentPolicy', jsonb_build_object('manager', 'joker', 'assignmentsRequired', true, 'mimoRequiresCloud', true, 'studioDispatch', false),
    'memoryHealth', jsonb_build_object('local', 'unknown', 'cloud', 'unknown', 'merged', 'unknown')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint joker_control_plane_state_object check (jsonb_typeof(state) = 'object')
);

alter table public.joker_control_plane enable row level security;
revoke all on table public.joker_control_plane from anon, authenticated;
grant select, insert, update on table public.joker_control_plane to authenticated;

drop policy if exists joker_control_plane_owner_select on public.joker_control_plane;
create policy joker_control_plane_owner_select on public.joker_control_plane
  for select to authenticated
  using (owner_id = (select auth.uid()) and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true');

drop policy if exists joker_control_plane_owner_insert on public.joker_control_plane;
create policy joker_control_plane_owner_insert on public.joker_control_plane
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true');

drop policy if exists joker_control_plane_owner_update on public.joker_control_plane;
create policy joker_control_plane_owner_update on public.joker_control_plane
  for update to authenticated
  using (owner_id = (select auth.uid()) and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true')
  with check (owner_id = (select auth.uid()) and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true');

create or replace function public.joker_control_plane_init()
returns setof public.joker_control_plane
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true' then
    raise exception 'OWNER_AUTH_REQUIRED' using errcode = '42501';
  end if;
  insert into public.joker_control_plane(owner_id)
  values ((select auth.uid()))
  on conflict (owner_id) do nothing;
  return query
    select * from public.joker_control_plane
    where owner_id = (select auth.uid());
end;
$$;

create or replace function public.joker_control_plane_append(
  p_expected_revision bigint,
  p_section text,
  p_item jsonb
)
returns setof public.joker_control_plane
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.joker_control_plane;
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true' then
    raise exception 'OWNER_AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_section not in (
    'issues', 'providerInventory', 'providerObservations',
    'agentAssignments', 'memoryEvents', 'testRuns', 'cleanupCandidates'
  ) or p_item is null or jsonb_typeof(p_item) <> 'object' then
    raise exception 'INVALID_CONTROL_PLANE_RECORD' using errcode = '22023';
  end if;
  if p_item::text ~* '"(secret|token|password|credential|api[_-]?key|keyValue|rawValue)"[[:space:]]*:' or
     p_item::text ~* '(gsk_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{20,}|sk-or-v1-[A-Za-z0-9]{12,})' then
    raise exception 'SECRET_MATERIAL_REJECTED' using errcode = '22023';
  end if;

  update public.joker_control_plane
     set state = jsonb_set(
           state,
           array[p_section],
           coalesce(state->p_section, '[]'::jsonb) || jsonb_build_array(p_item),
           true
         ),
         revision = revision + 1,
         updated_at = now()
   where owner_id = (select auth.uid())
     and revision = p_expected_revision
   returning * into v_row;

  if not found then
    raise exception 'REVISION_CONFLICT' using errcode = 'P0001';
  end if;
  return next v_row;
end;
$$;

revoke all on function public.joker_control_plane_init() from public, anon;
revoke all on function public.joker_control_plane_append(bigint, text, jsonb) from public, anon;
grant execute on function public.joker_control_plane_init() to authenticated;
grant execute on function public.joker_control_plane_append(bigint, text, jsonb) to authenticated;
