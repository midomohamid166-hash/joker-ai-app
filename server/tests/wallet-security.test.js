import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here=dirname(fileURLToPath(import.meta.url));
const migration=readFileSync(resolve(here,"../../supabase/migrations/20261230103000_joker_wallet_private_exec_hardening.sql"),"utf8");
test("private wallet schema and implementation are not executable by client roles",()=>{
 assert.match(migration,/revoke all on schema private from public, anon, authenticated/i);
 assert.match(migration,/revoke all on function private\.wallet_spend_points_impl\(uuid, bigint, text\) from public, anon, authenticated/i);
});
test("authenticated users can spend only through the fixed-search-path public definer wrapper",()=>{
 const wrapper=migration.match(/create or replace function public\.wallet_spend_points\([\s\S]*?\$function\$;/i)?.[0]||"";
 assert.match(wrapper,/security definer/i);
 assert.match(wrapper,/set search_path to ''/i);
 assert.match(wrapper,/private\.wallet_spend_points_impl/i);
 assert.match(migration,/grant execute on function public\.wallet_spend_points\(uuid, bigint, text\) to authenticated/i);
 assert.match(migration,/revoke all on function public\.wallet_spend_points\(uuid, bigint, text\) from public, anon, authenticated/i);
});
test("wallet tables retain owner-scoped RLS and service-only credits",()=>{
 assert.match(migration,/alter table public\.user_wallets enable row level security/i);
 assert.match(migration,/alter table public\.wallet_transactions enable row level security/i);
 assert.match(migration,/using \(\(select auth\.uid\(\)\) = user_id\)/i);
 assert.match(migration,/grant execute on function public\.wallet_credit_points\(uuid, uuid, bigint, text\) to service_role/i);
});
