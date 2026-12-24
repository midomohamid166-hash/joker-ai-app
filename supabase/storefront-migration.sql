-- Joker public storefront migration
-- Run after supabase/schema.sql in the Supabase SQL Editor.
alter table public.products
  add column if not exists is_published boolean not null default false;

drop policy if exists "public can view published products" on public.products;
create policy "public can view published products"
on public.products for select to anon, authenticated
using (is_published = true);

create index if not exists products_published_created_idx
on public.products(is_published, created_at desc);
