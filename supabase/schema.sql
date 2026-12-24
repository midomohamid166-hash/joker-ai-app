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
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  item_data jsonb not null default '{}'::jsonb,
  quantity integer not null default 1 check (quantity > 0),
  updated_at timestamptz not null default now(),
  unique(owner_id, product_id)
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
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.app_records enable row level security;

drop policy if exists "profile owner access" on public.profiles;
create policy "profile owner access" on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "products owner access" on public.products;
create policy "products owner access" on public.products for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "cart owner access" on public.cart_items;
create policy "cart owner access" on public.cart_items for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "orders owner access" on public.orders;
create policy "orders owner access" on public.orders for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "order items owner access" on public.order_items;
create policy "order items owner access" on public.order_items for all to authenticated
using (exists(select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()))
with check (exists(select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()));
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

-- Atomic checkout: prices and stock are read from locked database rows, never trusted from the browser.
create or replace function public.create_store_order(p_items jsonb, p_customer jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_order public.orders%rowtype;
  v_product public.products%rowtype;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_total numeric(12,2) := 0;
begin
  if v_user is null then raise exception 'يجب تسجيل الدخول لإتمام الطلب.'; end if;
  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'السلة فارغة.';
  end if;

  insert into public.orders(owner_id, total, customer_data)
  values (v_user, 0, coalesce(p_customer, '{}'::jsonb))
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity is null or v_quantity < 1 then raise exception 'كمية المنتج غير صحيحة.'; end if;

    select * into v_product
    from public.products
    where id = v_product_id and is_published = true
    for update;

    if not found then raise exception 'أحد المنتجات لم يعد متاحًا.'; end if;
    if v_product.stock < v_quantity then
      raise exception 'الكمية المطلوبة غير متاحة للمنتج: %', v_product.name;
    end if;

    v_total := v_total + (v_product.price * v_quantity);
    update public.products
    set stock = stock - v_quantity, updated_at = now()
    where id = v_product.id;

    insert into public.order_items(order_id, product_id, item_data, quantity, unit_price)
    values (
      v_order.id,
      v_product.id,
      jsonb_build_object('name', v_product.name, 'description', v_product.description, 'image_url', v_product.image_url),
      v_quantity,
      v_product.price
    );
  end loop;

  update public.orders set total = v_total where id = v_order.id returning * into v_order;
  return to_jsonb(v_order);
end;
$$;
revoke all on function public.create_store_order(jsonb, jsonb) from public, anon;
grant execute on function public.create_store_order(jsonb, jsonb) to authenticated;
