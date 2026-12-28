-- Joker Digital Store: developer-owned apps, immutable version records, private file storage.
-- Apply after supabase/schema.sql and supabase/development-access-hardening.sql.
-- No payment provider, real prices, or billing is configured in this phase.

create table if not exists public.digital_apps (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 90),
 kind text not null check(kind in ('لعبة','تطبيق','برنامج')),
 description text not null default '' check(char_length(description)<=2000),
 icon text not null default '📦',
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists digital_apps_published_idx on public.digital_apps(is_published,created_at desc);
create index if not exists digital_apps_owner_idx on public.digital_apps(owner_id,created_at desc);

create table if not exists public.digital_app_versions (
 id uuid primary key default gen_random_uuid(),
 app_id uuid not null references public.digital_apps(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 version text not null check(version ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
 storage_path text not null unique,
 file_name text not null check(char_length(file_name) between 1 and 180),
 content_type text not null default 'application/octet-stream',
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=104857600),
 notes text not null default '' check(char_length(notes)<=1000),
 created_at timestamptz not null default now(),
 unique(app_id,version),
 unique(app_id,id)
);
create index if not exists digital_app_versions_latest_idx on public.digital_app_versions(app_id,created_at desc);

alter table public.digital_apps enable row level security;
alter table public.digital_app_versions enable row level security;

drop policy if exists "digital apps owner manage" on public.digital_apps;
drop policy if exists "digital apps public published read" on public.digital_apps;
drop policy if exists "digital apps owner or published read" on public.digital_apps;
drop policy if exists "digital apps anon published read" on public.digital_apps;
drop policy if exists "digital apps owner insert" on public.digital_apps;
drop policy if exists "digital apps owner update" on public.digital_apps;
drop policy if exists "digital apps owner delete" on public.digital_apps;
create policy "digital apps owner or published read" on public.digital_apps for select to authenticated
using(owner_id=(select auth.uid()) or is_published=true);
create policy "digital apps anon published read" on public.digital_apps for select to anon using(is_published=true);
create policy "digital apps owner insert" on public.digital_apps for insert to authenticated
with check(owner_id=(select auth.uid()));
create policy "digital apps owner update" on public.digital_apps for update to authenticated
using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy "digital apps owner delete" on public.digital_apps for delete to authenticated
using(owner_id=(select auth.uid()));

drop policy if exists "digital versions owner manage" on public.digital_app_versions;
drop policy if exists "digital versions published read" on public.digital_app_versions;
drop policy if exists "digital versions owner or published read" on public.digital_app_versions;
drop policy if exists "digital versions anon published read" on public.digital_app_versions;
drop policy if exists "digital versions owner insert" on public.digital_app_versions;
drop policy if exists "digital versions owner update" on public.digital_app_versions;
drop policy if exists "digital versions owner delete" on public.digital_app_versions;
create policy "digital versions owner or published read" on public.digital_app_versions for select to authenticated
using(owner_id=(select auth.uid()) or exists(select 1 from public.digital_apps a where a.id=app_id and a.is_published=true));
create policy "digital versions anon published read" on public.digital_app_versions for select to anon
using(exists(select 1 from public.digital_apps a where a.id=app_id and a.is_published=true));
create policy "digital versions owner insert" on public.digital_app_versions for insert to authenticated
with check(owner_id=(select auth.uid()) and exists(select 1 from public.digital_apps a where a.id=app_id and a.owner_id=(select auth.uid())));
create policy "digital versions owner update" on public.digital_app_versions for update to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.digital_apps a where a.id=app_id and a.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.digital_apps a where a.id=app_id and a.owner_id=(select auth.uid())));
create policy "digital versions owner delete" on public.digital_app_versions for delete to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.digital_apps a where a.id=app_id and a.owner_id=(select auth.uid())));

grant select,insert,update,delete on public.digital_apps,public.digital_app_versions to authenticated;
grant select on public.digital_apps,public.digital_app_versions to anon;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('joker-digital-apps','joker-digital-apps',false,104857600,null)
on conflict(id) do update set public=false,file_size_limit=104857600;

drop policy if exists "digital files owner upload" on storage.objects;
create policy "digital files owner upload" on storage.objects for insert to authenticated
with check(bucket_id='joker-digital-apps' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "digital files owner update" on storage.objects;
create policy "digital files owner update" on storage.objects for update to authenticated
using(bucket_id='joker-digital-apps' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='joker-digital-apps' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "digital files owner delete" on storage.objects;
create policy "digital files owner delete" on storage.objects for delete to authenticated
using(bucket_id='joker-digital-apps' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists "digital files published read" on storage.objects;
drop policy if exists "digital files owner read" on storage.objects;
create policy "digital files owner read" on storage.objects for select to authenticated
using(
 bucket_id='joker-digital-apps'
 and (
  (storage.foldername(name))[1]=(select auth.uid())::text
  or exists(select 1 from public.digital_apps a where a.id::text=split_part(name,'/',2) and a.is_published=true)
 )
);
create policy "digital files published read" on storage.objects for select to anon
using(bucket_id='joker-digital-apps' and exists(
 select 1 from public.digital_apps a where a.id::text=split_part(name,'/',2) and a.is_published=true
));
