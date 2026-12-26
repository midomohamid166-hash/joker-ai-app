import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const chatHtml = readFileSync(new URL("../../chat.html", import.meta.url), "utf8");
const gameStudio = readFileSync(new URL("../../game-studio.html", import.meta.url), "utf8");
const storeHtml = readFileSync(new URL("../../store.html", import.meta.url), "utf8");
const videoStudio = readFileSync(new URL("../../video-studio.html", import.meta.url), "utf8");
const mediaStudio = readFileSync(new URL("../../media-studio.html", import.meta.url), "utf8");
const cyberLab = readFileSync(new URL("../../cyber-lab.html", import.meta.url), "utf8");
const jokerMemory = readFileSync(new URL("../../joker-memory.js", import.meta.url), "utf8");
const jokerSkills = readFileSync(new URL("../../joker-skills.js", import.meta.url), "utf8");
const inlineScripts = source => [...source.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)]
  .map(match => match[1])
  .filter(source => source.trim());

test("main and live chat frontend inline JavaScript parses", () => {
  for (const [name, page] of [["index", html], ["chat", chatHtml]]) {
    const scripts = inlineScripts(page);
    assert.ok(scripts.length > 0, "expected an inline application script in " + name);
    for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  }
});

test("generated game previews receive a no-network CSP before sandbox execution", () => {
  const start = gameStudio.indexOf("function safeHtml(raw){");
  const end = gameStudio.indexOf("\nfunction smoke(", start);
  assert.ok(start >= 0 && end > start, "safeHtml function should exist");
  const safeHtml = vm.runInNewContext("(" + gameStudio.slice(start, end) + ")");
  const fixture = "<!doctype html><html><head></head><body><main>" +
    "A fully playable game with a visible arena, clear instructions, controls, score, levels, rewards, pause and restart. " +
    "Explore the world, complete missions, collect items and unlock new areas. " +
    "Detailed game content, characters, environments, controls, objectives and progression. ".repeat(30) +
    "</main><script>document.body.dataset.ready='yes';</script></body></html>";
  const output = safeHtml(fixture);
  assert.match(output, /Content-Security-Policy/);
  assert.match(output, /connect-src 'none'/);
  assert.match(output, /default-src 'none'/);
  assert.throws(() => safeHtml(fixture.replace("</head>", '<meta http-equiv="refresh" content="0;url=https://bad.example"></head>')), /إعادة توجيه/);
  assert.throws(() => safeHtml(fixture.replace("</head>", '<script src="https://bad.example/x.js"></script></head>')), /ملفات خارجية/);
});

test("Joker Local browser bootstrap exposes a working localGenerate before routing", async () => {
  const localBrainSource = readFileSync(new URL("../../joker-local-brain.js", import.meta.url), "utf8");
  const routerSource = readFileSync(new URL("../../joker-brain-router.js", import.meta.url), "utf8");
  const sandbox = { Date, Math, Set, Map, JSON, String, Error, Object, Array, Number, RegExp };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(localBrainSource, sandbox, { filename: "joker-local-brain.js" });
  vm.runInNewContext(routerSource, sandbox, { filename: "joker-brain-router.js" });
  assert.equal(typeof sandbox.JokerLocalBrain?.generate, "function");
  const localGenerate = input => sandbox.JokerLocalBrain.generate(input);
  assert.equal(typeof localGenerate, "function");
  const router = sandbox.JokerBrainRouter.create({
    isOnline: () => true,
    cloud: async () => { const error = new Error("simulated Groq 429"); error.status = 429; throw error; },
    local: localGenerate
  });
  const a = await router.generate({ messages: [{ role: "user", content: "احسب ٧٥ ÷ ٣" }] });
  const b = await router.generate({ messages: [{ role: "user", content: "12 × (3 + 2)" }] });
  assert.equal(a.provider, "Joker Local");
  assert.equal(a.result.reply, "الناتج: 25");
  assert.equal(b.provider, "Joker Local");
  assert.equal(b.result.reply, "الناتج: 60");
});

