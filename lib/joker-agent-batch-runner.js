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
  const activeResources = new Set();
  let cursor = 0, active = 0, peakActive = 0;
  async function worker() {
    while (true) {
      let index = -1;
      for (let i = cursor; i < validated.length; i++) {
        if (validated[i].resources.every(resource => !activeResources.has(resource))) {
          index = i; cursor = i + 1; break;
        }
      }
      if (index < 0) {
        if (cursor >= validated.length && active === 0) return;
        await new Promise(resolve => setTimeout(resolve, 0));
        continue;
      }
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

module.exports = Object.freeze({ runBatch, DEFAULT_MAX_AGENTS, MAX_AGENTS, MAX_TASKS });
