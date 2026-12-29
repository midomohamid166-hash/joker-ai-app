"use strict";
const { verifyOwner } = require("../lib/owner-auth.js");
const { randomUUID } = require("node:crypto");

const SECTIONS = new Set([
  "issues", "providerInventory", "providerObservations",
  "agentAssignments", "memoryEvents", "testRuns", "cleanupCandidates"
]);
const FIELDS = Object.freeze({
  issues: ["id","status","responsible","probableCause","evidence","beforeMetrics","change","testResult","nextStep","closureEvidence","updatedAt"],
  providerInventory: ["provider","envName","location","project","target","branch","usageStatus","duplicateNameStatus","duplicateValueStatus","classification","updatedAt"],
  providerObservations: ["provider","envName","status","lastSuccessAt","lastErrorCode","lastErrorAt","latencyMs","checkedAt","requestId"],
  agentAssignments: ["agent","assignedBy","taskId","status","assignedAt","completedAt","requestId"],
  memoryEvents: ["stage","status","requestId","source","at","detail"],
  testRuns: ["scenario","status","latencyMs","commitSha","deploymentUrl","requestId","evidenceUrl","screenshotUrl","checkedAt"],
  cleanupCandidates: ["type","name","location","classification","evidence","impact","rollback","approvalStatus","updatedAt"]
});
const SECRET_VALUE = /(?:gsk_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{20,}|sk-or-v1-[A-Za-z0-9]{12,}|Bearer\s+[A-Za-z0-9._~-]{16,})/i;
const SECRET_FIELD = /(?:secret|token|password|credential|api[_-]?key|keyvalue|rawvalue)/i;

function safeJson(value, depth = 0) {
  if (depth > 5) throw new TypeError("Record nesting is too deep");
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") {
    if (value.length > 12000 || SECRET_VALUE.test(value)) throw new TypeError("Record contains a prohibited secret or oversized text");
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 50) throw new TypeError("Record array is too large");
    return value.map(item => safeJson(item, depth + 1));
  }
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const [key, child] of Object.entries(value)) {
      if (SECRET_FIELD.test(key)) throw new TypeError("Secret-bearing fields are prohibited");
      out[key] = safeJson(child, depth + 1);
    }
    return out;
  }
  throw new TypeError("Unsupported record value");
}

function validateRecord(section, record) {
  if (!SECTIONS.has(section)) throw new TypeError("Unsupported control-plane section");
  if (!record || typeof record !== "object" || Array.isArray(record) || Object.getPrototypeOf(record) !== Object.prototype) {
    throw new TypeError("Record must be a plain object");
  }
  const allowed = new Set(FIELDS[section]);
  for (const key of Object.keys(record)) if (!allowed.has(key)) throw new TypeError("Unsupported record field: " + key);
  const clean = safeJson(record);
  if (section === "issues" && !["open","in_progress","blocked","verified","closed"].includes(clean.status)) throw new TypeError("Invalid issue status");
  if (section === "providerInventory") {
    if (!["Groq","Gemini","OpenRouter"].includes(clean.provider)) throw new TypeError("Invalid provider");
    if (!/^((GROQ|GEMINI|OPENROUTER)_API_KEY)(?:_[1-9][0-9]*)?$/.test(clean.envName || "")) throw new TypeError("Invalid provider variable name");
    if (!["active","parked","unknown"].includes(clean.usageStatus)) throw new TypeError("Invalid usage status");
    if (!["unique","duplicate","unknown"].includes(clean.duplicateNameStatus)) throw new TypeError("Invalid duplicate-name status");
    if (!["confirmed","unconfirmed","not_compared"].includes(clean.duplicateValueStatus)) throw new TypeError("Invalid duplicate-value status");
  }
  if (section === "providerObservations") {
    if (!["Groq","Gemini","OpenRouter"].includes(clean.provider)) throw new TypeError("Invalid provider");
    if (!["unknown","healthy","invalid_key","forbidden","quota_exhausted","cooldown","temporary_failure"].includes(clean.status)) throw new TypeError("Invalid provider status");
    if (clean.latencyMs !== undefined && (!Number.isFinite(clean.latencyMs) || clean.latencyMs < 0 || clean.latencyMs > 120000)) throw new TypeError("Invalid latency");
  }
  if (section === "agentAssignments") {
    if (clean.assignedBy !== "joker") throw new TypeError("Only Joker can assign an agent");
    if (!["queued","running","succeeded","failed","blocked"].includes(clean.status)) throw new TypeError("Invalid assignment status");
  }
  if (section === "memoryEvents") {
    if (!["save","retrieve","attach_next_turn","merge_local_cloud","reopen_restore"].includes(clean.stage)) throw new TypeError("Invalid memory stage");
    if (!["passed","failed","unknown"].includes(clean.status)) throw new TypeError("Invalid memory status");
  }
  if (section === "cleanupCandidates") {
    if (!["in_use","parked_reference","duplicate","confirmed_unused","unknown"].includes(clean.classification)) throw new TypeError("Invalid cleanup classification");
    if (clean.approvalStatus !== undefined && !["pending","approved","rejected"].includes(clean.approvalStatus)) throw new TypeError("Invalid cleanup approval status");
  }
  return clean;
}

