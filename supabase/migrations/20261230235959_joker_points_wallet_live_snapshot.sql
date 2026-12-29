-- Joker AI Test: live wallet schema snapshot reconstructed from PostgreSQL catalogs.
-- Source project: rkhyfpbmqjtoplomsmgt (Joker AI Test)
-- Captured: 2026-12-30
-- Database migration history:
--   20261228144010 index_digital_store_foreign_keys (unrelated)
--   20261229223632 joker_points_wallet_secure
--   20261229223659 wallet_spend_private_security_wrapper
-- IMPORTANT: This is a reviewable snapshot of the CURRENT live definitions,
-- not a replay of historical migration source (Supabase stores version/name in
-- schema_migrations; the original SQL source was not retrievable from that table).
-- Do not apply blindly to an already-migrated database.

create schema if not exists private;

create table if not exists public.user_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_points bigint not null default 0 check (balance_points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_wallets(user_id) on delete cascade,
  reference_id uuid not null,
  transaction_type text not null check (transaction_type in ('debit', 'credit')),
  amount_points bigint not null check (amount_points > 0),
  balance_after bigint not null check (balance_after >= 0),
  description text not null default '' check (char_length(description) <= 240),
  created_at timestamptz not null default now(),
  constraint wallet_transactions_user_reference_unique unique (user_id, reference_id)
);

create index if not exists wallet_transactions_user_created_idx
  on public.wallet_transactions (user_id, created_at desc);

alter table public.user_wallets enable row level security;
alter table public.wallet_transactions enable row level security;

drop policy if exists "Users read only their own wallet" on public.user_wallets;
create policy "Users read only their own wallet"
  on public.user_wallets for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read only their own wallet transactions" on public.wallet_transactions;
create policy "Users read only their own wallet transactions"
  on public.wallet_transactions for select to authenticated
  using ((select auth.uid()) = user_id);

-- Live table privileges: authenticated receives SELECT only; no anon access.
revoke all on public.user_wallets from anon, authenticated;
revoke all on public.wallet_transactions from anon, authenticated;
grant select on public.user_wallets to authenticated;
grant select on public.wallet_transactions to authenticated;

create or replace function public.wallet_credit_points(
  p_user_id uuid,
  p_reference_id uuid,
  p_amount_points bigint,
  p_description text default ''
)
returns table(transaction_id uuid, balance_points bigint, duplicate boolean)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_balance bigint;
  v_existing public.wallet_transactions%rowtype;
  v_transaction_id uuid;
begin
  if p_user_id is null or p_reference_id is null
     or p_amount_points is null or p_amount_points <= 0
     or p_amount_points > 1000000000 then
    raise exception 'بيانات إضافة النقاط غير صالحة.' using errcode = '22023';
  end if;

  insert into public.user_wallets(user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select w.balance_points into v_balance
  from public.user_wallets as w
  where w.user_id = p_user_id
  for update;

  select t.* into v_existing
  from public.wallet_transactions as t
  where t.user_id = p_user_id and t.reference_id = p_reference_id;

  if found then
    if v_existing.transaction_type <> 'credit'
       or v_existing.amount_points <> p_amount_points then
      raise exception 'مرجع إضافة النقاط مستخدم بالفعل ببيانات مختلفة.' using errcode = '23505';
    end if;
    return query select v_existing.id, v_existing.balance_after, true;
    return;
  end if;

  update public.user_wallets as w
  set balance_points = w.balance_points + p_amount_points,
      updated_at = now()
  where w.user_id = p_user_id
  returning w.balance_points into v_balance;

  insert into public.wallet_transactions(
    user_id, reference_id, transaction_type, amount_points, balance_after, description
  )
  values (
    p_user_id, p_reference_id, 'credit', p_amount_points, v_balance,
    left(coalesce(p_description, ''), 240)
  )
  returning id into v_transaction_id;

  return query select v_transaction_id, v_balance, false;
end;
$function$;

create or replace function private.wallet_spend_points_impl(
  p_purchase_id uuid,
  p_amount_points bigint,
  p_description text default ''
)
returns table(transaction_id uuid, balance_points bigint, duplicate boolean)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_balance bigint;
  v_existing public.wallet_transactions%rowtype;
  v_transaction_id uuid;
begin
  if v_user_id is null then
    raise exception 'يجب تسجيل الدخول قبل استخدام النقاط.' using errcode = '28000';
  end if;
  if p_purchase_id is null then
    raise exception 'معرّف عملية الشراء غير صالح.' using errcode = '22023';
  end if;
  if p_amount_points is null or p_amount_points <= 0 or p_amount_points > 1000000000 then
    raise exception 'عدد النقاط المطلوب غير صالح.' using errcode = '22023';
  end if;

  insert into public.user_wallets(user_id) values (v_user_id)
  on conflict (user_id) do nothing;

  select w.balance_points into v_balance from public.user_wallets w
  where w.user_id = v_user_id for update;

  select t.* into v_existing from public.wallet_transactions t
  where t.user_id = v_user_id and t.reference_id = p_purchase_id;

  if found then
    if v_existing.transaction_type <> 'debit' or v_existing.amount_points <> p_amount_points then
      raise exception 'معرّف عملية الشراء مستخدم بالفعل ببيانات مختلفة.' using errcode = '23505';
    end if;
    return query select v_existing.id, v_existing.balance_after, true;
    return;
  end if;

  if v_balance < p_amount_points then
    raise exception 'رصيد النقاط غير كافٍ.' using errcode = 'P0001';
  end if;

  update public.user_wallets w
  set balance_points = w.balance_points - p_amount_points, updated_at = now()
  where w.user_id = v_user_id returning w.balance_points into v_balance;

  insert into public.wallet_transactions(
    user_id, reference_id, transaction_type, amount_points, balance_after, description
  )
  values (
    v_user_id, p_purchase_id, 'debit', p_amount_points, v_balance,
    left(coalesce(p_description, ''), 240)
  )
  returning id into v_transaction_id;

  return query select v_transaction_id, v_balance, false;
end;
$function$;

create or replace function public.wallet_spend_points(
  p_purchase_id uuid,
  p_amount_points bigint,
  p_description text default ''
)
returns table(transaction_id uuid, balance_points bigint, duplicate boolean)
language sql
set search_path to ''
as $function$
  select * from private.wallet_spend_points_impl(p_purchase_id, p_amount_points, p_description);
$function$;

-- Function ACLs observed on the live database.
revoke all on function public.wallet_credit_points(uuid, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.wallet_credit_points(uuid, uuid, bigint, text) to service_role;

revoke all on function private.wallet_spend_points_impl(uuid, bigint, text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.wallet_spend_points_impl(uuid, bigint, text) to authenticated;

revoke all on function public.wallet_spend_points(uuid, bigint, text) from public, anon;
grant execute on function public.wallet_spend_points(uuid, bigint, text) to authenticated;

-- Catalog review note:
-- Both wallet tables have RLS enabled. The two authenticated SELECT policies
-- restrict rows to auth.uid() = user_id. There are no client INSERT/UPDATE/DELETE
-- grants on these tables. Spending is authenticated and idempotent by
-- (user_id, reference_id); credit is service_role-only and idempotent likewise.
-- SECURITY REVIEW REQUIRED: the live database currently grants authenticated
-- USAGE on schema private AND EXECUTE on private.wallet_spend_points_impl.
-- That means the supposedly private SECURITY DEFINER routine is directly
-- executable by authenticated clients, in addition to being callable through
-- the public wrapper. This snapshot preserves the live ACL for review and
-- intentionally does not silently change production-like database behavior.
