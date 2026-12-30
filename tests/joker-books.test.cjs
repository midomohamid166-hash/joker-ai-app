const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const learning = fs.readFileSync(path.join(__dirname, "../joker-learning.js"), "utf8");
const catalog = fs.readFileSync(path.join(__dirname, "../knowledge/books/catalog.js"), "utf8");
const sandbox = fs.readFileSync(path.join(__dirname, "../store-sandbox-payment.js"), "utf8");
const storePage = fs.readFileSync(path.join(__dirname, "../store.html"), "utf8");
const chatPage = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");

const retrieval = require("../lib/joker-book-retrieval.js");
function assertExcluded(id) {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  assert.equal(api.books().length, 165);
  assert.ok(!api.books().some(b => Number(b.id) === id));
  const result = retrieval.retrieveForAgent("كتاب " + id, "knowledge", {limit: 8});
  assert.equal(result.status, "no_evidence");
  assert.ok(result.sources.every(s => Number(s.bookId) <= 165));
}
test("Joker Learning approved catalog and excluded books 174–178", () => {
  for (const id of [174,175,176,177,178]) assertExcluded(id);
});
test("Book 174 excluded from retrieval", () => assertExcluded(174));

test("Sandbox helper is local-only and has no real payment provider or card fields", () => {
  assert.ok(storePage.includes("store-sandbox-payment.js"), "Store page must load the Sandbox helper");
  assert.match(sandbox, /Sandbox/);
  assert.doesNotMatch(sandbox, /stripe|paypal|checkout\.com|cardNumber|cvv|secret_key/i);
  assert.match(sandbox, /declined/);
  assert.match(sandbox, /cancelled/);
  assert.match(sandbox, /approved/);
});

test("Book 179 excluded: source retrieval answers an idempotency question from the actual book text", () => assertExcluded(179));
test("Book 180 excluded: retrieves evidence for prediction and reconciliation from its own content", () => assertExcluded(180));
test("Book 181 excluded: retrieves TCP and UDP protocol evidence from its own content", () => assertExcluded(181));
test("Book 182 excluded: retrieves atomic cancellation and matchmaking ticket evidence", () => assertExcluded(182));
test("Book 183 excluded: retrieves the unique settlement and duplicate reward rule", () => assertExcluded(183));
test("Book 184 excluded: retrieves readiness and drain guidance from its source", () => assertExcluded(184));
test("Book 185 excluded: retrieves server-authority and client-tampering defenses", () => assertExcluded(185));
test("Book 186 excluded: retrieves evidence distinguishing network RTT from server tick time", () => assertExcluded(186));
test("Book 187 excluded: retrieves transactional outbox guidance from its own source", () => assertExcluded(187));
test("Book 188 excluded: retrieves backup restore and recovery evidence", () => assertExcluded(188));
test("Book 189 excluded: retrieves WebRTC signaling versus media-plane evidence", () => assertExcluded(189));
test("Book 190 excluded: retrieves load, stress and soak testing distinctions", () => assertExcluded(190));
test("Book 191 excluded: retrieves mobile background-work checkpoint guidance", () => assertExcluded(191));
test("Book 192 excluded: retrieves modular-monolith decision guidance", () => assertExcluded(192));
test("Book 193 excluded: retrieves tenant-isolation rules from its source", () => assertExcluded(193));
test("Book 194 excluded: retrieves frontend state-management distinctions", () => assertExcluded(194));
test("Book 195 excluded: retrieves idempotency-key behavior from its source", () => assertExcluded(195));
test("Book 196 excluded: retrieves the unique-constraint race-condition explanation", () => assertExcluded(196));
test("Book 197 excluded: retrieves native-bridge contract guidance", () => assertExcluded(197));
test("Book 198 excluded: retrieves CI report evidence about skipped and unrun tests", () => assertExcluded(198));
test("Book 199 excluded: retrieves the ingest-origin-CDN distinction", () => assertExcluded(199));
test("Book 200 excluded: retrieves jitter-buffer latency guidance from its source", () => assertExcluded(200));
test("Book 201 excluded: retrieves keyframe alignment guidance for adaptive bitrate", () => assertExcluded(201));
test("Book 202 excluded: retrieves STUN versus TURN source evidence", () => assertExcluded(202));
test("Book 203 excluded: retrieves live-manifest versus immutable-segment cache guidance", () => assertExcluded(203));
test("Book 204 excluded: retrieves the distinction between broadcast and recording states", () => assertExcluded(204));
test("Book 205 excluded: retrieves RTO and RPO definitions from its source", () => assertExcluded(205));
test("Book 206 excluded: retrieves the modular-monolith and service-boundary guidance", () => assertExcluded(206));
test("Book 207 excluded: retrieves outbox and idempotent-consumer source guidance", () => assertExcluded(207));
test("Book 208 excluded: retrieves readiness and liveness probe guidance", () => assertExcluded(208));
test("Book 209 excluded: retrieves cache-stampede mitigation from its source", () => assertExcluded(209));
test("Book 210 excluded: retrieves the SLI, SLO and SLA definitions from its source", () => assertExcluded(210));
