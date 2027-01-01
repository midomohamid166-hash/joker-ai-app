import test from "node:test";
import assert from "node:assert/strict";
import handler from "../../lib/api-handlers/dev-task.js";
import runtime from "../../joker-sensory-runtime.js";

function response() {
  return {
    code: 200, headers: {}, payload: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.payload = value; return this; }
  };
}
async function call(body, method = "POST") {
  const res = response();
  await handler({ method, body }, res);
  return res;
}
function jsonResponse(content, status = 200, headers = {}) {
  return { ok: status >= 200 && status < 300, status,
    headers: { get: name => headers[name.toLowerCase()] || null },
    json: async () => ({ choices: [{ message: { content } }] }) };
}
const proposal = changes => JSON.stringify({
  summary: "Add a scoped feature",
  plan: ["Inspect current behavior", "Prepare a minimal change"],
  risks: ["Review edge cases"],
  tests: ["Run unit tests"],
  changes
});

test("dev task endpoint rejects unsupported methods", async () => {
  const r = await call({}, "GET");
  assert.equal(r.code, 405);
  assert.equal(r.headers.allow, "POST");
});

test("dev task endpoint rejects missing or invalid scope", async () => {
  assert.equal((await call({ task: "change" })).code, 400);
  assert.equal((await call({ task: "change", files: [{ path: "../main.js", content: "" }] })).code, 400);
  assert.equal((await call({ task: "change", files: [{ path: "api/chat.js", content: "" }] })).code, 400);
  assert.equal((await call({ task: "change", files: [{ path: "index.html", content: "" }, { path: "index.html", content: "" }] })).code, 400);
});

test("dev task endpoint never returns a fabricated proposal without a key", async t => {
  const old = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  delete process.env.GROQ_API_KEY;
  t.after(() => { if (old === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = old; globalThis.fetch = oldFetch; });
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ id: "user-1" }) });
  const r = await call({ task: "Add a button", files: [{ path: "index.html", content: "<main></main>" }], auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 503);
  assert.equal(r.payload.ok, false);
});

test("authenticated local analysis returns ten backend senses without calling any model", async t => {
  const oldGroq = process.env.GROQ_API_KEY, oldGemini = process.env.GEMINI_API_KEY, oldFetch = globalThis.fetch;
  delete process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  let providerCalls = 0;
  const traceStart = runtime.recent().length;
  t.after(() => {
    if (oldGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldGroq;
    if (oldGemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldGemini;
    globalThis.fetch = oldFetch;
  });
  globalThis.fetch = async url => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, status: 200, json: async () => ({ id: "local-analysis-user" }) };
    providerCalls++;
    throw new Error("Provider must not be called in analysis-only mode");
  };
  const r = await call({
    task: "راجع خدمة خلفية API والطلبات والمصادقة والجلسات والأخطاء والمهل والذاكرة وسلامة البيانات",
    files: [{
      path: "src/backend/routes.js",
      content: 'const express=require("express"); const router=express.Router(); function authMiddleware(req,res,next){if(!verifyToken(req.headers.authorization))return res.status(401).json({error:"unauthorized"});next();} router.get("/items",authMiddleware,async(req,res)=>{const r=await fetch("https://service.example/items");return res.status(200).json(await r.json());}); const signal=AbortSignal.timeout(5000); const cache=new Map(); function validateItem(x){return Boolean(x&&x.id);}'
    }],
    auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" },
    analysisOnly: true
  });
  assert.equal(r.code, 200);
  assert.equal(r.payload.status, "analysis_only");
  assert.equal(r.payload.analysisMode, "static-inspection-only");
  assert.equal(r.payload.applied, false);
  assert.equal(r.payload.deployed, false);
  assert.equal(r.payload.specialistExecution.agentId, "backend-services");
  assert.equal(r.payload.specialistExecution.executionMode, "static-inspection-only");
  assert.equal(r.payload.specialistExecution.senses.length, 10);
  assert.ok(r.payload.specialistExecution.senses.every(s => s.executed === false));
  assert.equal(providerCalls, 0);
  const trace = runtime.recent().slice(traceStart).filter(e => e.meta.agentId === "backend-services");
  assert.equal(trace.length, 10);
  assert.ok(trace.every(e => e.meta.status === "inspected"));
});

