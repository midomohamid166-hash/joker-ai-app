"use strict";
const { parentPort, workerData, threadId } = require("node:worker_threads");
try {
  const barrier = new Int32Array(workerData.barrier);
  Atomics.add(barrier, 0, 1);
  Atomics.notify(barrier, 0);
  while (Atomics.load(barrier, 0) < workerData.barrierTarget) {
    const current = Atomics.load(barrier, 0);
    Atomics.wait(barrier, 0, current, 1000);
  }
  const startedAt = process.hrtime.bigint();
  const { executeSpecialist } = require("./joker-specialist-executors.js");
  const result = executeSpecialist(workerData.agentId, workerData.task, workerData.input);
  const durationNs = (process.hrtime.bigint() - startedAt).toString();
  parentPort.postMessage({
    ok: true,
    result: {
      ...result,
      execution: {
        mode: "worker-thread",
        threadId,
        startedAtNs: startedAt.toString(),
        durationNs
      }
    }
  });
} catch (error) {
  parentPort.postMessage({ ok: false, error: String(error && error.message || error).slice(0, 300) });
}
