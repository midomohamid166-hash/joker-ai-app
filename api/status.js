"use strict";
const { verifyOwner } = require("../lib/owner-auth.js");
const { getNamedProviderKeys, getProviderKeyInventory, getDuplicateProviderKeyGroups } = require("../lib/provider-keys.js");

let auditInFlight = false;

const groups = {
  groq: { prefix: "GROQ_API_KEY", base: true },
  gemini: { prefix: "GEMINI_API_KEY", base: false },
  openrouter: { prefix: "OPENROUTER_API_KEY", base: false }
};

function keysFor(group) {
  return getNamedProviderKeys(group.prefix, undefined, group.base);
}
function inventoryFor(group) {
  return getProviderKeyInventory(group.prefix, group.base);
}
function lastBook() {
  try {
    const books = require("../joker-learning.js").books();
    const book = books.reduce((best, item) =>
      Number(item.id) > Number(best?.id || 0) ? item : best
    );
    return book ? { id: Number(book.id), title: String(book.title || "") } : null;
  } catch {
    return null;
  }
}

function classify(status, error) {
  const code = String(error?.code || error?.status || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  if (status >= 200 && status < 300) return { category: "valid", reason: "METADATA_ENDPOINT_ACCEPTED" };
  if (status === 429) return { category: "quota", reason: "HTTP_429_QUOTA_OR_RATE_LIMIT" };
  if (status === 401 || /invalid_api_key|api_key_invalid|key_invalid|revoked_api_key|invalid api key/.test(code + " " + message)) {
    return { category: "invalid", reason: "INVALID_CREDENTIAL_RESPONSE" };
  }
  return { category: "uncertain", reason: status ? "HTTP_" + status + "_AMBIGUOUS_OR_TEMPORARY" : "NETWORK_ERROR_OR_TIMEOUT" };
}

async function probe(provider, item) {
  let url;
  let headers;
  if (provider === "groq") {
    url = "https://api.groq.com/openai/v1/models";
    headers = { Authorization: "Bearer " + item.key };
  } else if (provider === "gemini") {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model);
    headers = { "x-goog-api-key": item.key };
  } else {
    url = "https://openrouter.ai/api/v1/key";
    headers = { Authorization: "Bearer " + item.key };
  }

  const startedAt = Date.now();
  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(5000)
    });
    let body = {};
    try { body = await response.json(); } catch {}
    return {
      envName: item.name,
      provider,
      ...classify(response.status, body?.error || body),
      httpStatus: response.status,
      elapsedMs: Math.max(0, Date.now() - startedAt)
    };
  } catch {
    return {
      envName: item.name,
      provider,
      ...classify(0, null),
      httpStatus: null,
      elapsedMs: Math.max(0, Date.now() - startedAt)
    };
  }
}

async function scanOwnerStatus() {
  const pools = Object.fromEntries(
    Object.entries(groups).map(([name, group]) => [name, keysFor(group)])
  );
  const inventories = Object.fromEntries(
    Object.entries(groups).map(([name, group]) => [name, inventoryFor(group)])
  );
  const configured = Object.values(pools).reduce((sum, items) => sum + items.length, 0);
  const variableNames = Object.values(inventories).reduce((sum, items) => sum + items.length, 0);
  const startedAt = Date.now();
  const keyChecks = [];

  // One metadata-only GET per unique key; sequential requests minimize bursts.
  for (const [provider, items] of Object.entries(pools)) {
    for (const item of items) keyChecks.push(await probe(provider, item));
  }

  const counts = { valid: 0, quota: 0, invalid: 0, uncertain: 0 };
  for (const check of keyChecks) counts[check.category]++;
  const providers = {};
  for (const name of Object.keys(groups)) {
    const own = keyChecks.filter(check => check.provider === name);
    const providerCounts = { valid: 0, quota: 0, invalid: 0, uncertain: 0 };
    for (const check of own) providerCounts[check.category]++;
    providers[name] = {
      configured: pools[name].length,
      variableNames: inventories[name].length,
      duplicateValues: inventories[name].length - pools[name].length,
      ...providerCounts,
      unchecked: 0,
      metadataOnly: true
    };
  }

  return {
    ok: true,
    owner: true,
    checkedAt: new Date().toISOString(),
    elapsedMs: Math.max(0, Date.now() - startedAt),
    providers,
    total: {
      configured,
      variableNames,
      duplicateValues: variableNames - configured,
      unchecked: 0,
      ...counts
    },
    keyChecks,
    failedKeys: keyChecks.filter(check => check.category !== "valid").map(({ envName, provider, category, reason, httpStatus, elapsedMs }) => ({ envName, provider, category, reason, httpStatus, elapsedMs })),
    lastBook: lastBook(),
    probeScope: "One metadata/list GET per unique key. No generation request or token usage. A valid result confirms metadata endpoint acceptance only; it does not prove generation permission, model access, or remaining quota."
  };
}


