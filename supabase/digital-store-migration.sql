-- Joker Digital Store: developer-owned apps, immutable version records, private file storage.
-- Apply after supabase/schema.sql. No payment provider, prices, or billing is configured.
create table if not exists public.digital_apps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 90),
  kind text not null check (kind in ('لعبة','تطبيق','برنامج')),
  description text not null default '' check (char_length(description) <= 2000),
  icon text not null default '📦',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists digital_apps_published_idx on public.digital_apps(is_published, created_at desc);
create index if not exists digital_apps_owner_idx on public.digital_apps(owner_id, created_at desc);

create table if not exists public.digital_app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.digital_apps(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  version text not null check (version ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  content_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  unique(app_id, version),
  unique(app_id, id)
);
create index if not exists digital_app_versions_latest_idx on public.digital_app_versions(app_id, created_at desc);

alter table public.digital_apps enable row level security;
alter table public.digital_app_versions enable row level security;
drop policy if exists "digital apps owner manage" on public.digital_apps;
create policy "digital apps owner manage" on public.digital_apps for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "digital apps public published read" on public.digital_apps;
create policy "digital apps public published read" on public.digital_apps for select to anon, authenticated
using (is_published = true);
drop policy if exists "digital versions owner manage" on public.digital_app_versions;
create policy "digital versions owner manage" on public.digital_app_versions for all to authenticated
using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = auth.uid())
);
drop policy if exists "digital versions published read" on public.digital_app_versions;
create policy "digital versions published read" on public.digital_app_versions for select to anon, authenticated
using (exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));

grant select, insert, update, delete on public.digital_apps to authenticated;
grant select, insert, update, delete on public.digital_app_versions to authenticated;
grant select on public.digital_apps, public.digital_app_versions to anon;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('joker-digital-apps','joker-digital-apps',false,104857600,null)
on conflict (id) do update set public=false, file_size_limit=104857600;

drop policy if exists "digital files owner upload" on storage.objects;
create policy "digital files owner upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'joker-digital-apps'
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "digital files owner update" on storage.objects;
create policy "digital files owner update" on storage.objects for update to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files owner delete" on storage.objects;
create policy "digital files owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files published read" on storage.objects;
create policy "digital files published read" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'joker-digital-apps'
  and case
    when split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then exists (
      select 1 from public.digital_apps a
      where a.id = split_part(name, '/', 2)::uuid and a.is_published = true
    )
    else false
  end
);
),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  content_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  unique(app_id, version),
  unique(app_id, id)
);
create index if not exists digital_app_versions_latest_idx on public.digital_app_versions(app_id, created_at desc);

alter table public.digital_apps enable row level security;
alter table public.digital_app_versions enable row level security;
drop policy if exists "digital apps owner manage" on public.digital_apps;
create policy "digital apps owner manage" on public.digital_apps for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "digital apps public published read" on public.digital_apps;
create policy "digital apps public published read" on public.digital_apps for select to anon, authenticated
using (is_published = true);
drop policy if exists "digital versions owner manage" on public.digital_app_versions;
create policy "digital versions owner manage" on public.digital_app_versions for all to authenticated
using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = auth.uid())
);
drop policy if exists "digital versions published read" on public.digital_app_versions;
create policy "digital versions published read" on public.digital_app_versions for select to anon, authenticated
using (exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));

grant select, insert, update, delete on public.digital_apps to authenticated;
grant select, insert, update, delete on public.digital_app_versions to authenticated;
grant select on public.digital_apps, public.digital_app_versions to anon;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('joker-digital-apps','joker-digital-apps',false,104857600,null)
on conflict (id) do update set public=false, file_size_limit=104857600;

