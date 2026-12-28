"use strict";
const LIMITS = Object.freeze({ GROQ_API_KEY: 30, GEMINI_API_KEY: 30, OPENROUTER_API_KEY: 30 });
function getNamedProviderKeys(prefix, numberedCount, includeBase = false) {
  if (!Object.prototype.hasOwnProperty.call(LIMITS, prefix)) throw new TypeError("Unsupported provider credential namespace");
  const count = Math.max(0, Math.min(Number.isInteger(numberedCount) ? numberedCount : 0, LIMITS[prefix]));
  const names = [...(includeBase ? [prefix] : []), ...Array.from({ length: count }, (_, i) => prefix + "_" + (i + 1))];
  return names.map(name => ({ name, key: String(process.env[name] || "").trim() })).filter(item => item.key);
}
function getProviderKeys(prefix, numberedCount, includeBase = false) {
  return getNamedProviderKeys(prefix, numberedCount, includeBase).map(item => item.key);
}
module.exports = Object.freeze({ getNamedProviderKeys, getProviderKeys });
