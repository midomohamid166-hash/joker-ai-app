-- Isolate the debit implementation in the private schema and expose
-- only a SECURITY INVOKER wrapper to authenticated callers.
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.wallet_spend_points(uuid,bigint,text) set schema private;
alter function private.wallet_spend_points(uuid,bigint,text)
  rename to wallet_spend_points_impl;

revoke all on function private.wallet_spend_points_impl(uuid,bigint,text)
  from public, anon;
grant execute on function private.wallet_spend_points_impl(uuid,bigint,text)
  to authenticated;

create or replace function public.wallet_spend_points(
  p_purchase_id uuid,
  p_amount_points bigint,
  p_description text default ''
)
returns table(transaction_id uuid, balance_points bigint, duplicate boolean)
language sql
security invoker
set search_path = ''
as $function$
  select *
  from private.wallet_spend_points_impl(
    p_purchase_id,
    p_amount_points,
    p_description
  );
$function$;

revoke all on function public.wallet_spend_points(uuid,bigint,text)
  from public, anon;
grant execute on function public.wallet_spend_points(uuid,bigint,text)
  to authenticated;
