import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const lines = html.split("\n");
const addMessageSource = lines.find(line => line.startsWith("function addMessage("));

test("assistant replies are appended to the conversation captured when the request began", () => {
  assert.ok(addMessageSource, "addMessage implementation should exist");
  const first = { id: "first", messages: [], title: "First" };
  const second = { id: "second", messages: [], title: "Second" };
  let active = second, rendered = 0, saved = 0, history = 0;
  const context = {
    Date,
    active: () => active,
    save: () => { saved++; },
    renderHistory: () => { history++; },
    renderChat: () => { rendered++; }
  };
  vm.runInNewContext(addMessageSource, context);
  context.addMessage("assistant", "الرد الصحيح", first);
  assert.deepEqual(first.messages.map(message => message.content), ["الرد الصحيح"]);
  assert.deepEqual(second.messages, []);
  assert.equal(rendered, 0, "a background conversation must not replace the active chat view");
  assert.equal(saved, 1);
  assert.equal(history, 1);
});

test("requestReply captures its original chat and scopes retry UI to that chat", () => {
  const start = html.indexOf("async function requestReply(");
  const end = html.indexOf("function showChatRetry(", start);
  assert.ok(start >= 0 && end > start, "requestReply implementation should exist");
  const requestSource = html.slice(start, end);
  assert.match(requestSource, /const c=active\(\)/);
  assert.match(requestSource, /addMessage\("assistant",reply\.trim\(\),c\)/);
  assert.match(requestSource, /if\(active\(\)===c\)showChatRetry\(msg\)/);
  assert.match(requestSource, /if\(active\(\)===c\)removeTyping\(\)/);
});