drop policy if exists "digital files owner upload" on storage.objects;
create policy "digital files owner upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'joker-digital-apps'
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "digital files owner update" on storage.objects;
create policy "digital files owner update" on storage.objects for update to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files owner delete" on storage.objects;
create policy "digital files owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files published read" on storage.objects;
create policy "digital files published read" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'joker-digital-apps'
  and case
    when split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then exists (
      select 1 from public.digital_apps a
      where a.id = split_part(name, '/', 2)::uuid and a.is_published = true
    )
    else false
  end
);
),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  content_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  unique(app_id, version),
  unique(app_id, id)
);
create index if not exists digital_app_versions_latest_idx on public.digital_app_versions(app_id, created_at desc);

alter table public.digital_apps enable row level security;
alter table public.digital_app_versions enable row level security;
drop policy if exists "digital apps owner manage" on public.digital_apps;
create policy "digital apps owner manage" on public.digital_apps for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "digital apps public published read" on public.digital_apps;
create policy "digital apps public published read" on public.digital_apps for select to anon, authenticated
using (is_published = true);
drop policy if exists "digital versions owner manage" on public.digital_app_versions;
create policy "digital versions owner manage" on public.digital_app_versions for all to authenticated
using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = auth.uid())
);
drop policy if exists "digital versions published read" on public.digital_app_versions;
create policy "digital versions published read" on public.digital_app_versions for select to anon, authenticated
using (exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));

grant select, insert, update, delete on public.digital_apps to authenticated;
grant select, insert, update, delete on public.digital_app_versions to authenticated;
grant select on public.digital_apps, public.digital_app_versions to anon;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('joker-digital-apps','joker-digital-apps',false,104857600,null)
on conflict (id) do update set public=false, file_size_limit=104857600;

drop policy if exists "digital files owner upload" on storage.objects;
create policy "digital files owner upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'joker-digital-apps'
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "digital files owner update" on storage.objects;
create policy "digital files owner update" on storage.objects for update to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files owner delete" on storage.objects;
create policy "digital files owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files published read" on storage.objects;
create policy "digital files published read" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'joker-digital-apps'
  and case
    when split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then exists (
      select 1 from public.digital_apps a
      where a.id = split_part(name, '/', 2)::uuid and a.is_published = true
    )
    else false
  end
);
),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  content_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  unique(app_id, version),
  unique(app_id, id)
);
create index if not exists digital_app_versions_latest_idx on public.digital_app_versions(app_id, created_at desc);

alter table public.digital_apps enable row level security;
alter table public.digital_app_versions enable row level security;
drop policy if exists "digital apps owner manage" on public.digital_apps;
create policy "digital apps owner manage" on public.digital_apps for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "digital apps public published read" on public.digital_apps;
create policy "digital apps public published read" on public.digital_apps for select to anon, authenticated
using (is_published = true);
drop policy if exists "digital versions owner manage" on public.digital_app_versions;
create policy "digital versions owner manage" on public.digital_app_versions for all to authenticated
using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists(select 1 from public.digital_apps a where a.id = app_id and a.owner_id = auth.uid())
);
drop policy if exists "digital versions published read" on public.digital_app_versions;
create policy "digital versions published read" on public.digital_app_versions for select to anon, authenticated
using (exists(select 1 from public.digital_apps a where a.id = app_id and a.is_published = true));

grant select, insert, update, delete on public.digital_apps to authenticated;
grant select, insert, update, delete on public.digital_app_versions to authenticated;
grant select on public.digital_apps, public.digital_app_versions to anon;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('joker-digital-apps','joker-digital-apps',false,104857600,null)
on conflict (id) do update set public=false, file_size_limit=104857600;

drop policy if exists "digital files owner upload" on storage.objects;
create policy "digital files owner upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'joker-digital-apps'
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "digital files owner update" on storage.objects;
create policy "digital files owner update" on storage.objects for update to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files owner delete" on storage.objects;
create policy "digital files owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'joker-digital-apps' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "digital files published read" on storage.objects;
create policy "digital files published read" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'joker-digital-apps'
  and case
    when split_part(name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then exists (
      select 1 from public.digital_apps a
      where a.id = split_part(name, '/', 2)::uuid and a.is_published = true
    )
    else false
  end
);
