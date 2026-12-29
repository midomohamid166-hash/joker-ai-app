"use strict";
const crypto = require("node:crypto");
const PREFIXES = Object.freeze(["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"]);
function assertPrefix(prefix) {
  if (!PREFIXES.includes(prefix)) throw new TypeError("Unsupported provider credential namespace");
}
function getProviderKeyInventory(prefix, includeBase = false) {
  assertPrefix(prefix);
  const suffix = new RegExp("^" + prefix + "_([1-9][0-9]*)$");
  const names = Object.keys(process.env).map(name => {
    if (includeBase && name === prefix) return { name, index: 0 };
    const match = name.match(suffix);
    return match ? { name, index: Number(match[1]) } : null;
  }).filter(Boolean).sort((a,b) => a.index - b.index || a.name.localeCompare(b.name));
  const firstNameByDigest = new Map();
  return names.map(({name}) => ({ name, key: String(process.env[name] || "").trim() }))
    .filter(item => item.key)
    .map(item => {
      const digest = crypto.createHash("sha256").update(item.key, "utf8").digest("hex");
      const duplicateOf = firstNameByDigest.get(digest) || null;
      if (!duplicateOf) firstNameByDigest.set(digest, item.name);
      return { ...item, duplicateOf };
    });
}
function getNamedProviderKeys(prefix, _legacyCount, includeBase = false) {
  return getProviderKeyInventory(prefix, includeBase)
    .filter(item => !item.duplicateOf)
    .map(({name,key}) => ({name,key}));
}
function getProviderKeys(prefix, _legacyCount, includeBase = false) {
  return getNamedProviderKeys(prefix, undefined, includeBase).map(item => item.key);
}
function getDuplicateProviderKeyGroups(prefix, includeBase = false) {
  const groups = new Map();
  for (const item of getProviderKeyInventory(prefix, includeBase)) {
    if (!item.duplicateOf) continue;
    const names = groups.get(item.duplicateOf) || [item.duplicateOf];
    names.push(item.name);
    groups.set(item.duplicateOf, names);
  }
  return [...groups.values()];
}
module.exports = Object.freeze({ getProviderKeyInventory, getNamedProviderKeys, getProviderKeys, getDuplicateProviderKeyGroups });
