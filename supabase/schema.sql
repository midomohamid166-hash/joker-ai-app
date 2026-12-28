-- Joker AI Supabase schema
-- Run this file in Supabase SQL Editor. Uses Supabase Auth + Row Level Security.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','paid','processing','shipped','completed','cancelled')),
  total numeric(12,2) not null default 0 check (total >= 0),
  customer_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  item_data jsonb not null default '{}'::jsonb,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);
create table if not exists public.app_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  app_key text not null,
  record_key text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique(owner_id, app_key, record_key)
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.app_records enable row level security;

drop policy if exists "profile owner access" on public.profiles;
create policy "profile owner access" on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "products owner access" on public.products;
create policy "products owner access" on public.products for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "orders owner access" on public.orders;
drop policy if exists "orders owner read" on public.orders;
create policy "orders owner read" on public.orders for select to authenticated
using (owner_id = auth.uid());
drop policy if exists "order items owner access" on public.order_items;
drop policy if exists "order items owner read" on public.order_items;
create policy "order items owner read" on public.order_items for select to authenticated
using (exists(select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()));
drop policy if exists "app records owner access" on public.app_records;
create policy "app records owner access" on public.app_records for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create index if not exists products_owner_created_idx on public.products(owner_id, created_at desc);
create index if not exists orders_owner_created_idx on public.orders(owner_id, created_at desc);
create index if not exists app_records_lookup_idx on public.app_records(owner_id, app_key, record_key);

-- Public storefront: sellers can publish products for anonymous/authenticated browsing.
alter table public.products add column if not exists is_published boolean not null default false;
drop policy if exists "public can view published products" on public.products;
create policy "public can view published products" on public.products for select to anon, authenticated using (is_published = true);
create index if not exists products_published_created_idx on public.products(is_published, created_at desc);

-- Digital purchases are handled by the dedicated digital-store migration and
-- purchase_digital_product(uuid) RPC. No physical-cart checkout API is defined here.
