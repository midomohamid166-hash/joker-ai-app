"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
test("chat identity separates Joker and Mimo from model providers",()=>{
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.match(html,/id="assistantIdentity"/);assert.match(html,/value="joker">جوكر/);assert.match(html,/value="mimo">ميمو — مديرة الخدمات الخارجية/);
 assert.doesNotMatch(html,/<option[^>]*>[^<]*Groq/);
 assert.match(html,/identity:"joker"/);assert.match(html,/state\.settings\.identity==="mimo"\?"mimo":state\.settings\.persona/);
 assert.match(html,/state\.settings\.identity==="mimo"\?"Mimo":"Joker"/);
 assert.match(html,/id="themeToggle"/);assert.doesNotMatch(html,/<div class="top-left top-actions">[^<]*<button[^>]*id="themeToggle"/);
 assert.match(html,/select option\{background:#111827;color:#eef3ff\}/);
 assert.match(html,/topbar #newTop\{display:none\}/);
});
test("server-side Mimo persona is a services manager, not a provider or casual chat persona",()=>{
 const api=fs.readFileSync(path.join(root,"api/chat.js"),"utf8");
 assert.match(api,/أنت Mimo، مديرة الخدمات الخارجية/);assert.match(api,/قناة التقرير الداخلية المحمية/);assert.match(api,/لا تخلطي بين مزودي النماذج وبين هويات المساعدين/);
});

test("Mimo creation requests hand off to Joker and assistant labels follow selected identity",()=>{
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.ok(html.includes('state.settings.identity==="mimo"&&isProjectCreationRequest(text)'));
 assert.ok(html.includes('state.settings.identity="joker";saveSettings();applySettings();'));
 assert.ok(html.includes('حوّلتك له'));
 assert.ok(html.includes('speaker||(state.settings.identity==="mimo"?"Mimo":"Joker")'));
});
