// Deferred standalone studio contracts; run only in its future application gate.
// Paths adjusted to repository root; original assertions preserved.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const home=readFileSync(new URL("../home.html",import.meta.url),"utf8");
const index=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const design=readFileSync(new URL("../design-studio.html",import.meta.url),"utf8");
const videoStudio=readFileSync(new URL("../video-studio.html",import.meta.url),"utf8");
const inlineScripts=source=>[...source.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(s=>s.trim());
test("design studio is routed from home and requires explicit approval before generation", () => {
  assert.match(home, /href="design-studio\.html"/);
  assert.match(home, /design-studio\|design-gallery\|joker-tools/);
  assert.match(design, /id="approveDesign"/);
  assert.match(design, /\$\("approveDesign"\)\.onclick=/);
  assert.match(design, /async function create\(\)/);
});


test("Video Studio inline JavaScript parses and export failures clean up", () => {
  const scripts = inlineScripts(videoStudio);
  assert.ok(scripts.length > 0, "expected a Video Studio script");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(videoStudio, /500\*1024\*1024/);
  assert.match(videoStudio, /تعذر بدء التصدير/);
  assert.match(videoStudio, /stream\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\)/);
});


test("Video Studio keeps local editing and disables paid AI generation", () => {
  const scripts = inlineScripts(videoStudio);
  assert.ok(scripts.length > 0, "expected Video Studio controller");
  for (const source of scripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(videoStudio, /src="\.\/supabase\/client\.js"/);
  for (const id of ["aiPrompt","aiDuration","aiRatio","aiAudio","aiGenerate","aiStatus","aiResult","aiDownload"]) {
    assert.match(videoStudio, new RegExp('id="' + id + '"'));
  }
  assert.match(videoStudio, /aiButton\.disabled=true/);
  assert.match(videoStudio, /التوليد الحي عبر مزود مدفوع متوقف/);
  assert.doesNotMatch(videoStudio, /fetch\("\/api\/runway"/);
  assert.match(videoStudio, /أدوات القص وإضافة العناوين والتصدير المحلي/);
});


// Original combined navigation contract for the deferred studio.
test("Main navigation exposes the new Cyber and Media studios", () => {
  assert.match(home, /href="\.\/cyber-lab\.home"/);
  assert.match(home, /href="\.\/media-studio\.home"/);
});