test("dev task endpoint returns bounded proposal and explicitly does not apply it", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  const traceStart = runtime.recent().length;
  let routeExecution = null;
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    const sent = JSON.parse(options.body);
    routeExecution = JSON.parse(sent.messages[1].content).specialistExecution;
    assert.equal(sent.messages[0].role, "system");
    assert.match(sent.messages[0].content, /do NOT execute code/i);
    const request = JSON.parse(sent.messages[1].content);
    assert.deepEqual(request.allowedFiles, ["index.html", "src/index.js", "tests/agent.test.js"]);
    assert.equal(request.specialistExecution.agentId, "software-engineering");
    assert.equal(request.specialistExecution.senses.length, 10);
    assert.deepEqual(request.specialistExecution.artifacts.declarations.map(item => item.name), ["add"]);
    assert.deepEqual(request.specialistExecution.artifacts.testFiles, ["tests/agent.test.js"]);
    assert.equal(request.specialistExecution.artifacts.quality.passed, true);
    assert.equal(request.specialistExecution.artifacts.fileIndex.length, 3);
    return jsonResponse(proposal([{ path: "index.html", content: "<main>Updated</main>" }]));
  };
  const r = await call({ task: "راجع كود JavaScript والاعتماديات ثم اقترح إضافة ميزة صغيرة\nالمطلوب: يجب الحفاظ على صحة ناتج الجمع", files: [{ path: "index.html", content: "<main></main>" }, { path: "src/index.js", content: "export function add(a,b){return a+b;}" }, { path: "tests/agent.test.js", content: "test('add',()=>assert.equal(add(1,2),3));" }], auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 200);
  assert.equal(r.payload.status, "pending_human_review");
  assert.equal(r.payload.applied, false);
  assert.equal(r.payload.deployed, false);
  assert.deepEqual(r.payload.changes, [{ path: "index.html", content: "<main>Updated</main>" }]);
  assert.equal(r.payload.specialistExecution.agentId, "software-engineering");
  assert.equal(r.payload.specialistExecution.senses.length, 10);
  assert.deepEqual(r.payload.specialistExecution.artifacts.declarations.map(item => item.name), ["add"]);
  assert.deepEqual(r.payload.specialistExecution.artifacts.requirements, ["المطلوب: يجب الحفاظ على صحة ناتج الجمع"]);
  assert.deepEqual(r.payload.specialistExecution.artifacts.testFiles, ["tests/agent.test.js"]);
  assert.equal(r.payload.specialistExecution.artifacts.quality.passed, true);
  const expectedActuals = [
    "declarations:1", "modules:3", "requirements:1", "resolved:0/0",
    "diagnostics:0", "recommendations:0", "indexed:3", "tests:1;assertions:2",
    "snapshot-files:3", "gate:passed"
  ];
  assert.deepEqual(routeExecution.senses.map(s => s.actual), expectedActuals);
  const trace = runtime.recent().slice(traceStart).filter(e => e.meta.agentId === "software-engineering");
  assert.equal(trace.length, 10, "the natural task route must emit one trace event per executed sense");
  assert.deepEqual(trace.map(e => e.meta.actual), expectedActuals, "trace must contain each actual sense result, not a generic SUCCESS label");
  assert.ok(trace.every(e => e.meta.source.startsWith("dev-workbench.software-engineering.")));
  const senses = runtime.forAgent("software-engineering").senses;
  assert.equal(senses.length, 10);
  assert.ok(senses.every(sense => sense.count > 0), "all ten specialist senses receive task-specific trace events");
});

test("software engineering specialist audits a broken project as a second compound task", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  const traceStart = runtime.recent().length;
  let execution = null;
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-audit" }) };
    const sent = JSON.parse(options.body);
    execution = JSON.parse(sent.messages[1].content).specialistExecution;
    return jsonResponse(proposal([{ path: "README.md", content: "# Audit proposal" }]));
  };
  const files = [
    { path: "src/app.js", content: "import { save } from './missing.js';\n// TODO: validate data\nexport function run(){return save();}" },
    { path: "docs/requirements.md", content: "المطلوب: يجب التحقق من المدخلات قبل الحفظ" },
    { path: "README.md", content: "# Application" }
  ];
  const r = await call({ task: "راجع مشروعًا قائمًا وحدد سبب تعطل الحفظ، وافحص الملفات والاعتماديات ثم جهّز مقترح إصلاح محدود\nالمطلوب: يجب التحقق من المدخلات قبل الحفظ", files, auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 200);
  assert.equal(execution.agentId, "software-engineering");
  const a = execution.artifacts;
  assert.equal(a.declarations.length, 1);
  assert.equal(a.modules.length, 3);
  assert.equal(a.requirements.length, 2);
  assert.deepEqual(a.missing, ["./missing.js"]);
  assert.equal(a.todos.length, 1);
  assert.equal(a.recommendations.length, 3);
  assert.equal(a.fileIndex.length, 3);
  assert.equal(a.testFiles.length, 0);
  assert.equal(a.assertions, 0);
  assert.equal(a.contextSnapshot.files.length, 3);
  assert.equal(a.quality.passed, false);
  const expectedActuals = [
    "declarations:1", "modules:3", "requirements:2", "resolved:0/1",
    "diagnostics:2", "recommendations:3", "indexed:3", "tests:0;assertions:0",
    "snapshot-files:3", "gate:blocked"
  ];
  assert.deepEqual(execution.senses.map(s => s.actual), expectedActuals);
  const trace = runtime.recent().slice(traceStart).filter(e => e.meta.agentId === "software-engineering");
  assert.equal(trace.length, 10);
  assert.deepEqual(trace.map(e => e.meta.actual), expectedActuals);
  assert.ok(trace.every(e => e.meta.source.startsWith("dev-workbench.software-engineering.")));
  assert.equal(r.payload.applied, false);
  assert.equal(r.payload.deployed, false);
});

