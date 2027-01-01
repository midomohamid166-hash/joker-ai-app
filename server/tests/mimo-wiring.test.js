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
  assert.ok(html.includes('text.textContent="ميمو · "+label'), "visible status text follows the chat state");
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
test("Mimo rig uses articulated image-space joints rather than whole-image tilt",()=>{
 assert.match(rig,/clipPath/);assert.match(rig,/data-joint/);
 for(const joint of ["head","left","right","robe"])assert.ok(rig.includes('data-joint="'+joint+'"'));
 assert.match(rig,/mimoJointTalk/);assert.match(rig,/mimoJointRobe/);assert.match(rig,/mimoBreath/);assert.match(rig,/data-state="success".*data-joint="left"/s);assert.match(rig,/data-state="sorry".*data-joint="robe"/s);
 assert.doesNotMatch(rig,/\.mimo-rig\s*\{[^}]*animation:/);
});
