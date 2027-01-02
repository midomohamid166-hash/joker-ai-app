"use strict";

const DEFAULT_MAX_AGENTS = 5;
const MAX_AGENTS = 5;
const MAX_TASKS = 25;
const MAX_RESOURCES = 12;

function validateTask(task, handlers) {
  if (!task || typeof task !== "object" || Array.isArray(task)) throw new TypeError("Each task must be an object.");
  if (typeof task.id !== "string" || !/^[a-zA-Z0-9._-]{1,80}$/.test(task.id)) throw new TypeError("Invalid task id.");
  if (typeof task.agentId !== "string" || !/^[a-zA-Z0-9._-]{1,80}$/.test(task.agentId)) throw new TypeError("Invalid agent id.");
  if (typeof task.handler !== "string" || !Object.hasOwn(handlers, task.handler) || typeof handlers[task.handler] !== "function") throw new TypeError("Handler is not allowlisted.");
  const resources = task.resources === undefined ? [] : task.resources;
  if (!Array.isArray(resources) || resources.length > MAX_RESOURCES || resources.some(x => typeof x !== "string" || !/^[a-zA-Z0-9._:-]{1,80}$/.test(x))) throw new TypeError("Invalid resource lock list.");
  if (new Set(resources).size !== resources.length) throw new TypeError("Duplicate resource lock.");
  return { ...task, resources: resources.slice() };
}

async function runBatch(tasks, handlers, options = {}) {
  if (!Array.isArray(tasks) || tasks.length === 0 || tasks.length > MAX_TASKS) throw new TypeError("Batch size must be between 1 and 25.");
  if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) throw new TypeError("Handlers must be an allowlist object.");
  const maxAgents = options.maxAgents === undefined ? DEFAULT_MAX_AGENTS : options.maxAgents;
  if (!Number.isInteger(maxAgents) || maxAgents < 2 || maxAgents > MAX_AGENTS) throw new RangeError("maxAgents must be an integer between 2 and 5.");
  const validated = tasks.map(task => validateTask(task, handlers));
  const ids = new Set(), agents = new Set();
  for (const task of validated) {
    if (ids.has(task.id)) throw new TypeError("Duplicate task id.");
    if (agents.has(task.agentId)) throw new TypeError("An agent may appear only once per batch.");
    ids.add(task.id); agents.add(task.agentId);
  }

  const results = new Array(validated.length);
  const pending = new Set(validated.map((_, index) => index));
  const activeResources = new Set();
  let active = 0, peakActive = 0;
  async function worker() {
    while (pending.size) {
      const index = [...pending].find(i => validated[i].resources.every(resource => !activeResources.has(resource)));
      if (index === undefined) {
        await new Promise(resolve => setTimeout(resolve, 0));
        continue;
      }
      pending.delete(index);
      const task = validated[index];
      task.resources.forEach(resource => activeResources.add(resource));
      active++; peakActive = Math.max(peakActive, active);
      const startedAt = Date.now();
      try {
        const value = await handlers[task.handler](Object.freeze({ id: task.id, agentId: task.agentId, input: task.input, resources: task.resources.slice() }));
        results[index] = { id: task.id, agentId: task.agentId, status: "fulfilled", value, durationMs: Date.now() - startedAt };
      } catch (error) {
        results[index] = { id: task.id, agentId: task.agentId, status: "rejected", error: String(error && error.message || error).slice(0, 300), durationMs: Date.now() - startedAt };
      } finally {
        task.resources.forEach(resource => activeResources.delete(resource));
        active--;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(maxAgents, validated.length) }, () => worker()));
  return Object.freeze({
    executed: true,
    parallel: peakActive > 1,
    requested: validated.length,
    fulfilled: results.filter(result => result.status === "fulfilled").length,
    rejected: results.filter(result => result.status === "rejected").length,
    peakActive,
    maxAgents,
    results: Object.freeze(results)
  });
}

async function runSpecialistBatch(tasks, options = {}) {
  const { Worker } = require("node:worker_threads");
  const maxAgents = options.maxAgents === undefined ? DEFAULT_MAX_AGENTS : options.maxAgents;
  const barrier = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT);
  const initiallyRunnableResources = new Set();
  let barrierTarget = 0;
  if (Array.isArray(tasks)) {
    for (const task of tasks) {
      if (barrierTarget >= maxAgents) break;
      const resources = Array.isArray(task && task.resources) ? task.resources : [];
      if (resources.every(resource => typeof resource === "string" && !initiallyRunnableResources.has(resource))) {
        resources.forEach(resource => initiallyRunnableResources.add(resource));
        barrierTarget++;
      }
    }
  }
  barrierTarget = Math.max(1, barrierTarget);
  const normalized = tasks.map(task => ({
    ...task,
    handler: "execute",
    input: { task: task.task, files: task.files || {}, ...(task.input || {}) }
  }));
  return runBatch(normalized, {
    execute: ({ agentId, input }) => new Promise((resolve, reject) => {
      const worker = new Worker(require.resolve("./joker-specialist-worker.js"), {
        workerData: { agentId, task: input.task, input, barrier, barrierTarget }
      });
      let settled = false;
      worker.once("message", message => {
        settled = true;
        if (message && message.ok) resolve(message.result);
        else reject(new Error(message && message.error || "Specialist worker failed."));
      });
      worker.once("error", error => {
        if (!settled) { settled = true; reject(error); }
      });
      worker.once("exit", code => {
        if (!settled && code !== 0) reject(new Error("Specialist worker exited with code " + code));
      });
    })
  }, options);
}

module.exports = Object.freeze({ runBatch, runSpecialistBatch, DEFAULT_MAX_AGENTS, MAX_AGENTS, MAX_TASKS });
