import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const gameStudio = readFileSync(new URL("../../game-studio.html", import.meta.url), "utf8");
const videoStudio = readFileSync(new URL("../../video-studio.html", import.meta.url), "utf8");
const store = readFileSync(new URL("../../store.html", import.meta.url), "utf8");
const inlineScripts = source => [...source.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)]
  .map(match => match[1])
  .filter(source => source.trim());

test("main frontend inline JavaScript parses", () => {
  const scripts = inlineScripts(html);
  assert.ok(scripts.length > 0, "expected an inline application script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
});

test("creator exposes local save, reopen, and HTML export", () => {
  assert.match(html, /id="creatorSaveProject"/);
  assert.match(html, /id="creatorOpenProject"/);
  assert.match(html, /id="creatorExportProject"/);
  assert.match(html, /joker\.creator\.projects\.v1/);
});

test("Game Studio inline JavaScript parses and exposes pause and saved best score", () => {
  const scripts = inlineScripts(gameStudio);
  assert.ok(scripts.length > 0, "expected a Game Studio script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(gameStudio, /id="pause"/);
  assert.match(gameStudio, /joker\.game-studio\.best\.v1/);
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
  assert.match(html, /GROQ_API_KEY/);
});

test("GPT replies can be handed to Joker with the original request and GPT guidance", () => {
  assert.match(html, /إرسال لجوكر للتنفيذ/);
  assert.match(html, /طلب المستخدم الأصلي:/);
  assert.match(html, /توجيه GPT ومراجعته:/);
  assert.match(html, /prepareCreatorForIdea\(original\.content\)/);
  assert.match(html, /راجع النوع والاختيارات ثم اضغط إنشاء/);
});

test("browser sends only a persona ID and conversation turns", () => {
  assert.match(html, /JSON\.stringify\(\{persona:state\.settings\.persona,messages\}\)/);
  assert.doesNotMatch(html, /role:\s*["']system["']/);
});

test("Creator export preserves Unicode letters and digits in filenames", () => {
  assert.match(html, /replace\(\/\[\^\\p\{L\}\\p\{N\}\._-\]\+\/gu/);
});


const mimo3d = readFileSync(new URL("../../mimo-3d.html", import.meta.url), "utf8");

test("Joker opens the dedicated interactive Mimo 3D experience", () => {
  assert.match(html, /window\.location\.href="\.\/mimo-3d\.html"/);
  assert.match(mimo3d, /three@0\.170\.0\/build\/three\.module\.js/);
  assert.match(mimo3d, /new THREE\.WebGLRenderer/);
});

test("Mimo 3D exposes all eight distinct states and state descriptions", () => {
  const keys = ["idle", "think", "talk", "hello", "happy", "surprise", "sorry", "touch"];
  for (const key of keys) {
    assert.match(mimo3d, new RegExp('data-state="' + key + '"'));
    assert.match(mimo3d, new RegExp(key + ':"[^"]+"'));
  }
  assert.match(mimo3d, /const labels=\{/);
  assert.match(mimo3d, /const descriptions=\{/);
  assert.equal((mimo3d.match(/<button[^>]*data-state="/g) || []).length, 8);
});

test("Mimo viewer describes its expected WebP rig assets consistently", () => {
  assert.match(mimo3d, /طبقات WebP الشفافة/);
  assert.doesNotMatch(mimo3d, /طبقات PNG/);
  for (const asset of ["background","cape-left","cape-right","body","arm-left","arm-right","head"]) {
    assert.ok(mimo3d.includes("./assets/mimo/2d/" + asset + ".webp"));
  }
});

test("Mimo 3D maps GLB animation clips and provides independent 2D layer motion hooks", () => {
  assert.match(mimo3d, /new THREE\.AnimationMixer\(model\)/);
  assert.match(mimo3d, /mixer\.clipAction\(clip\)/);
  assert.match(mimo3d, /fadeOut\(\.18\)/);
  assert.match(mimo3d, /fadeIn\(\.18\)\.play\(\)/);
  assert.match(mimo3d, /\.layer\.arm-right/);
  assert.match(mimo3d, /\.eyes/);
  assert.match(mimo3d, /@keyframes capeSway/);
  assert.match(mimo3d, /@keyframes blink/);
  for (const asset of ["background","cape-left","cape-right","body","arm-left","arm-right","head"]) {
    assert.ok(mimo3d.includes("assets/mimo/2d/" + asset + ".webp"), "missing 2D rig layer: " + asset);
  }
  assert.match(mimo3d, /mimo\.glb/);
});

test("creator uses a dedicated long-output generation endpoint", () => {
  assert.match(html, /fetch\("\/api\/create-project"/);
  assert.match(html, /id:"website",name:"موقع إلكتروني"/);
});
test("store loads Supabase before its inline startup and has a local demo fallback", () => {
  assert.match(store, /<script src="\.\/supabase\/client\.js"><\/script>/);
  assert.doesNotMatch(store, /<script src="\.\/supabase\/client\.js" defer>/);
  assert.match(store, /joker\.store\.demo\.products\.v1/);
  assert.match(store, /loadProducts\(\);syncCloudCart\(\)/);
  assert.match(store, /طلب تجريبي على هذا الجهاز فقط/);
  const scripts = inlineScripts(store);
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
});
