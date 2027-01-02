"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { runBatch } = require("../../lib/joker-agent-batch-runner.js");

test("runs multiple independent agents concurrently and reports actual overlap", async () => {
  let active = 0, peak = 0;
  const handlers = { work: async ({ agentId }) => {
    active++; peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 20));
    active--;
    return "done:" + agentId;
  }};
  const tasks = ["vision", "audio", "memory", "quality"].map(agentId => ({
    id: "task-" + agentId, agentId, handler: "work"
  }));
  const result = await runBatch(tasks, handlers, { maxAgents: 3 });
  assert.equal(result.executed, true);
  assert.equal(result.parallel, true);
  assert.ok(result.peakActive >= 2);
  assert.equal(result.peakActive, peak);
  assert.equal(result.fulfilled, 4);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.results.map(row => row.status), Array(4).fill("fulfilled"));
});

test("resource locks serialize conflicting agents while unrelated agents proceed", async () => {
  const active = new Set();
  let conflict = false, unrelatedRan = false;
  const handlers = { work: async ({ agentId }) => {
    if (agentId === "a" || agentId === "b") {
      if (active.has("shared-db")) conflict = true;
      active.add("shared-db");
      await new Promise(resolve => setTimeout(resolve, 15));
      active.delete("shared-db");
    } else {
      unrelatedRan = true;
    }
    return agentId;
  }};
  const result = await runBatch([
    { id: "a", agentId: "a", handler: "work", resources: ["shared-db"] },
    { id: "b", agentId: "b", handler: "work", resources: ["shared-db"] },
    { id: "c", agentId: "c", handler: "work" }
  ], handlers, { maxAgents: 3 });
  assert.equal(conflict, false);
  assert.equal(unrelatedRan, true);
  assert.equal(result.fulfilled, 3);
  assert.equal(result.parallel, true);
});

test("isolates one agent failure and continues the rest of the batch", async () => {
  const handlers = { work: async ({ agentId }) => {
    if (agentId === "broken") throw new Error("controlled failure");
    return agentId + ":ok";
  }};
  const result = await runBatch([
    { id: "bad", agentId: "broken", handler: "work" },
    { id: "good-1", agentId: "good-1", handler: "work" },
    { id: "good-2", agentId: "good-2", handler: "work" }
  ], handlers, { maxAgents: 2 });
  assert.equal(result.rejected, 1);
  assert.equal(result.fulfilled, 2);
  assert.equal(result.results[0].error, "controlled failure");
  assert.equal(result.results[1].status, "fulfilled");
  assert.equal(result.results[2].status, "fulfilled");
});

test("rejects unsafe batch shapes, duplicate agents and non-allowlisted handlers", async () => {
  const handlers = { work: async () => true };
  await assert.rejects(runBatch([], handlers), /Batch size/);
  await assert.rejects(runBatch([
    { id: "1", agentId: "same", handler: "work" },
    { id: "2", agentId: "same", handler: "work" }
  ], handlers), /only once/);
  await assert.rejects(runBatch([
    { id: "1", agentId: "a", handler: "shell" }
  ], handlers), /allowlisted/);
  await assert.rejects(runBatch([
    { id: "1", agentId: "a", handler: "work" }
  ], handlers, { maxAgents: 99 }), /between 2 and 5/);
});

test("runs five real specialist executors simultaneously in isolated worker threads", async () => {
  const { runSpecialistBatch } = require("../../lib/joker-agent-batch-runner.js");
  const result = await runSpecialistBatch([
    { id: "software", agentId: "software-engineering", task: "راجع بنية المشروع والاختبارات", files: { "src/app.js": "function start() {}\nmodule.exports = { start };", "tests/app.test.js": "test('start',()=>assert.ok(true));" } },
    { id: "android", agentId: "android-apps", task: "افحص واجهة الهاتف واللمس", files: { "index.html": "<meta name='viewport'><button>Run</button><script>button.addEventListener('touchstart',()=>{});</script>" } },
    { id: "analysis", agentId: "data-analysis", task: "حلل المبيعات والاتجاهات", input: { csv: "day,sales\n1,10\n2,20\n3,30\n" } },
    { id: "projects", agentId: "project-management", task: "أدر مهام المشروع", input: { operations: [{ type: "add", value: { title: "Batch-created task", priority: "high" } }] } },
    { id: "library", agentId: "library-knowledge", task: "أضف مصدرًا وابحث عنه", input: { operations: [{ type: "add", value: { title: "Batch reference", content: "A local searchable knowledge reference." } }] } }
  ], { maxAgents: 5 });
  assert.equal(result.executed, true);
  assert.equal(result.parallel, true);
  assert.equal(result.fulfilled, 5);
  assert.equal(result.rejected, 0);
  const rows = result.results.map(row => row.value);
  assert.deepEqual(rows.map(row => row.agentId), ["software-engineering", "android-apps", "data-analysis", "project-management", "library-knowledge"]);
  assert.ok(rows.every(row => row.senses.length === 10));
  assert.ok(rows.every(row => row.execution.mode === "worker-thread"));
  assert.equal(new Set(rows.map(row => row.execution.threadId)).size, 5);
  assert.ok(rows.every(row => Number(row.execution.durationNs) > 0));
  assert.equal(rows[2].artifacts.rowCount, 3);
  assert.equal(rows[3].artifacts.summary.total, 1);
  assert.equal(rows[4].artifacts.summary.total, 1);
});
test("rejects duplicate task identifiers before starting any agent", async () => {
  const { runBatch } = require("../../lib/joker-agent-batch-runner.js");
  let calls = 0;
  await assert.rejects(runBatch([
    { id: "duplicate", agentId: "agent-a", handler: "work" },
    { id: "duplicate", agentId: "agent-b", handler: "work" }
  ], { work: async () => { calls++; } }), /Duplicate task id/);
  assert.equal(calls, 0);
});

test("real specialist workers respect shared resource locks without deadlocking the batch barrier", async () => {
  const { runSpecialistBatch } = require("../../lib/joker-agent-batch-runner.js");
  const result = await runSpecialistBatch([
    { id: "software-lock", agentId: "software-engineering", task: "inspect source", resources: ["workspace:src"], files: { "src/a.js": "function a() {}" } },
    { id: "android-lock", agentId: "android-apps", task: "inspect mobile", resources: ["workspace:src"], files: { "index.html": "<button>Tap</button>" } },
    { id: "data-independent", agentId: "data-analysis", task: "analyze data", input: { csv: "value\\n1\\n2\\n3\\n" } }
  ], { maxAgents: 3 });
  assert.equal(result.fulfilled, 3);
  assert.equal(result.rejected, 0);
  assert.equal(result.parallel, true);
  assert.equal(new Set(result.results.map(row => row.value.execution.threadId)).size, 3);
  assert.ok(result.peakActive <= 3);
});
