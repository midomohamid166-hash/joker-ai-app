const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const migration=fs.readFileSync(path.join(__dirname,"../supabase/admin-rbac-workflow-migration.sql"),"utf8");
const dashboard=fs.readFileSync(path.join(__dirname,"../admin-dashboard.html"),"utf8");
const client=fs.readFileSync(path.join(__dirname,"../supabase/client.js"),"utf8");
const book=fs.readFileSync(path.join(__dirname,"../docs/books/175-admin-dashboards-rbac-business-workflows.md"),"utf8");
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
test("Book 175 has 12 named sections and a manager workflow example",()=>{
 const headings=["دور لوحة الإدارة","مؤشرات الأداء والبيانات","RBAC: الأدوار والصلاحيات","مصفوفة الصلاحيات وأقل امتياز","مصدر الهوية والثقة","عزل المستأجرين والملكية","نمذجة سير العمل","الموافقات وسجل التدقيق","عمليات CRUD الآمنة","تصميم لوحة الإدارة","أمن الواجهة وواجهات API","الاختبارات ومعايير القبول"];
 for(const [i,h] of headings.entries())assert.ok(book.includes("### "+(i+1)+". "+h),"Missing section "+h);
 assert.match(book,/app_metadata\.joker_role/);
 assert.match(book,/لا يُنشأ مدير من داخل الواجهة/);
});

test("Book 175 dashboard example is wired to the authenticated admin workflow",()=>{
 assert.match(dashboard,/getAdminDashboard/);
 assert.match(dashboard,/adminUpdateOrderStatus/);
 assert.match(dashboard,/getAdminAudit/);
 assert.match(dashboard,/ROLE_REQUIRED|سجّل الدخول/);
 assert.match(migration,/create or replace function public\.get_admin_dashboard/);
 assert.match(migration,/create or replace function public\.admin_update_order_status/);
 assert.match(migration,/insert into public\.admin_audit_log/);
 assert.match(book,/التطبيق العملي/);
});
