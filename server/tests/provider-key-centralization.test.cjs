"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const central = path.join(root, "server", "lib", "provider-keys.cjs");
const directRead = /process\.env\s*(?:\.\s*(?:GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY)\b|\[\s*["'](?:GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY)["']\s*\])/;

function walk(directory) {
  const found = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "tests") continue;
    const full = path.join(directory, entry.name);
    const relative = path.relative(root, full).split(path.sep).join("/");
    // server/api remains deferred until the Vercel root directory for the legacy server project is confirmed.
    if (relative.startsWith("server/api/")) continue;
    if (entry.isDirectory()) found.push(...walk(full));
    else if (/\.(?:c?js|mjs)$/.test(entry.name) && !/\.test\./.test(entry.name)) found.push(full);
  }
  return found;
}

test("provider credentials are read only by the central provider-key module in the active app runtime", () => {
  const offenders = walk(root)
    .filter(file => file !== central)
    .filter(file => directRead.test(fs.readFileSync(file, "utf8")))
    .map(file => path.relative(root, file));
  assert.deepEqual(offenders, [], "direct provider-key reads found outside server/lib/provider-keys.cjs");
  const source = fs.readFileSync(central, "utf8");
  assert.match(source, /process\.env/);
  assert.match(source, /getNamedProviderKeys/);
});
