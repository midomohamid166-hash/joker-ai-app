import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../../mimo-chat-state.js", import.meta.url), "utf8");

function harness(options = {}) {
  let nextId = 0;
  const timers = new Map();
  const events = [];
  const context = { console };
  vm.runInNewContext(source, context);
  const create = context.createMimoChatState;
  const controller = create({
    onState: (state, label) => events.push({ state, label }),
    setTimer: (fn, ms) => {
      const id = ++nextId;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimer: id => timers.delete(id),
    ...options
  });
  return {
    controller,
    events,
    timers,
    fire(id) {
      const timer = timers.get(id);
      assert.ok(timer, "timer should still be active");
      timers.delete(id);
      timer.fn();
    }
  };
}

test("Mimo enters loading, transitions to thinking, speaks for a bounded duration, then returns idle", () => {
  const h = harness({ msPerChar: 10, minTalkMs: 100, maxTalkMs: 250 });
  const request = h.controller.startRequest();
  assert.equal(h.controller.state, "loading");
  assert.deepEqual(h.events.map(x => x.label), ["بيحمّل"]);
  request.thinking();
  assert.equal(h.controller.state, "think");
  assert.deepEqual(h.events.map(x => x.label), ["بيحمّل", "بيفكر"]);
  request.reply("hello");
  assert.equal(h.controller.state, "talk");
  const [id, timer] = [...h.timers.entries()][0];
  assert.equal(timer.ms, 100);
  h.fire(id);
  assert.equal(h.controller.state, "success");
  assert.deepEqual(h.events.map(x => x.label), ["بيحمّل", "بيفكر", "بيتكلم", "سعيد"]);
  const [idleId, idleTimer] = [...h.timers.entries()][0];
  assert.equal(idleTimer.ms, 1800);
  h.fire(idleId);
  assert.equal(h.controller.state, "idle");
  assert.deepEqual(h.events.map(x => x.label), ["بيحمّل", "بيفكر", "بيتكلم", "سعيد", "ساكت"]);
});

test("Mimo caps long replies and does not allow stale requests to change the face", () => {
  const h = harness({ msPerChar: 100, maxTalkMs: 500 });
  const first = h.controller.startRequest();
  const second = h.controller.startRequest();
  second.thinking();
  first.reply("old response");
  assert.equal(h.controller.state, "think");
  second.reply("x".repeat(100));
  assert.equal([...h.timers.values()][0].ms, 500);
  assert.equal(h.controller.state, "talk");
});

test("reset cancels the visible state and invalidates pending replies", () => {
  const h = harness();
  const request = h.controller.startRequest();
  request.error();
  const timerId = [...h.timers.keys()][0];
  h.controller.reset();
  assert.equal(h.controller.state, "idle");
  assert.equal(h.timers.size, 0);
  request.reply("late");
  assert.equal(h.controller.state, "idle");
  assert.equal(h.timers.has(timerId), false);
});

test("each request settles once and errors show apology before returning idle", () => {
  const h = harness({ sorryMs: 75 });
  const request = h.controller.startRequest();
  request.error();
  request.reply("must be ignored");
  assert.equal(h.controller.state, "sorry");
  const [id, timer] = [...h.timers.entries()][0];
  assert.equal(timer.ms, 75);
  h.fire(id);
  assert.equal(h.controller.state, "idle");
  assert.deepEqual(h.events.map(x => x.label), ["بيحمّل", "بيعتذر", "ساكت"]);
});

test("a failing Mimo renderer cannot break chat state transitions", () => {
  let calls = 0;
  const context = { console: { warn() {} } };
  vm.runInNewContext(source, context);
  const controller = context.createMimoChatState({
    onState() { calls++; throw new Error("render failed"); },
    setTimer: fn => { fn(); return 1; },
    clearTimer() {}
  });
  const request = controller.startRequest();
  assert.equal(controller.state, "loading");
  request.thinking();
  assert.equal(controller.state, "think");
  request.cancel();
  assert.equal(controller.state, "idle");
  assert.equal(calls, 3);
});