test("dev task endpoint rejects model output that escapes the exact allowed file list", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async url => String(url).endsWith("/auth/v1/user")
    ? { ok: true, json: async () => ({ id: "user-1" }) }
    : jsonResponse(proposal([{ path: "main.js", content: "danger" }]));
  const r = await call({ task: "change", files: [{ path: "index.html", content: "safe" }], auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 502);
  assert.equal(r.payload.ok, false);
});

test("dev task endpoint rejects malformed model output", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async url => String(url).endsWith("/auth/v1/user")
    ? { ok: true, json: async () => ({ id: "user-1" }) }
    : jsonResponse("not json");
  const r = await call({ task: "change", files: [{ path: "index.html", content: "safe" }], auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 502);
});

test("development workbench frontend script parses and is loaded by the app", async () => {
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync(new URL("../../dev-workbench.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.doesNotThrow(() => new Function(ui));
  assert.ok(html.includes('<script src="./dev-workbench.js" defer></script>'));
  assert.ok(ui.includes("pending_human_review"));
  assert.ok(ui.includes("لا يكتب في GitHub ولا يشغّل أوامر ولا ينشر"));
  assert.ok(ui.includes('execute("saveRecord"'));
  assert.ok(ui.includes('execute("loadRecord"'));
  assert.ok(ui.includes('appKey: "joker.agent"'));
  assert.ok(ui.includes("لم يبدأ تنفيذها تلقائيًا"));
});

test("dev task endpoint requires a verified Supabase user session", async () => {
  const missing = await call({ task: "change", files: [{ path: "index.html", content: "safe" }] });
  assert.equal(missing.code, 401);
  const invalidUrl = await call({ task: "change", files: [{ path: "index.html", content: "safe" }], auth: { url: "https://attacker.example", anonKey: "anon", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(invalidUrl.code, 401);
});


test("dev task endpoint falls back to Gemini when Groq is rate-limited", async t => {
  const oldGroq = process.env.GROQ_API_KEY, oldGemini = process.env.GEMINI_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "groq-test-only";
  process.env.GEMINI_API_KEY = "gemini-test-only";
  t.after(() => {
    if (oldGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldGroq;
    if (oldGemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldGemini;
    globalThis.fetch = oldFetch;
  });
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    if (String(url).includes("api.groq.com")) return {
      ok: false, status: 429, headers: { get: name => name === "retry-after" ? "30" : null },
      json: async () => ({ error: { message: "rate limited" } })
    };
    assert.match(String(url), /generativelanguage.googleapis.com/);
    const sent = JSON.parse(options.body);
    assert.equal(sent.generationConfig.responseMimeType, "application/json");
    return {
      ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text: proposal([{ path: "index.html", content: "<main>Gemini proposal</main>" }]) }] } }] })
    };
  };
  const r = await call({ task: "Add a small feature", files: [{ path: "index.html", content: "<main></main>" }], auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 200);
  assert.equal(r.payload.status, "pending_human_review");
  assert.equal(r.payload.applied, false);
  assert.equal(r.payload.deployed, false);
  assert.equal(r.payload.changes[0].content, "<main>Gemini proposal</main>");
});

