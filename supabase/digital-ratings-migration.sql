-- Run after schema.sql and storefront-migration.sql.
begin;
create table if not exists public.product_ratings (
 product_id uuid not null references public.products(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 stars integer not null check(stars between 1 and 5),
 updated_at timestamptz not null default now(),
 primary key(product_id,user_id)
);
alter table public.product_ratings enable row level security;
create policy ratings_read on public.product_ratings for select to authenticated using (true);
create policy ratings_insert on public.product_ratings for insert to authenticated
 with check (auth.uid()=user_id and exists(select 1 from public.products p where p.id=product_id and p.is_published and p.owner_id<>auth.uid()));
create policy ratings_update on public.product_ratings for update to authenticated
 using (auth.uid()=user_id) with check (auth.uid()=user_id);
grant select,insert,update on public.product_ratings to authenticated;
commit;
