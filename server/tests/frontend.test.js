import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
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