test("Android specialist produces all ten artifacts inside the real development-task route", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  let capturedRequest = null;
  const traceStart = runtime.recent().length;
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-android" }) };
    const sent = JSON.parse(options.body);
    capturedRequest = JSON.parse(sent.messages[1].content);
    return jsonResponse(proposal([{ path: "app/src/main/MainActivity.kt", content: "class MainActivity" }]));
  };
  const files = [
    { path: "app/src/main/res/layout/main.xml", content: "<LinearLayout><Button/><EditText/></LinearLayout>" },
    { path: "app/src/main/res/layout/main.html", content: '<meta name="viewport" content="width=device-width"><style>@media(max-width:600px){}</style>' },
    { path: "app/src/main/MainActivity.kt", content: "view.setOnTouchListener { _, event -> true }; override fun onCreate(){}; val db=RoomDatabase(); val client=OkHttpClient(); RecyclerView(); navController.navigate('profile')" },
    { path: "app/src/main/AndroidManifest.xml", content: '<manifest><uses-permission android:name="android.permission.CAMERA"/></manifest>' },
    { path: "app/src/androidTest/MainTest.kt", content: "assertEquals(2, add(1,1))" }
  ];
  const r = await call({ task: "ابنِ تطبيق أندرويد يضم واجهة لمس وتنقل ودعم أجهزة مختلفة وحفظًا محليًا واتصالًا شبكيًا وأذونات النظام وقائمة مهام التحقق", files, auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 200);
  assert.equal(capturedRequest.specialistExecution.agentId, "android-apps");
  const a = capturedRequest.specialistExecution.artifacts;
  assert.equal(a.uiElements, 2);
  assert.ok(a.touchEvents.includes("ontouchlistener"));
  assert.ok(a.navigationTargets.some(x => x.target === "profile"));
  assert.equal(a.compatibility.viewport, true);
  assert.ok(a.lifecycleNames.includes("onCreate"));
  assert.ok(a.storageApis.includes("RoomDatabase"));
  assert.ok(a.networkApis.includes("OkHttpClient"));
  assert.ok(a.permissions.some(x => x.includes("CAMERA")));
  assert.ok(a.performanceMarkers.includes("RecyclerView"));
  assert.deepEqual(a.testFiles, ["app/src/androidTest/MainTest.kt"]);
  assert.equal(r.payload.specialistExecution.senses.length, 10);
  const expectedActuals = [
    "files:3;elements:2", "events:ontouchlistener", "targets:1",
    "viewport:true;responsive:1", "callbacks:1", "apis:RoomDatabase",
    "apis:OkHttpClient", "declared:1", "markers:1", "files:1;assertions:1"
  ];
  assert.deepEqual(r.payload.specialistExecution.senses.map(s => s.actual), expectedActuals);
  const trace = runtime.recent().slice(traceStart).filter(e => e.meta.agentId === "android-apps");
  assert.equal(trace.length, 10);
  assert.deepEqual(trace.map(e => e.meta.actual), expectedActuals);
  assert.ok(trace.every(e => e.meta.source.startsWith("dev-workbench.android-apps.")));
  assert.equal(r.payload.applied, false);
});

test("Android specialist audits a constrained app as a second compound task", async t => {
  const oldKey = process.env.GROQ_API_KEY, oldFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-only";
  const traceStart = runtime.recent().length;
  let execution = null;
  t.after(() => { if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey; globalThis.fetch = oldFetch; });
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-android-audit" }) };
    const sent = JSON.parse(options.body);
    execution = JSON.parse(sent.messages[1].content).specialistExecution;
    return jsonResponse(proposal([{ path: "app/src/main/res/layout/login.xml", content: "<LinearLayout><Button/></LinearLayout>" }]));
  };
  const files = [
    { path: "app/src/main/res/layout/login.xml", content: "<LinearLayout><Button/></LinearLayout>" },
    { path: "app/src/main/MainActivity.kt", content: "override fun onCreate(){}; navController.navigate(\"home\")" },
    { path: "app/src/main/AndroidManifest.xml", content: "<manifest></manifest>" }
  ];
  const r = await call({ task: "راجع تطبيق أندرويد قائمًا يواجه مشاكل في شاشة الدخول والتنقل، وحدد ما هو موجود وما ينقص قبل اقتراح إصلاح محدود", files, auth: { url: "https://test.supabase.co", anonKey: "test-anon-key", accessToken: "test-access-token-long-enough-for-validation" } });
  assert.equal(r.code, 200);
  assert.equal(execution.agentId, "android-apps");
  const expectedActuals = [
    "files:2;elements:1", "events:", "targets:1", "viewport:false;responsive:0",
    "callbacks:1", "apis:", "apis:", "declared:0", "markers:0", "files:0;assertions:0"
  ];
  assert.deepEqual(execution.senses.map(s => s.actual), expectedActuals);
  const trace = runtime.recent().slice(traceStart).filter(e => e.meta.agentId === "android-apps");
  assert.equal(trace.length, 10);
  assert.deepEqual(trace.map(e => e.meta.actual), expectedActuals);
  assert.ok(trace.every(e => e.meta.source.startsWith("dev-workbench.android-apps.")));
  assert.equal(r.payload.applied, false);
  assert.equal(r.payload.deployed, false);
});
