-- Digital purchase ownership and cross-device library.
-- Apply after schema.sql, digital-store-migration.sql, and the products/orders/order_items tables.
-- This phase uses zero-price demo products only; it does not integrate real payments.
-- Digital products are non-depleting: purchase never checks or decrements products.stock.

alter table public.digital_apps add column if not exists product_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'digital_apps_product_id_fkey'
      and conrelid = 'public.digital_apps'::regclass
  ) then
    alter table public.digital_apps
      add constraint digital_apps_product_id_fkey
      foreign key (product_id) references public.products(id) on delete set null;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'digital_apps_product_id_key'
      and conrelid = 'public.digital_apps'::regclass
  ) then
    alter table public.digital_apps add constraint digital_apps_product_id_key unique (product_id);
  end if;
end $$;

-- Digital apps are non-depleting. Keep the legacy shared stock column at zero for linked digital products.
update public.products p set stock = 0
from public.digital_apps a
where a.product_id = p.id and p.stock <> 0;
comment on column public.products.stock is 'Legacy inventory for non-digital catalog records; linked digital products must remain at zero and never decrement.';

create table if not exists public.user_library (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  digital_app_id uuid references public.digital_apps(id) on delete set null,
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid not null unique references public.order_items(id) on delete cascade,
  purchased_at timestamptz not null default now(),
  unique (owner_id, product_id)
);
create index if not exists user_library_owner_purchased_idx
  on public.user_library(owner_id, purchased_at desc);

alter table public.user_library enable row level security;
drop policy if exists "library owner read" on public.user_library;
drop policy if exists "library owner delete" on public.user_library;
create policy "library owner read" on public.user_library
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "library owner delete" on public.user_library
  for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.user_library to authenticated;

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.add_purchased_item_to_library()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner uuid;
  v_app uuid;
begin
  select o.owner_id into v_owner
  from public.orders o
  where o.id = new.order_id;

  if v_owner is null or new.product_id is null then
    return new;
  end if;

  select a.id into v_app
  from public.digital_apps a
  where a.product_id = new.product_id
  limit 1;

  insert into public.user_library(owner_id, product_id, digital_app_id, order_id, order_item_id)
  values(v_owner, new.product_id, v_app, new.order_id, new.id)
  on conflict(owner_id, product_id) do update set
    digital_app_id = excluded.digital_app_id,
    order_id = excluded.order_id,
    order_item_id = excluded.order_item_id,
    purchased_at = now();

  return new;
end
$function$;

drop trigger if exists order_item_add_to_library on public.order_items;
create trigger order_item_add_to_library
after insert on public.order_items
for each row execute function private.add_purchased_item_to_library();

create or replace function private.purchase_digital_product_impl(p_product_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_product public.products%rowtype;
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
begin
  if v_user is null then raise exception 'يجب تسجيل الدخول للشراء.'; end if;
  if p_product_id is null then raise exception 'المنتج غير صحيح.'; end if;

  select * into v_product
  from public.products
  where id = p_product_id and is_published = true
  for update;

  if not found then raise exception 'المنتج غير متاح.'; end if;

  insert into public.orders(owner_id, total, customer_data)
  values(v_user, v_product.price, jsonb_build_object('type', 'digital', 'demo', true))
  returning * into v_order;

  insert into public.order_items(order_id, product_id, item_data, quantity, unit_price)
  values(
    v_order.id,
    v_product.id,
    jsonb_build_object('name', v_product.name, 'description', v_product.description, 'image_url', v_product.image_url),
    1,
    v_product.price
  )
  returning * into v_item;

  return jsonb_build_object('order', to_jsonb(v_order), 'item', to_jsonb(v_item));
end
$function$;

create or replace function public.purchase_digital_product(p_product_id uuid)
returns jsonb
language sql
set search_path = ''
as $function$
  select private.purchase_digital_product_impl(p_product_id);
$function$;

revoke all on function private.purchase_digital_product_impl(uuid) from public, anon;
grant execute on function private.purchase_digital_product_impl(uuid) to authenticated;
revoke all on function public.purchase_digital_product(uuid) from public, anon;
grant execute on function public.purchase_digital_product(uuid) to authenticated;