test("Live chat route loads the local brain before the router and preserves independent memory", () => {
  const localBrainScript = chatHtml.indexOf('<script src="./joker-local-brain.js"></script>');
  const routerScript = chatHtml.indexOf('<script src="./joker-brain-router.js"></script>');
  assert.ok(localBrainScript >= 0, "live chat must load Joker Local Brain");
  assert.ok(routerScript > localBrainScript, "local brain must load before the shared router");
  assert.ok(chatHtml.includes('<script src="./joker-memory.js"></script>'));
  assert.ok(chatHtml.includes('<script src="./joker-skills.js"></script>'));
  assert.ok(chatHtml.includes('const jokerSkills=window.JokerSkills;'));
  assert.ok(chatHtml.includes('jokerSkills?.contextFor(prompt)'));
  assert.match(jokerSkills, /مراجع أمان/);
  assert.match(jokerSkills, /مصمم ألعاب/);
  assert.ok(chatHtml.includes('const jokerMemory=window.JokerMemory?.create();'));
  assert.ok(chatHtml.includes('handleJokerMemoryCommand'));
  assert.ok(chatHtml.includes('requestReply(prompt,regenerateMode=false,memoryContext=""'));
  assert.ok(chatHtml.includes('jokerMemory?.contextFor(prompt,3)'));
  assert.ok(chatHtml.includes('اسأل ذاكرتي'));
  assert.ok(chatHtml.includes('حتى 3 ملاحظات مطابقة'));
  assert.ok(chatHtml.includes('لا تحفظ كلمات مرور أو مفاتيح API'));
  assert.match(jokerMemory, /localStorage/);
  assert.match(jokerMemory, /MAX_ITEMS = 100/);
});

test("creator exposes local save, reopen, and HTML export", () => {
  assert.match(html, /id="creatorSaveProject"/);
  assert.match(html, /id="creatorOpenProject"/);
  assert.match(html, /id="creatorExportProject"/);
  assert.match(html, /joker\.creator\.projects\.v1/);
});

