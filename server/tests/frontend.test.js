import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const gameStudio = readFileSync(new URL("../../game-studio.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\\b(?![^>]*\\bsrc\\s*=)[^>]*>([\\s\\S]*?)<\\/script\\s*>/gi)]
  .map(match => match[1])
  .filter(source => source.trim());

test("main frontend inline JavaScript parses", () => {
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
  const gameScripts = [...gameStudio.matchAll(/<script\\b(?![^>]*\\bsrc\\s*=)[^>]*>([\\s\\S]*?)<\\/script\\s*>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.ok(gameScripts.length > 0, "expected a Game Studio script");
  for (const source of gameScripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.match(gameStudio, /id="pause"/);
  assert.match(gameStudio, /joker\.game-studio\.best\.v1/);
});
