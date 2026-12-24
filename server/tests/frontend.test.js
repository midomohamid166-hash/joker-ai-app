import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const gameStudio = readFileSync(new URL("../../game-studio.html", import.meta.url), "utf8");
const videoStudio = readFileSync(new URL("../../video-studio.html", import.meta.url), "utf8");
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

test("browser sends only a persona ID and conversation turns", () => {
  assert.match(html, /JSON\.stringify\(\{persona:state\.settings\.persona,messages\}\)/);
  assert.doesNotMatch(html, /role:\s*["']system["']/);
});

test("Creator export preserves Unicode letters and digits in filenames", () => {
  assert.match(html, /replace\(\/\[\^\\p\{L\}\\p\{N\}\._-\]\+\/gu/);
});
