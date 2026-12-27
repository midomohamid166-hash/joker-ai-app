-- Joker notification outbox and browser push subscription ownership.
create table if not exists public.notification_outbox(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 event_key text not null check(length(event_key) between 1 and 160),
 title text not null check(length(title) between 1 and 120),
 body text not null check(length(body) between 1 and 500),
 target_path text not null default '/',
 payload jsonb not null default '{}'::jsonb,
 status text not null default 'queued' check(status in ('queued','sending','retry','sent','failed')),
 attempts integer not null default 0 check(attempts between 0 and 20),
 next_attempt_at timestamptz not null default now(),
 last_error text,
 created_at timestamptz not null default now(),
 delivered_at timestamptz,
 unique(owner_id,event_key)
);
create index if not exists notification_outbox_due_idx on public.notification_outbox(status,next_attempt_at,created_at);
alter table public.notification_outbox enable row level security;
drop policy if exists "notification owner read" on public.notification_outbox;
create policy "notification owner read" on public.notification_outbox for select to authenticated using(owner_id=auth.uid());
revoke all on public.notification_outbox from anon,authenticated;
grant select on public.notification_outbox to authenticated;

create table if not exists public.push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null check(length(endpoint) between 1 and 2048),
 subscription jsonb not null,
 enabled boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,endpoint)
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push subscription owner read" on public.push_subscriptions;
create policy "push subscription owner read" on public.push_subscriptions for select to authenticated using(owner_id=auth.uid());
drop policy if exists "push subscription owner insert" on public.push_subscriptions;
create policy "push subscription owner insert" on public.push_subscriptions for insert to authenticated with check(owner_id=auth.uid());
drop policy if exists "push subscription owner update" on public.push_subscriptions;
create policy "push subscription owner update" on public.push_subscriptions for update to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists "push subscription owner delete" on public.push_subscriptions;
create policy "push subscription owner delete" on public.push_subscriptions for delete to authenticated using(owner_id=auth.uid());
revoke all on public.push_subscriptions from anon;
grant select,insert,update,delete on public.push_subscriptions to authenticated;

create or replace function public.enqueue_notification(p_event_key text,p_title text,p_body text,p_target_path text default '/')
returns uuid language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v_owner uuid:=auth.uid();v_id uuid;v_path text:=coalesce(p_target_path,'/');
begin
 if v_owner is null then raise exception 'AUTH_REQUIRED';end if;
 if p_event_key is null or p_event_key !~ '^[A-Za-z0-9:._-]{1,160}$' or p_title is null or length(trim(p_title)) not between 1 and 120 or p_body is null or length(trim(p_body)) not between 1 and 500 then raise exception 'INVALID_NOTIFICATION';end if;
 if v_path !~ '^/[A-Za-z0-9/_?&=.#%-]{0,500}$' or v_path like '//%' then raise exception 'INVALID_NOTIFICATION_PATH';end if;
 insert into public.notification_outbox(owner_id,event_key,title,body,target_path)
 values(v_owner,p_event_key,trim(p_title),trim(p_body),v_path)
 on conflict(owner_id,event_key) do nothing returning id into v_id;
 if v_id is null then select id into v_id from public.notification_outbox where owner_id=v_owner and event_key=p_event_key;end if;
 return v_id;
end;
$$;
revoke all on function public.enqueue_notification(text,text,text,text) from public,anon;
grant execute on function public.enqueue_notification(text,text,text,text) to authenticated;