function getRequestId(req) {
  const incoming = req.headers?.["x-joker-request-id"] || req.headers?.["X-Joker-Request-Id"];
  return typeof incoming === "string" && /^[A-Za-z0-9._:-]{8,80}$/.test(incoming) ? incoming : randomUUID();
}
function bearer(req) {
  const value = req.headers?.authorization || req.headers?.Authorization || "";
  return String(value).match(/^Bearer\s+(.+)$/i)?.[1] || "";
}
function supabaseConfig() {
  const url = String(process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
  const anonKey = String(process.env.SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) return null;
  return { url, anonKey };
}
async function rpc(config, token, name, payload) {
  const response = await fetch(config.url + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey: config.anonKey, Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  });
  const text = await response.text().catch(() => "");
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!response.ok) {
    const code = String(data?.code || "");
    const message = String(data?.message || "");
    const conflict = code === "P0001" && /REVISION_CONFLICT/.test(message);
    const error = new Error(conflict ? "REVISION_CONFLICT" : "CONTROL_PLANE_STORAGE_UNAVAILABLE");
    error.status = conflict ? 409 : 503;
    throw error;
  }
  return data;
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const requestId = getRequestId(req);
  res.setHeader("X-Joker-Request-Id", requestId);
  if (!["GET","POST"].includes(req.method)) return res.status(405).json({ ok:false, code:"METHOD_NOT_ALLOWED", requestId });
  const token = bearer(req);
  if (!token) return res.status(401).json({ ok:false, code:"AUTH_REQUIRED", requestId });
  const owner = await verifyOwner(token);
  if (!owner.ok) return res.status(owner.status).json({ ok:false, code:owner.code, requestId });
  const config = supabaseConfig();
  if (!config) return res.status(503).json({ ok:false, code:"CONTROL_PLANE_CONFIG_MISSING", requestId });

  try {
    if (req.method === "GET") {
      const row = await rpc(config, token, "joker_control_plane_init", {});
      const item = Array.isArray(row) ? row[0] : row;
      if (!item) throw new Error("CONTROL_PLANE_STORAGE_UNAVAILABLE");
      return res.status(200).json({ ok:true, owner:true, revision:item.revision, state:item.state, updatedAt:item.updated_at, requestId });
    }
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { return res.status(400).json({ ok:false, code:"INVALID_JSON", requestId }); } }
    const section = body?.section;
    const expectedRevision = Number(body?.expectedRevision);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) return res.status(400).json({ ok:false, code:"INVALID_REVISION", requestId });
    let record;
    try { record = validateRecord(section, body?.record); }
    catch (error) { return res.status(400).json({ ok:false, code:"INVALID_CONTROL_PLANE_RECORD", reason:error.message, requestId }); }
    const row = await rpc(config, token, "joker_control_plane_append", {
      p_expected_revision: expectedRevision, p_section: section, p_item: record
    });
    const item = Array.isArray(row) ? row[0] : row;
    return res.status(200).json({ ok:true, owner:true, revision:item?.revision, state:item?.state, updatedAt:item?.updated_at, requestId });
  } catch (error) {
    const status = error.status || 503;
    return res.status(status).json({ ok:false, code:status === 409 ? "REVISION_CONFLICT" : "CONTROL_PLANE_STORAGE_UNAVAILABLE", requestId });
  }
}
handler.validateRecord = validateRecord;
handler.safeJson = safeJson;
module.exports = handler;
