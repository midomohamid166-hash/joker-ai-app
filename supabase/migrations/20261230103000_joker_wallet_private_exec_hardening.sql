-- Joker AI wallet schema and security hardening migration.
-- Reconciled with the live Joker AI Test database on 2026-12-30.
-- Reapplies wallet tables, owner-scoped RLS, service-only credits, and a
-- SECURITY DEFINER public spend wrapper while blocking direct access to private.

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
security definer
set search_path to ''
as $function$
  select * from private.wallet_spend_points_impl(p_purchase_id, p_amount_points, p_description);
$function$;

-- Least-privilege ACLs. The implementation is callable only by its owner;
-- authenticated clients can use only the guarded public wrapper.
revoke all on function public.wallet_credit_points(uuid, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.wallet_credit_points(uuid, uuid, bigint, text) to service_role;

revoke all on schema private from public, anon, authenticated;
revoke all on function private.wallet_spend_points_impl(uuid, bigint, text) from public, anon, authenticated;

revoke all on function public.wallet_spend_points(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.wallet_spend_points(uuid, bigint, text) to authenticated;

-- Both wallet tables have RLS enabled. Authenticated users can SELECT only
-- rows where auth.uid() = user_id; client INSERT/UPDATE/DELETE remain revoked.
-- Credits remain service_role-only. Spending is idempotent by user/reference.
-- The SECURITY DEFINER wrapper preserves auth.uid() from the request JWT and
-- invokes the private implementation as its owner without exposing private.