async function runGenerationProof() {
  const providers = [
    { name: "groq", prefix: "GROQ_API_KEY", includeBase: true },
    { name: "gemini", prefix: "GEMINI_API_KEY", includeBase: false },
    { name: "openrouter", prefix: "OPENROUTER_API_KEY", includeBase: false }
  ];
  const attempts = [];
  const startedAt = Date.now();
  let retryAfter = 0;
  for (const provider of providers) {
    const items = getNamedProviderKeys(provider.prefix, undefined, provider.includeBase);
    for (const item of items) {
      if (Date.now() - startedAt > 12000) break;
      const attemptStarted = Date.now();
      let url, headers, body;
      if (provider.name === "groq") {
        url = "https://api.groq.com/openai/v1/chat/completions";
        headers = { Authorization: "Bearer " + item.key, "Content-Type": "application/json" };
        body = { model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", messages: [{ role: "user", content: "Reply with exactly: OK" }], max_tokens: 8, temperature: 0 };
      } else if (provider.name === "gemini") {
        const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
        url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
        headers = { "x-goog-api-key": item.key, "Content-Type": "application/json" };
        body = { contents: [{ role: "user", parts: [{ text: "Reply with exactly: OK" }] }], generationConfig: { maxOutputTokens: 8, temperature: 0 } };
      } else {
        url = "https://openrouter.ai/api/v1/chat/completions";
        headers = { Authorization: "Bearer " + item.key, "Content-Type": "application/json", "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "https://joker-ai.app", "X-Title": "Joker AI" };
        body = { model: process.env.OPENROUTER_MODEL || "prime-intellect/intellect-4:free", messages: [{ role: "user", content: "Reply with exactly: OK" }], max_tokens: 8, temperature: 0 };
      }
      let httpStatus = null;
      try {
        const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
        httpStatus = response.status;
        let data = {};
        try { data = await response.json(); } catch {}
        const reply = provider.name === "gemini"
          ? (data?.candidates?.[0]?.content?.parts || []).map(part => part.text || "").join("").trim()
          : String(data?.choices?.[0]?.message?.content || "").trim();
        attempts.push({ provider: provider.name, envName: item.name, httpStatus, elapsedMs: Date.now() - attemptStarted });
        if (response.ok && reply) {
          return { ok: true, result: "generation_confirmed", provider: provider.name, envName: item.name, httpStatus, elapsedMs: Date.now() - startedAt, attempts, scope: "Fixed 8-token proof prompt; no key values or provider error bodies returned." };
        }
        const retry = Number(response.headers?.get?.("retry-after"));
        if (httpStatus === 429 && Number.isFinite(retry) && retry > retryAfter) retryAfter = retry;
      } catch {
        attempts.push({ provider: provider.name, envName: item.name, httpStatus, elapsedMs: Date.now() - attemptStarted });
      }
    }
  }
  return { ok: false, code: "PROVIDERS_UNAVAILABLE", attempts, elapsedMs: Date.now() - startedAt, ...(retryAfter ? { retryAfter } : {}), scope: "Fixed 8-token proof prompt; no key values or provider error bodies returned." };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  let requestBody = req.body;
  if (typeof requestBody === "string") {
    try { requestBody = JSON.parse(requestBody); }
    catch { return res.status(400).json({ ok: false, code: "INVALID_JSON" }); }
  }
  if (!["GET", "POST"].includes(req.method)) return res.status(405).json({ ok: false });

  const token = String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1] || "";
  if (req.method === "GET" && token) {
    const owner = await verifyOwner(token);
    if (!owner.ok) return res.status(owner.status).json({ ok: false, code: owner.code });
    return res.status(200).json({ ok: true, owner: true });
  }

  const auditRequested = req.method === "POST" && requestBody?.keyDedupAudit === true;
  if (req.method === "POST" && !token) {
    return res.status(401).json({ ok: false, code: "AUTH_REQUIRED" });
  }
  if (req.method === "POST") {
    const owner = await verifyOwner(token);
    if (!owner.ok) return res.status(owner.status).json({ ok: false, code: owner.code });

    // Both duplicate inventory and live metadata probes are Preview-only and opt-in.
    if (process.env.VERCEL_ENV !== "preview" || process.env.ENABLE_KEY_DEDUP_AUDIT !== "true") {
      return res.status(404).json({ ok: false, code: "NOT_FOUND" });
    }
    if (auditInFlight) {
      res.setHeader("Retry-After", "5");
      return res.status(409).json({ ok: false, code: "AUDIT_ALREADY_RUNNING", retryAfter: 5 });
    }
    auditInFlight = true;
    try {
      if (requestBody?.providerGenerationProof === true) {
        const proofResult = await runGenerationProof();
        return res.status(proofResult.ok ? 200 : 503).json(proofResult);
      }
      if (auditRequested) {
        const duplicateGroups = Object.values(groups).flatMap(group =>
          getDuplicateProviderKeyGroups(group.prefix, group.base)
        );
        return res.status(200).json({ ok: true, groups: duplicateGroups });
      }
      return res.status(200).json(await scanOwnerStatus());
    } finally {
      auditInFlight = false;
    }
  }

  const pools = Object.fromEntries(
    Object.entries(groups).map(([name, group]) => [name, keysFor(group)])
  );
  const inventories = Object.fromEntries(
    Object.entries(groups).map(([name, group]) => [name, inventoryFor(group)])
  );
  const configured = Object.values(pools).reduce((sum, items) => sum + items.length, 0);
  const variableNames = Object.values(inventories).reduce((sum, items) => sum + items.length, 0);
  const providers = {};
  for (const name of Object.keys(groups)) {
    providers[name] = {
      configured: pools[name].length,
      variableNames: inventories[name].length,
      duplicateValues: inventories[name].length - pools[name].length,
      unchecked: pools[name].length
    };
  }
  return res.status(200).json({
    ok: true,
    server: "responding",
    owner: false,
    total: { configured, variableNames, duplicateValues: variableNames - configured, unchecked: configured },
    providers,
    lastBook: lastBook()
  });
}

handler.scanOwnerStatus = scanOwnerStatus;
handler.runGenerationProof = runGenerationProof;
handler.classify = classify;
module.exports = handler;
