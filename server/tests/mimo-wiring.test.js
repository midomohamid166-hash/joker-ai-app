import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const chatHtml = readFileSync(new URL("../../chat.html", import.meta.url), "utf8");
const rig = readFileSync(new URL("../../mimo-rig.js", import.meta.url), "utf8");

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
  assert.ok(html.includes('text.textContent="ميمو · "+label'), "visible status text follows the chat state");\n  assert.ok(html.includes('id="mimoState"'), "visible state label exists on the main page");\n  assert.ok(chatHtml.includes('id="mimoState"'), "visible state label exists on the chat page");
  assert.ok(html.includes('id="mimo-static-only"') && html.includes("animation:none!important"), "Mimo visual remains static");
  assert.ok((html.match(/mimoChat\.reset\(\)/g) || []).length >= 3,
    "reset must be wired for new chat, conversation switch, and restored history");
});

test("the actual chat page loads Mimo's articulated rig before chat state initialization",()=>{
 const stateScript=chatHtml.indexOf('<script src="./mimo-chat-state.js"></script>');
 const rigScript=chatHtml.indexOf('<script src="./mimo-rig.js"></script>');
 const stateInit=chatHtml.indexOf("const mimoChat=createMimoChatState(");
 assert.ok(stateScript>=0&&rigScript>stateScript&&stateInit>rigScript);
 assert.ok(chatHtml.includes("window.JokerMimoRig?.set(state)"));
 assert.ok(chatHtml.includes("mimoRequest?.thinking?.()"));
 assert.ok(chatHtml.includes("mimoRequest.cancel()"));
});
test("Mimo rig binds logical states to the loaded avatar without claiming articulated motion",()=>{
 assert.match(rig,/img\[src\*="assets\/mimo-avatar\.svg"\]/);
 assert.match(rig,/img\.dataset\.mimoState=current/);
 assert.match(rig,/root\.JokerMimoRig=\{set,scan,get state/);
 assert.doesNotMatch(rig,/clipPath|data-joint|mimoJointTalk|mimoJointRobe/);
});