test("Game Studio inline JavaScript parses and builds games from the user's idea", () => {
  const scripts = inlineScripts(gameStudio);
  assert.ok(scripts.length > 0, "expected a Game Studio script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(gameStudio, /id="idea"/);
  assert.match(gameStudio, /id="build"/);
  assert.match(gameStudio, /\/api\/chat/);
  assert.match(gameStudio, /id="frame"/);
  assert.match(gameStudio, /joker\.game\.projects\.v2/);
  assert.match(gameStudio, /ليست صفحة تعريفية أو نموذجًا صغيرًا/);
  assert.ok(gameStudio.includes('querySelectorAll("main,[role=application],.game,.stage")'));
  assert.doesNotMatch(gameStudio, /id="pause"/);
});

test("Video Studio inline JavaScript parses and export failures clean up", () => {
  const scripts = inlineScripts(videoStudio);
  assert.ok(scripts.length > 0, "expected a Video Studio script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(videoStudio, /500\*1024\*1024/);
  assert.match(videoStudio, /تعذر بدء التصدير/);
  assert.match(videoStudio, /stream\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\)/);
});

test("Creator does not claim local save succeeded when storage fails", () => {
  assert.match(html, /const saved=saveCreatorProject\(false\)/);
  assert.match(html, /لكن تعذّر حفظها محليًا/);
  assert.match(html, /لكن تعذّر حفظه محليًا/);
});

test("GPT supervisor mode is selectable and reports Groq readiness", () => {
  assert.match(html, /<option value="gpt">المساعد الرئيسي — Groq<\/option>/);
  assert.match(html, /id="gptProviderStatus"/);
  assert.match(html, /d\.providers\?\.groq/);
  assert.match(html, /Groq/);
});

test("GPT replies can be handed to Joker with the original request and GPT guidance", () => {
  assert.match(html, /إرسال لجوكر للتنفيذ/);
  assert.match(html, /طلب المستخدم الأصلي:/);
  assert.match(html, /توجيه GPT ومراجعته:/);
  assert.match(html, /prepareCreatorForIdea\(original\.content\)/);
  assert.match(html, /راجع النوع والاختيارات ثم اضغط إنشاء/);
});

test("brain router sends only a persona ID and conversation turns to the cloud gateway", () => {
  assert.ok(html.includes("brainRouter.generate({persona:state.settings.persona,messages}"));
  assert.ok(html.includes("JSON.stringify({persona,messages,task})"));
  assert.doesNotMatch(html, /role:\\s*["']system["']/);
});

test("Creator export preserves Unicode letters and digits in filenames", () => {
  assert.match(html, /replace\(\/\[\^\\p\{L\}\\p\{N\}\._-\]\+\/gu/);
});


const mimo3d = readFileSync(new URL("../../mimo-3d.html", import.meta.url), "utf8");

test("Joker opens the dedicated interactive Mimo layered-rig experience", () => {
  assert.ok(html.includes('window.location.href="./mimo-3d.html"'));
  assert.ok(mimo3d.includes('<canvas id="mimo"'));
  assert.ok(mimo3d.includes("getContext('2d'"));
  assert.ok(mimo3d.includes("requestAnimationFrame(frame)"));
  assert.ok(mimo3d.includes("new Image()"));
});

test("Mimo exposes twelve distinct states and matching descriptions", () => {
  const keys = ["idle", "think", "talk", "hello", "happy", "surprise", "sorry", "touch", "cry", "sit", "bow", "love"];
  const labelsStart = mimo3d.indexOf("const labels={");
  const descriptionsStart = mimo3d.indexOf("const descriptions={");
  const labelsBlock = mimo3d.slice(labelsStart, mimo3d.indexOf("};", labelsStart));
  const descriptionsBlock = mimo3d.slice(descriptionsStart, mimo3d.indexOf("};", descriptionsStart));
  for (const key of keys) {
    assert.ok(mimo3d.includes('data-state="' + key + '"'), "missing state button: " + key);
    assert.ok(labelsBlock.includes(key + ":'"), "missing state label: " + key);
    assert.ok(descriptionsBlock.includes(key + ":'"), "missing state description: " + key);
  }
  assert.ok(labelsStart >= 0);
  assert.ok(descriptionsStart >= 0);
  assert.equal((mimo3d.match(/<button[^>]*data-state="/g) || []).length, 12);
});

test("Mimo viewer embeds its WebP character layers without missing external asset paths", () => {
  assert.ok(mimo3d.includes("const A={"));
  const embeddedLayers = [...mimo3d.matchAll(new RegExp('"([a-z-]+)":"data:image/webp;base64,', "g"))].map(match => match[1]);
  for (const layer of ["base", "left-upper", "left-lower", "right-upper", "right-lower"]) {
    assert.ok(embeddedLayers.includes(layer), "missing embedded rig layer: " + layer);
  }
  assert.ok(embeddedLayers.length >= 10, "expected independently rendered character layers");
  assert.ok(!mimo3d.includes("assets/mimo/2d/"));
});

test("Mimo 2D rig animates independent limbs, eyes, blinking, and emotional effects", () => {
  for (const feature of ["function arm(", "function leg(", "function joint(", "ctx.drawImage(imgs[n]", "function drawEyes(", "function targets(", "nextBlink", "tear(", "requestAnimationFrame(frame)"]) {
    assert.ok(mimo3d.includes(feature), "missing motion feature: " + feature);
  }
});

test("Media Studio inline JavaScript parses and exposes local image editing and AI SVG creation", () => {
  const scripts = inlineScripts(mediaStudio);
  assert.ok(scripts.length > 0, "expected a Media Studio script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  for (const id of ["imageFile","imageCanvas","brightness","contrast","saturation","rotation","overlayText","generateVector","downloadSvg","makeStoryboard"]) {
    assert.match(mediaStudio, new RegExp('id="' + id + '"'));
  }
  assert.match(mediaStudio, /cleanSvg/);
  assert.match(mediaStudio, /script,style,foreignObject/);
  assert.ok(mediaStudio.includes('v.startsWith("#")'));
  assert.match(mediaStudio, /\/api\/chat/);
  assert.match(mediaStudio, /توليد الفيديو الفعلي غير مفعّل حاليًا/);
});

test("Cyber Lab inline JavaScript parses and keeps its tools local and defensive", () => {
  const scripts = inlineScripts(cyberLab);
  assert.ok(scripts.length > 0, "expected a Cyber Lab script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  for (const id of ["makePassword","passwordCheck","makeHash","checkUrl","encodeBase","decodeBase","auditChecks"]) {
    assert.match(cyberLab, new RegExp('id="' + id + '"'));
  }
  assert.match(cyberLab, /crypto\.getRandomValues/);
  assert.match(cyberLab, /crypto\.subtle\.digest/);
  assert.match(cyberLab, /لا تنفّذ اختراقًا أو فحصًا هجوميًا/);
});

test("Main navigation exposes the new Cyber and Media studios", () => {
  assert.match(html, /href="\.\/cyber-lab\.html"/);
  assert.match(html, /href="\.\/media-studio\.html"/);
});

test("Store catalog exposes search, sorting, and local favorites", () => {
  assert.match(readFileSync(new URL("../../store.html", import.meta.url), "utf8"), /id="catalogSearch"/);
  const store = readFileSync(new URL("../../store.html", import.meta.url), "utf8");
  assert.match(store, /id="catalogSort"/);
  assert.match(store, /joker\.store\.favorites\.v1/);
  assert.match(store, /id="showFavorites"/);
  assert.match(store, /لا تستقبل مدفوعات إلكترونية/);
});

test("App Builder includes dedicated website, dashboard, and business-system profiles", () => {
  assert.match(html, /id:"website"/);
  assert.match(html, /id:"dashboard"/);
  assert.match(html, /id:"businessapp"/);
  assert.match(html, /id:"portfolio"/);
  assert.match(html, /إذا كان المطلوب موقع ويب/);
  assert.match(html, /إذا كان المطلوب لوحة تحكم/);
  assert.match(html, /إذا كان المطلوب نظام إدارة أعمال/);
});

test("Cyber Lab audits real same-origin security headers", () => {
  assert.match(cyberLab, /id="checkHeaders"/);
  assert.match(cyberLab, /fetch\("\/api\/health"/);
  const config = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
  const headers = config.headers.find(x => x.source === "/(.*)").headers;
  const names = headers.map(x => x.key.toLowerCase());
  for (const name of ["strict-transport-security","x-content-type-options","referrer-policy","x-frame-options","permissions-policy"]) {
    assert.ok(names.includes(name), "missing " + name);
  }
});

test("Workbench draft restoration is account scoped and prefers the latest valid save", () => {
  const source = readFileSync(new URL("../../dev-workbench.js", import.meta.url), "utf8");
  assert.doesNotThrow(() => new vm.Script(source));
  assert.match(source, /account\.signedIn/);
  assert.match(source, /account\.userId/);
  assert.ok(source.includes('DRAFT_STORAGE + "." + account.userId'));
  assert.match(source, /Date\.parse\(local\.savedAt\)/);
  assert.match(source, /Date\.parse\(draft\.savedAt\)/);
  assert.match(source, /validDraft\(local\)/);
});

test("Video Studio connects its AI generation panel to authenticated Runway tasks", () => {
  const scripts = inlineScripts(videoStudio);
  assert.ok(scripts.length > 0, "expected Video Studio controller");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(videoStudio, /src="\.\/supabase\/client\.js"/);
  for (const id of ["aiPrompt","aiDuration","aiRatio","aiAudio","aiGenerate","aiStatus","aiResult","aiDownload"]) {
    assert.match(videoStudio, new RegExp('id="' + id + '"'));
  }
  assert.match(videoStudio, /JokerSupabase\.execute\("getAuthContext"\)/);
  assert.match(videoStudio, /fetch\("\/api\/runway"/);
  assert.match(videoStudio, /aiRequest\("video"/);
  assert.match(videoStudio, /aiRequest\("status"/);
  assert.match(videoStudio, /Runway/);
});

test("store cart validates restored local rows and offers stock-bounded quantity controls", () => {
  assert.match(storeHtml, /Number\.isInteger\(Number\(p\.quantity\)\)/);
  assert.match(storeHtml, /Number\(p\.stock\)>=Number\(p\.quantity\)/);
  assert.match(storeHtml, /minus\.disabled=p\.quantity<=1/);
  assert.match(storeHtml, /plus\.disabled=p\.quantity>=Math\.min\(p\.stock,99\)/);
  assert.match(storeHtml, /وصلت للكمية المتاحة من هذا المنتج/);
  assert.match(storeHtml, /تقليل كمية /);
  assert.match(storeHtml, /زيادة كمية /);
  assert.match(storeHtml, /minus\.onclick=\(\)=>\{if\(p\.quantity<=1\)return;p\.quantity--;drawCart\(\);persistCart\(\);\}/);
  assert.match(storeHtml, /p\.quantity\+\+;drawCart\(\);persistCart\(\);/);
});

test("store checkout delegates final price and stock validation to the database order function", () => {
  assert.match(storeHtml, /execute\("createOrder"/);
  const migration = readFileSync(new URL("../../supabase/storefront-migration.sql", import.meta.url), "utf8");
  assert.match(migration, /create_store_order/);
  assert.match(migration, /v_product\.price \* v_quantity/);
  assert.match(migration, /stock = stock - v_quantity/);
});


test("creator cards render model or user supplied labels as text, never HTML", () => {
  for (const [name, page] of [["index", html], ["chat", chatHtml]]) {
    const start = page.indexOf("function renderCreatorCards");
    const end = page.indexOf("\nfunction prepareCreatorForIdea", start);
    assert.ok(start >= 0 && end > start, name + " creator renderer should exist");
    const renderer = page.slice(start, end);
    assert.match(renderer, /Object\.prototype\.hasOwnProperty\.call\(scenes,item\.id\)/);
    assert.match(renderer, /fallback\.textContent=String\(item\.icon/);
    assert.match(renderer, /title\.textContent=String\(item\.name/);
    assert.match(renderer, /description\.textContent=String\(item\.desc/);
    assert.doesNotMatch(renderer, /<strong>'\+item\.name/);
    assert.doesNotMatch(renderer, /<small>'\+item\.desc/);
  }
});


test("browser assets do not embed server provider credentials or Supabase service-role keys", () => {
  const pages = [html, chatHtml, gameStudio, storeHtml, videoStudio, mediaStudio, cyberLab];
  for (const page of pages) {
    assert.doesNotMatch(page, /(?:GROQ|GEMINI|OPENAI)_API_KEY(?:_\\d+)?\\s*[:=]\\s*["'][^"']{8,}/i);
    assert.doesNotMatch(page, /SUPABASE_SERVICE_ROLE_KEY\\s*[:=]\\s*["'][^"']{8,}/i);
  }
});
