-- Run after digital-catalog-migration.sql. Public links are for free demo downloads only.
-- This does not implement paid entitlements or private file storage.
begin;
alter table public.products add column if not exists download_url text;
alter table public.products drop constraint if exists products_download_url_https;
alter table public.products add constraint products_download_url_https
  check (download_url is null or (length(download_url) <= 2048 and download_url ~ '^https://[^[:space:]]+$'));
commit;
