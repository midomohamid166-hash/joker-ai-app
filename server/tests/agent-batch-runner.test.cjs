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
