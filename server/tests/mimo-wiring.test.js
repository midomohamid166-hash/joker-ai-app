import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

test("Mimo chat controller is loaded and initialized before the page starts", () => {
  const script = html.indexOf('<script src="./mimo-chat-state.js"></script>');
  const create = html.indexOf("const mimoChat=createMimoChatState(");
  const startup = html.indexOf("load();checkHealth()");
  assert.ok(script >= 0, "Mimo controller script must be loaded");
  assert.ok(create > script, "controller must be initialized after its script");
  assert.ok(startup > create, "controller must exist before chat startup");
});

test("Mimo request states are connected to the real chat lifecycle", () => {
  for (const call of ["mimoChat.startRequest()", "mimoRequest.reply(", "mimoRequest.error()"]) {
    assert.ok(html.includes(call), call + " should be wired");
  }
  assert.ok(html.includes('chip.dataset.state="ساكت"'), "Mimo portrait stays in its single static pose");
  assert.ok(html.includes('text.textContent="ميمو · "+label'), "visible status text follows the chat state");
  assert.ok(html.includes('id="mimo-static-only"') && html.includes("animation:none!important"), "Mimo visual remains static");
  assert.ok((html.match(/mimoChat\.reset\(\)/g) || []).length >= 3,
    "reset must be wired for new chat, conversation switch, and restored history");
});
