"use strict";

const DEFAULT_TTL_MS = 30_000;
const MAX_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MAX_ENTRIES = 128;
const MAX_KEY_LENGTH = 160;
const MAX_VALUE_BYTES = 32 * 1024;
const SECRET_PATTERN = /(?:\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|client[_-]?secret|private[_-]?key)\b\s*[:=]\s*\S+|\b(?:sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,})\b)/i;

function create(options = {}) {
  const maxEntries = Math.max(1, Math.min(2048, Number(options.maxEntries) || DEFAULT_MAX_ENTRIES));
  const defaultTtlMs = Math.max(1, Math.min(MAX_TTL_MS, Number(options.ttlMs) || DEFAULT_TTL_MS));
  const now = typeof options.now === "function" ? options.now : Date.now;
  const entries = new Map();

  function keyOf(value) {
    const key = String(value == null ? "" : value).trim();
    if (!key || key.length > MAX_KEY_LENGTH || /[\u0000-\u001f\u007f]/.test(key)) {
      throw new TypeError("Invalid backend memory key.");
    }
    if (SECRET_PATTERN.test(key)) throw new TypeError("Secret-like keys are not allowed in backend memory.");
    return key;
  }

  function clone(value) {
    let serialized;
    try { serialized = JSON.stringify(value); }
    catch (_) { throw new TypeError("Backend memory accepts JSON-safe values only."); }
    if (serialized === undefined || serialized.length > MAX_VALUE_BYTES) {
      throw new RangeError("Backend memory value is empty or exceeds the size limit.");
    }
    if (SECRET_PATTERN.test(serialized)) throw new TypeError("Secret-like values are not allowed in backend memory.");
    return JSON.parse(serialized);
  }

  function prune() {
    const time = now();
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= time) entries.delete(key);
    }
  }

  function get(key) {
    const normalized = keyOf(key);
    const entry = entries.get(normalized);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) {
      entries.delete(normalized);
      return undefined;
    }
    entries.delete(normalized);
    entries.set(normalized, entry);
    return clone(entry.value);
  }

  function set(key, value, ttlMs) {
    const normalized = keyOf(key);
    const safeValue = clone(value);
    const ttl = ttlMs == null ? defaultTtlMs : Number(ttlMs);
    if (!Number.isFinite(ttl) || ttl < 1 || ttl > MAX_TTL_MS) {
      throw new RangeError("Backend memory TTL must be between 1ms and 24h.");
    }
    prune();
    entries.delete(normalized);
    entries.set(normalized, { value: safeValue, expiresAt: now() + ttl });
    while (entries.size > maxEntries) entries.delete(entries.keys().next().value);
    return { key: normalized, expiresAt: now() + ttl, size: entries.size };
  }

  function remove(key) { return entries.delete(keyOf(key)); }
  function clear() { const removed = entries.size; entries.clear(); return removed; }
  function stats() { prune(); return Object.freeze({ size: entries.size, maxEntries, defaultTtlMs, storage: "process-memory-only" }); }

  return Object.freeze({ get, set, delete: remove, clear, stats });
}

module.exports = Object.freeze({ create, DEFAULT_TTL_MS, MAX_TTL_MS, MAX_VALUE_BYTES });
