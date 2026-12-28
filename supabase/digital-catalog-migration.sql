-- Run after storefront-migration.sql. Metadata only; no payment or download entitlement.
alter table public.products
  add column if not exists digital_type text not null default 'app',
  add column if not exists digital_version text not null default '1.0';
alter table public.products drop constraint if exists products_digital_type_check;
alter table public.products add constraint products_digital_type_check
  check (digital_type in ('app','game','program'));
alter table public.products drop constraint if exists products_digital_version_check;
alter table public.products add constraint products_digital_version_check
  check (char_length(digital_version) between 1 and 40);
