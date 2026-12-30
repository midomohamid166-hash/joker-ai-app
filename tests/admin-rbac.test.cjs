const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const migration=fs.readFileSync(path.join(__dirname,"../supabase/admin-rbac-workflow-migration.sql"),"utf8");
const dashboard=fs.readFileSync(path.join(__dirname,"../admin-dashboard.html"),"utf8");
const client=fs.readFileSync(path.join(__dirname,"../supabase/client.js"),"utf8");
test("RBAC derives roles only from trusted app_metadata and defaults to deny",()=>{
 assert.match(migration,/auth\.jwt\(\)->'app_metadata'->>'joker_role'/);
 assert.doesNotMatch(migration,/raw_user_meta_data|set_role/i);
 assert.match(migration,/ROLE_REQUIRED/);
 assert.match(migration,/revoke all on function public\.admin_update_order_status/);
 assert.match(migration,/grant execute on function public\.admin_update_order_status\(uuid,text\) to authenticated/);
});
test("admin workflow enforces legal transitions and records immutable audit entries",()=>{
 assert.match(migration,/INVALID_STATUS_TRANSITION/);
 assert.ok(migration.includes("v_old_status = 'pending' and p_new_status = 'cancelled'"));
 assert.ok(!migration.includes("v_old_status = 'pending' and p_new_status in ('paid'"));
 assert.match(migration,/insert into public\.admin_audit_log/);
 assert.match(migration,/create or replace function public\.get_admin_audit_log/);
 assert.match(migration,/revoke all on table public\.admin_audit_log from anon, authenticated/);
 assert.match(migration,/grant select on table public\.admin_audit_log to authenticated/);
});
test("dashboard calls server-checked RPCs and never trusts a browser role",()=>{
 assert.match(client,/rpc\/get_admin_dashboard/);
 assert.match(client,/rpc\/admin_update_order_status/);
 assert.match(client,/rpc\/get_admin_audit_log/);
 assert.doesNotMatch(dashboard,/localStorage.*role|joker_role.*value/i);
 assert.match(dashboard,/JokerSupabase\.execute\("getAdminDashboard"/);
 assert.match(dashboard,/adminUpdateOrderStatus/);
});

require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded books 175 cannot be retrieved",()=>{
 const learning=globalThis.JokerLearning;
 for(const id of [175]){
  assert.equal(learning.books().some(b=>b.id===id),false);
  assert.equal(learning.bookFor("book "+id),null);
 }
});
