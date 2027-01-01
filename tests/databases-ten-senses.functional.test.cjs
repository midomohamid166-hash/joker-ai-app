"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const executors=require("../lib/joker-specialist-executors.js");
const task1="أنشئ مخطط قاعدة بيانات SQL لإدارة المستخدمين والطلبات، مع العلاقات والفهارس والقيود وسياسات RLS والمعاملات والنسخ الاحتياطي وخطة الأداء.";
const files1={"db/schema.sql":`CREATE TABLE users (
 id UUID PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 created_at TIMESTAMP NOT NULL
);
CREATE TABLE orders (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES users(id),
 amount DECIMAL NOT NULL CHECK(amount >= 0)
);
CREATE INDEX idx_orders_user ON orders(user_id);
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY users_owner ON users USING (id = auth.uid());
BEGIN;
INSERT INTO users(id,email) VALUES ('1','a');
COMMIT;
-- backup snapshot restore
EXPLAIN ANALYZE SELECT * FROM orders;`};
const task2="راجع قاعدة بيانات قديمة للمخزون، وحدد نقص العلاقات والفهارس والقيود والصلاحيات قبل اقتراح ترحيل آمن.";
const files2={"db/legacy.sql":`CREATE TABLE inventory (id TEXT, item_name TEXT, quantity INTEGER);
INSERT INTO inventory VALUES ('1','part',2);
SELECT * FROM inventory;
UPDATE inventory SET quantity=3 WHERE id='1';`};
function run(task,files){return executors.executeSpecialist("databases",task,{files});}
const names=["قراءة المخطط","فهم العلاقات","الاستعلامات","الفهارس","سلامة البيانات","الصلاحيات","التزامن","النسخ والاسترجاع","الأداء","جودة البيانات"];
const expected1=["files:1;tables:2","count:1","count:2","count:1","constraints:8","policies:2","transactions:2","markers:0","markers:2","checks:8"];
for(let i=0;i<10;i++)test("database sense "+(i+1)+" — "+names[i]+" returns a concrete result",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"databases");
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.executionMode,"static-inspection-only");
 assert.equal(out.senses[i].name,names[i]);
 assert.equal(out.senses[i].actual,expected1[i]);
 assert.equal(out.senses[i].executed,false);
 assert.ok(out.senses[i].source);
 assert.ok(out.senses[i].actual.length>0);
});
test("second compound database audit distinguishes present and missing controls",()=>{
 const out=run(task2,files2);
 assert.deepEqual(out.senses.map(s=>s.actual),["files:1;tables:1","count:0","count:3","count:0","constraints:0","policies:0","transactions:0","markers:0","markers:0","checks:0"]);
 assert.equal(out.artifacts.tables.length,1);
 assert.equal(out.artifacts.foreignKeys,0);
 assert.equal(out.artifacts.indexes,0);
 assert.equal(out.artifacts.rls,0);
 assert.equal(out.artifacts.constraints,0);
 assert.equal(out.artifacts.queries,3);
 assert.equal(out.senses.length,10);
 assert.ok(out.senses.every(s=>s.executed===false&&s.source.startsWith("workspace.sql.")));
 assert.equal(out.artifacts.executionMode,"static-inspection-only");
});
test("database specialist is approved only with live PostgreSQL and full workbench evidence",()=>{
 require("../joker-sensory-registry.js");
 const registry=globalThis.JokerSensoryRegistry,agent=registry.getAgent("databases");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="verified"&&s.evidence.includes("CI run 53153588719")&&s.evidence.includes("28ef6938a461ed18d3581bae7a23982ee20b419f")));
 assert.equal(registry.getData().agents.flatMap(a=>a.senses).filter(s=>s.status==="verified"&&s.evidence).length,73);
});
