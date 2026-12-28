-- Restrict private package reads to the owner or an account with the app in its library.
-- [live-storage-test] The CI verification exercises this policy against the development bucket.
-- Apply after supabase/digital-purchases-library-migration.sql.
-- Keep the bucket private; anonymous users may browse metadata but cannot sign or fetch package files.
drop policy if exists "digital files published read" on storage.objects;
drop policy if exists "digital files owner read" on storage.objects;
drop policy if exists "digital files owner or library read" on storage.objects;
create policy "digital files owner or library read" on storage.objects
for select to authenticated
using (
  bucket_id = 'joker-digital-apps'
  and archived_at is null
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.digital_apps a
      join public.user_library ul
        on ul.owner_id = auth.uid()
       and (ul.digital_app_id = a.id or ul.product_id = a.product_id)
      where a.id::text = split_part(storage.objects.name, '/', 2)
    )
  )
);
