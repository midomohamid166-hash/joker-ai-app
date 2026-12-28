-- Repair private digital package read access.
-- Object path format: <owner UUID>/<digital app UUID>/<version>/<file>.
-- Owners can read their own files; authenticated buyers can read published packages.
drop policy if exists "digital files owner read" on storage.objects;
create policy "digital files owner read" on storage.objects
for select to authenticated
using (
  bucket_id = 'joker-digital-apps'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.digital_apps a
      where a.id::text = split_part(storage.objects.name, '/', 2)
        and a.is_published = true
    )
  )
);

drop policy if exists "digital files published read" on storage.objects;
create policy "digital files published read" on storage.objects
for select to anon
using (
  bucket_id = 'joker-digital-apps'
  and exists (
    select 1
    from public.digital_apps a
    where a.id::text = split_part(storage.objects.name, '/', 2)
      and a.is_published = true
  )
);
