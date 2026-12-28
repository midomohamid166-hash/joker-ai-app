const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const learning = fs.readFileSync(path.join(__dirname, "../joker-learning.js"), "utf8");
const catalog = fs.readFileSync(path.join(__dirname, "../knowledge/books/catalog.js"), "utf8");
const book = fs.readFileSync(path.join(__dirname, "../docs/books/174-e-commerce-store-order-management.md"), "utf8");
const sandbox = fs.readFileSync(path.join(__dirname, "../store-sandbox-payment.js"), "utf8");
const storePage = fs.readFileSync(path.join(__dirname, "../store.html"), "utf8");
const book179 = fs.readFileSync(path.join(__dirname, "../docs/books/179-multiplayer-game-server-architecture.md"), "utf8");
const summary179 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/179-multiplayer-game-server-architecture.summary.md"), "utf8");
const chatPage = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");
const book180 = fs.readFileSync(path.join(__dirname, "../docs/books/180-game-networking-netcode-engineering.md"), "utf8");
const summary180 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/180-game-networking-netcode-engineering.summary.md"), "utf8");
const book181 = fs.readFileSync(path.join(__dirname, "../docs/books/181-computer-networking-internet-protocols.md"), "utf8");
const summary181 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/181-computer-networking-internet-protocols.summary.md"), "utf8");
const book182 = fs.readFileSync(path.join(__dirname, "../docs/books/182-matchmaking-lobbies-multiplayer-sessions.md"), "utf8");
const summary182 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/182-matchmaking-lobbies-multiplayer-sessions.summary.md"), "utf8");
const book183 = fs.readFileSync(path.join(__dirname, "../docs/books/183-backend-engineering-for-online-games.md"), "utf8");
const summary183 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/183-backend-engineering-for-online-games.summary.md"), "utf8");
const book184 = fs.readFileSync(path.join(__dirname, "../docs/books/184-game-server-scaling-cloud-infrastructure.md"), "utf8");
const summary184 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/184-game-server-scaling-cloud-infrastructure.summary.md"), "utf8");
const book185 = fs.readFileSync(path.join(__dirname, "../docs/books/185-multiplayer-game-security-anti-cheat.md"), "utf8");
const summary185 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/185-multiplayer-game-security-anti-cheat.summary.md"), "utf8");
const book186 = fs.readFileSync(path.join(__dirname, "../docs/books/186-network-monitoring-performance-reliability.md"), "utf8");
const summary186 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/186-network-monitoring-performance-reliability.summary.md"), "utf8");
const book187 = fs.readFileSync(path.join(__dirname, "../docs/books/187-distributed-systems-real-time-data-synchronization.md"), "utf8");
const summary187 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/187-distributed-systems-real-time-data-synchronization.summary.md"), "utf8");
const book188 = fs.readFileSync(path.join(__dirname, "../docs/books/188-multiplayer-game-hosting-server-operations.md"), "utf8");
const summary188 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/188-multiplayer-game-hosting-server-operations.summary.md"), "utf8");
const book189 = fs.readFileSync(path.join(__dirname, "../docs/books/189-real-time-voice-chat-social-systems.md"), "utf8");
const summary189 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/189-real-time-voice-chat-social-systems.summary.md"), "utf8");
const book190 = fs.readFileSync(path.join(__dirname, "../docs/books/190-game-network-testing-simulation.md"), "utf8");
const summary190 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/190-game-network-testing-simulation.summary.md"), "utf8");
const book191 = fs.readFileSync(path.join(__dirname, "../docs/books/191-advanced-mobile-app-development.md"), "utf8");
const summary191 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/191-advanced-mobile-app-development.summary.md"), "utf8");
const book192 = fs.readFileSync(path.join(__dirname, "../docs/books/192-large-scale-application-architecture.md"), "utf8");
const summary192 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/192-large-scale-application-architecture.summary.md"), "utf8");
const book193 = fs.readFileSync(path.join(__dirname, "../docs/books/193-enterprise-software-engineering.md"), "utf8");
const summary193 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/193-enterprise-software-engineering.summary.md"), "utf8");
const book194 = fs.readFileSync(path.join(__dirname, "../docs/books/194-advanced-frontend-engineering-ui-systems.md"), "utf8");
const summary194 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/194-advanced-frontend-engineering-ui-systems.summary.md"), "utf8");
const book195 = fs.readFileSync(path.join(__dirname, "../docs/books/195-advanced-backend-development-api-engineering.md"), "utf8");
const summary195 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/195-advanced-backend-development-api-engineering.summary.md"), "utf8");
const book196 = fs.readFileSync(path.join(__dirname, "../docs/books/196-database-architecture-high-performance-data-systems.md"), "utf8");
const summary196 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/196-database-architecture-high-performance-data-systems.summary.md"), "utf8");
const book197 = fs.readFileSync(path.join(__dirname, "../docs/books/197-cross-platform-development-native-integration.md"), "utf8");
const summary197 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/197-cross-platform-development-native-integration.summary.md"), "utf8");
const book198 = fs.readFileSync(path.join(__dirname, "../docs/books/198-software-testing-quality-assurance-automation.md"), "utf8");
const summary198 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/198-software-testing-quality-assurance-automation.summary.md"), "utf8");
const book199 = fs.readFileSync(path.join(__dirname, "../docs/books/199-live-streaming-systems-architecture.md"), "utf8");
const summary199 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/199-live-streaming-systems-architecture.summary.md"), "utf8");
const book200 = fs.readFileSync(path.join(__dirname, "../docs/books/200-real-time-audio-video-communication.md"), "utf8");
const summary200 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/200-real-time-audio-video-communication.summary.md"), "utf8");
const book201 = fs.readFileSync(path.join(__dirname, "../docs/books/201-video-encoding-transcoding-media-processing.md"), "utf8");
const summary201 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/201-video-encoding-transcoding-media-processing.summary.md"), "utf8");
const book202 = fs.readFileSync(path.join(__dirname, "../docs/books/202-webrtc-real-time-communication-engineering.md"), "utf8");
const summary202 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/202-webrtc-real-time-communication-engineering.summary.md"), "utf8");
const book203 = fs.readFileSync(path.join(__dirname, "../docs/books/203-video-delivery-cdn-adaptive-bitrate-streaming.md"), "utf8");
const summary203 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/203-video-delivery-cdn-adaptive-bitrate-streaming.summary.md"), "utf8");
const book204 = fs.readFileSync(path.join(__dirname, "../docs/books/204-live-broadcasting-recording-video-playback.md"), "utf8");
const summary204 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/204-live-broadcasting-recording-video-playback.summary.md"), "utf8");
const book205 = fs.readFileSync(path.join(__dirname, "../docs/books/205-high-availability-fault-tolerant-systems.md"), "utf8");
const summary205 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/205-high-availability-fault-tolerant-systems.summary.md"), "utf8");
const book206 = fs.readFileSync(path.join(__dirname, "../docs/books/206-microservices-distributed-application-architecture.md"), "utf8");
const summary206 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/206-microservices-distributed-application-architecture.summary.md"), "utf8");
const book207 = fs.readFileSync(path.join(__dirname, "../docs/books/207-event-driven-architecture-message-streaming.md"), "utf8");
const summary207 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/207-event-driven-architecture-message-streaming.summary.md"), "utf8");
const book208 = fs.readFileSync(path.join(__dirname, "../docs/books/208-cloud-native-applications-container-orchestration.md"), "utf8");
const summary208 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/208-cloud-native-applications-container-orchestration.summary.md"), "utf8");
const book209 = fs.readFileSync(path.join(__dirname, "../docs/books/209-large-scale-data-processing-caching-systems.md"), "utf8");
const summary209 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/209-large-scale-data-processing-caching-systems.summary.md"), "utf8");
const book210 = fs.readFileSync(path.join(__dirname, "../docs/books/210-production-observability-sre-incident-management.md"), "utf8");
const summary210 = fs.readFileSync(path.join(__dirname, "../docs/books/summaries/210-production-observability-sre-incident-management.summary.md"), "utf8");

test("Joker Learning registers Book 174 and maps commerce prompts", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  assert.equal(api.version, 3);
  assert.equal(api.bookFor("متجر وطلبات ومخزون").id, 174);
  assert.match(api.contextFor("إدارة المتجر والطلبات"), /174 — E-Commerce Store/);
  assert.equal(api.books().length, 202);
  assert.equal(api.bookFor("لوحة الإدارة والصلاحيات وسير العمل").id, 175);
  assert.equal(api.books().find(book => book.id === 175).sections.length, 12);
  assert.equal(api.bookFor("مزامنة دون اتصال").id, 176);
  assert.equal(api.books().find(book => book.id === 176).sections.length, 12);
  assert.equal(api.bookFor("إشعارات فورية وتسليم الأحداث").id, 177);
  assert.equal(api.books().find(book => book.id === 177).sections.length, 12);
  assert.equal(api.bookFor("CI/CD وتجهيز إصدار وتراجع").id, 178);
  assert.equal(api.books().find(book => book.id === 178).sections.length, 12);
  assert.equal(api.books()[0].sections.length, 12);
  const multiplayer = api.bookFor("multiplayer game server authoritative");
  assert.equal(multiplayer.id, 179);
  assert.equal(multiplayer.path, "docs/books/179-multiplayer-game-server-architecture.md");
  assert.equal(multiplayer.summaryPath, "docs/books/summaries/179-multiplayer-game-server-architecture.summary.md");
  assert.equal(api.books().find(item => item.id === 179).sections.length, 12);
  assert.match(api.contextFor("multiplayer game server"), /179 — Multiplayer Game Server Architecture/);
  assert.match(api.contextFor("multiplayer game server"), /179-multiplayer-game-server-architecture.summary.md/);
  const netcode = api.bookFor("game networking netcode prediction interpolation");
  assert.equal(netcode.id, 180);
  assert.equal(netcode.path, "docs/books/180-game-networking-netcode-engineering.md");
  assert.equal(netcode.summaryPath, "docs/books/summaries/180-game-networking-netcode-engineering.summary.md");
  assert.equal(api.books().find(item => item.id === 180).sections.length, 13);
});

test("Book 174 has all named sections and the sandbox example", () => {
  for (const [index,heading] of ["نطاق المتجر ودورة الشراء","كتالوج المنتجات ودورة حياة المنتج","المخزون والحجز الذري","السلة والمزامنة","بيانات العميل والتحقق من المدخلات","إنشاء الطلب ونموذج الحالات","أمن قاعدة البيانات وملكية السجلات","الدفع وبيئة Sandbox","منع التكرار والموثوقية","إدارة البائع والوفاء بالطلب","تجربة الهاتف وإمكانية الوصول","الاختبارات ومعايير القبول"].entries()) assert.ok(book.includes("### "+(index+1)+". "+heading), "Missing section: "+heading);
  assert.match(book, /لا توجد بوابة دفع أو عملية مالية فعلية/);
  assert.match(book, /Declined/);
  assert.match(book, /Cancelled/);
  assert.match(book, /Approved/);
});

test("Sandbox helper is local-only and has no real payment provider or card fields", () => {
  assert.ok(storePage.includes("store-sandbox-payment.js"), "Store page must load the Sandbox helper");
  assert.match(sandbox, /Sandbox/);
  assert.doesNotMatch(sandbox, /stripe|paypal|checkout\.com|cardNumber|cvv|secret_key/i);
  assert.match(sandbox, /declined/);
  assert.match(sandbox, /cancelled/);
  assert.match(sandbox, /approved/);
});

test("Book 179 source retrieval answers an idempotency question from the actual book text", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "multiplayer game server idempotency";
  const retrieved = api.retrieve(question, book179);
  assert.equal(retrieved.book.id, 179);
  assert.equal(retrieved.source, "docs/books/179-multiplayer-game-server-architecture.md");
  assert.ok(retrieved.evidence.some(part => /idempotency/i.test(part)), "Evidence must contain the book's idempotency guidance");
  assert.match(book179, /Dedicated Game Server/);
  assert.match(summary179, /سؤال اختبار مرتبط بالمحتوى/);
  assert.match(chatPage, /JokerLearning\?\.retrieve\(userText,documentText\)/);
  assert.match(chatPage, /مقاطع مسترجعة من المصدر/);
  assert.ok(chatPage.includes('fetch("./"+book.summaryPath'));
  assert.match(chatPage, /ملخص المصدر/);
  assert.match(chatPage, /const mimoRequest=requestPersona==="mimo"\?mimoChat\.startRequest\(\):null/);
  assert.match(chatPage, /if\(mimoRequest\)mimoRequest\.reply/);
  assert.match(chatPage, /body:JSON\.stringify\(\{persona,messages,learning_context,central_context:/);
});

test("Book 180 retrieves evidence for prediction and reconciliation from its own content", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "game networking netcode client-side prediction reconciliation";
  const retrieved = api.retrieve(question, book180);
  assert.equal(retrieved.book.id, 180);
  assert.equal(retrieved.source, "docs/books/180-game-networking-netcode-engineering.md");
  assert.ok(retrieved.evidence.some(part => /reconciliation/i.test(part)));
  assert.match(summary180, /Interpolation يعرض حركة/i);
  assert.match(summary180, /Client-side prediction/i);
});

test("Book 181 retrieves TCP and UDP protocol evidence from its own content", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "computer networking TCP UDP internet protocols";
  const retrieved = api.retrieve(question, book181);
  assert.equal(retrieved.book.id, 181);
  assert.equal(retrieved.source, "docs/books/181-computer-networking-internet-protocols.md");
  assert.ok(retrieved.evidence.some(part => /TCP/i.test(part)));
  assert.match(summary181, /TCP.*UDP/);
});

test("Book 182 retrieves atomic cancellation and matchmaking ticket evidence", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "matchmaking queue ticket cancellation allocation atomic";
  const retrieved = api.retrieve(question, book182);
  assert.equal(retrieved.book.id, 182);
  assert.equal(retrieved.source, "docs/books/182-matchmaking-lobbies-multiplayer-sessions.md");
  assert.ok(retrieved.evidence.some(part => /ticket|تذكرة/i.test(part)));
  assert.match(summary182, /انتقال ticket.*ذري/);
});

test("Book 183 retrieves the unique settlement and duplicate reward rule", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "game backend match settlement duplicate reward matchId";
  const retrieved = api.retrieve(question, book183);
  assert.equal(retrieved.book.id, 183);
  assert.equal(retrieved.source, "docs/books/183-backend-engineering-for-online-games.md");
  assert.ok(retrieved.evidence.some(part => /matchId|مباراة/i.test(part)));
  assert.match(summary183, /قيد فريد على matchId/);
});

test("Book 184 retrieves readiness and drain guidance from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "game server scaling cloud infrastructure readiness liveness";
  const retrieved = api.retrieve(question, book184);
  assert.equal(retrieved.book.id, 184);
  assert.equal(retrieved.source, "docs/books/184-game-server-scaling-cloud-infrastructure.md");
  assert.ok(retrieved.evidence.some(part => /readiness|liveness/i.test(part)));
  assert.match(summary184, /readiness تمنع استقبال مباريات جديدة/);
});

test("Book 185 retrieves server-authority and client-tampering defenses", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "multiplayer game security anti-cheat server authority client integrity";
  const retrieved = api.retrieve(question, book185);
  assert.equal(retrieved.book.id, 185);
  assert.equal(retrieved.source, "docs/books/185-multiplayer-game-security-anti-cheat.md");
  assert.ok(retrieved.evidence.some(part => /client integrity|الخادم المرجع النهائي/i.test(part)));
  assert.match(summary185, /فحوص العميل وحدها قابلة للتجاوز/);
});

test("Book 186 retrieves evidence distinguishing network RTT from server tick time", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "network monitoring RTT packet loss server tick duration";
  const retrieved = api.retrieve(question, book186);
  assert.equal(retrieved.book.id, 186);
  assert.equal(retrieved.source, "docs/books/186-network-monitoring-performance-reliability.md");
  assert.ok(retrieved.evidence.some(part => /server tick|RTT/i.test(part)));
  assert.match(summary186, /ظل server tick duration طبيعيًا/);
});

test("Book 187 retrieves transactional outbox guidance from its own source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "distributed systems outbox event transaction publish failure";
  const retrieved = api.retrieve(question, book187);
  assert.equal(retrieved.book.id, 187);
  assert.equal(retrieved.source, "docs/books/187-distributed-systems-real-time-data-synchronization.md");
  assert.ok(retrieved.evidence.some(part => /outbox|transaction/i.test(part)));
  assert.match(summary187, /outbox داخل نفس transaction/);
});

test("Book 188 retrieves backup restore and recovery evidence", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "multiplayer game hosting server operations backup restore";
  const retrieved = api.retrieve(question, book188);
  assert.equal(retrieved.book.id, 188);
  assert.equal(retrieved.source, "docs/books/188-multiplayer-game-hosting-server-operations.md");
  assert.ok(retrieved.evidence.some(part => /restore|استعادة/i.test(part)));
  assert.match(summary188, /اختبار restore/);
});

test("Book 189 retrieves WebRTC signaling versus media-plane evidence", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "real-time voice chat social systems signaling media plane";
  const retrieved = api.retrieve(question, book189);
  assert.equal(retrieved.book.id, 189);
  assert.equal(retrieved.source, "docs/books/189-real-time-voice-chat-social-systems.md");
  assert.ok(retrieved.evidence.some(part => /signaling|media plane/i.test(part)));
  assert.match(summary189, /Signaling يبادل offer\/answer/i);
});

test("Book 190 retrieves load, stress and soak testing distinctions", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "game network testing load stress soak tests";
  const retrieved = api.retrieve(question, book190);
  assert.equal(retrieved.book.id, 190);
  assert.equal(retrieved.source, "docs/books/190-game-network-testing-simulation.md");
  assert.ok(retrieved.evidence.some(part => /Load test|Stress test|Soak test/i.test(part)));
  assert.match(summary190, /Load يقيس النظام.*Stress يتجاوز السعة.*Soak يشغل حملًا مستمرًا/);
});

test("Book 191 retrieves mobile background-work checkpoint guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "advanced mobile app development background work checkpoint";
  const retrieved = api.retrieve(question, book191);
  assert.equal(retrieved.book.id, 191);
  assert.equal(retrieved.source, "docs/books/191-advanced-mobile-app-development.md");
  assert.ok(retrieved.evidence.some(part => /checkpoint|WorkManager|Background Work/i.test(part)));
  assert.match(summary191, /حفظ checkpoint/);
});

test("Book 192 retrieves modular-monolith decision guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "large-scale application architecture modular monolith bounded contexts";
  const retrieved = api.retrieve(question, book192);
  assert.equal(retrieved.book.id, 192);
  assert.equal(retrieved.source, "docs/books/192-large-scale-application-architecture.md");
  assert.ok(retrieved.evidence.some(part => /modular monolith|microservices/i.test(part)));
  assert.match(summary192, /modular monolith غالبًا نقطة بداية عملية/);
});

test("Book 193 retrieves tenant-isolation rules from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "enterprise software engineering multi-tenancy tenant isolation";
  const retrieved = api.retrieve(question, book193);
  assert.equal(retrieved.book.id, 193);
  assert.equal(retrieved.source, "docs/books/193-enterprise-software-engineering.md");
  assert.ok(retrieved.evidence.some(part => /tenant context|tenantId/i.test(part)));
  assert.match(summary193, /tenant context من جلسة موثقة/);
});

test("Book 194 retrieves frontend state-management distinctions", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "advanced frontend engineering UI state server state";
  const retrieved = api.retrieve(question, book194);
  assert.equal(retrieved.book.id, 194);
  assert.equal(retrieved.source, "docs/books/194-advanced-frontend-engineering-ui-systems.md");
  assert.ok(retrieved.evidence.some(part => /UI state|server state/i.test(part)));
  assert.match(summary194, /UI state.*server state/);
});

test("Book 195 retrieves idempotency-key behavior from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "advanced backend development API engineering idempotency key duplicate request";
  const retrieved = api.retrieve(question, book195);
  assert.equal(retrieved.book.id, 195);
  assert.equal(retrieved.source, "docs/books/195-advanced-backend-development-api-engineering.md");
  assert.ok(retrieved.evidence.some(part => /idempotency/i.test(part)));
  assert.match(summary195, /idempotency key فريد/);
});

test("Book 196 retrieves the unique-constraint race-condition explanation", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "database architecture idempotency key unique constraint concurrent insert";
  const retrieved = api.retrieve(question, book196);
  assert.equal(retrieved.book.id, 196);
  assert.equal(retrieved.source, "docs/books/196-database-architecture-high-performance-data-systems.md");
  assert.ok(retrieved.evidence.some(part => /unique constraint|قيد unique/i.test(part)));
  assert.match(summary196, /طلبين متزامنين/);
});

test("Book 197 retrieves native-bridge contract guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "cross-platform development native bridge contracts";
  const retrieved = api.retrieve(question, book197);
  assert.equal(retrieved.book.id, 197);
  assert.equal(retrieved.source, "docs/books/197-cross-platform-development-native-integration.md");
  assert.ok(retrieved.evidence.some(part => /native bridge|bridge contract/i.test(part)));
  assert.match(summary197, /Native Bridge contracts محددة الأنواع/);
});

test("Book 198 retrieves CI report evidence about skipped and unrun tests", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "software testing quality assurance CI report skipped not run";
  const retrieved = api.retrieve(question, book198);
  assert.equal(retrieved.book.id, 198);
  assert.equal(retrieved.source, "docs/books/198-software-testing-quality-assurance-automation.md");
  assert.ok(retrieved.evidence.some(part => /skipped|not run|لم تعمل/i.test(part)));
  assert.match(summary198, /skipped\/blocked\/not run/);
});

test("Book 199 retrieves the ingest-origin-CDN distinction", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "live streaming systems architecture ingest origin CDN";
  const retrieved = api.retrieve(question, book199);
  assert.equal(retrieved.book.id, 199);
  assert.equal(retrieved.source, "docs/books/199-live-streaming-systems-architecture.md");
  assert.ok(retrieved.evidence.some(part => /ingest|origin|CDN/i.test(part)));
  assert.match(summary199, /ingest يستقبل تدفق المذيع/);
});

test("Book 200 retrieves jitter-buffer latency guidance from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "real-time audio video jitter buffer latency";
  const retrieved = api.retrieve(question, book200);
  assert.equal(retrieved.book.id, 200);
  assert.equal(retrieved.source, "docs/books/200-real-time-audio-video-communication.md");
  assert.ok(retrieved.evidence.some(part => /jitter buffer/i.test(part)));
  assert.match(summary200, /jitter buffer يعوض اختلاف الوصول/);
});

test("Book 201 retrieves keyframe alignment guidance for adaptive bitrate", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "video encoding transcoding GOP keyframes adaptive bitrate";
  const retrieved = api.retrieve(question, book201);
  assert.equal(retrieved.book.id, 201);
  assert.equal(retrieved.source, "docs/books/201-video-encoding-transcoding-media-processing.md");
  assert.ok(retrieved.evidence.some(part => /keyframes/i.test(part)));
  assert.match(summary201, /محاذاة keyframes بين مستويات الجودة/);
});

test("Book 202 retrieves STUN versus TURN source evidence", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "WebRTC STUN TURN relay NAT";
  const retrieved = api.retrieve(question, book202);
  assert.equal(retrieved.book.id, 202);
  assert.equal(retrieved.source, "docs/books/202-webrtc-real-time-communication-engineering.md");
  assert.ok(retrieved.evidence.some(part => /STUN|TURN/i.test(part)));
  assert.match(summary202, /STUN يساعد الجهاز.*TURN يعمل كـrelay/);
});

test("Book 203 retrieves live-manifest versus immutable-segment cache guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "video delivery CDN live manifest segments TTL cache";
  const retrieved = api.retrieve(question, book203);
  assert.equal(retrieved.book.id, 203);
  assert.equal(retrieved.source, "docs/books/203-video-delivery-cdn-adaptive-bitrate-streaming.md");
  assert.ok(retrieved.evidence.some(part => /manifest|segments/i.test(part)));
  assert.match(summary203, /segments غالبًا immutable/);
});

test("Book 204 retrieves the distinction between broadcast and recording states", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "live broadcasting recording processing broadcast lifecycle";
  const retrieved = api.retrieve(question, book204);
  assert.equal(retrieved.book.id, 204);
  assert.equal(retrieved.source, "docs/books/204-live-broadcasting-recording-video-playback.md");
  assert.ok(retrieved.evidence.some(part => /recording|PROCESSING/i.test(part)));
  assert.match(summary204, /فصل حالة البث عن حالة التسجيل/);
});

test("Book 205 retrieves RTO and RPO definitions from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "high availability fault tolerant systems RTO RPO";
  const retrieved = api.retrieve(question, book205);
  assert.equal(retrieved.book.id, 205);
  assert.equal(retrieved.source, "docs/books/205-high-availability-fault-tolerant-systems.md");
  assert.ok(retrieved.evidence.some(part => /RTO|RPO/i.test(part)));
  assert.match(summary205, /RTO هو الزمن المستهدف.*RPO هو مقدار البيانات/);
});

test("Book 206 retrieves the modular-monolith and service-boundary guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "microservices distributed application architecture service boundaries modular monolith";
  const retrieved = api.retrieve(question, book206);
  assert.equal(retrieved.book.id, 206);
  assert.equal(retrieved.source, "docs/books/206-microservices-distributed-application-architecture.md");
  assert.ok(retrieved.evidence.some(part => /modular monolith|service boundaries/i.test(part)));
  assert.match(summary206, /ابدأ modular monolith/);
});

test("Book 207 retrieves outbox and idempotent-consumer source guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "event-driven architecture message streaming outbox idempotent consumer";
  const retrieved = api.retrieve(question, book207);
  assert.equal(retrieved.book.id, 207);
  assert.equal(retrieved.source, "docs/books/207-event-driven-architecture-message-streaming.md");
  assert.ok(retrieved.evidence.some(part => /outbox|idempotent/i.test(part)));
  assert.match(summary207, /outbox يحفظ التغيير والحدث/i);
});

test("Book 208 retrieves readiness and liveness probe guidance", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "cloud-native applications container orchestration readiness liveness probes";
  const retrieved = api.retrieve(question, book208);
  assert.equal(retrieved.book.id, 208);
  assert.equal(retrieved.source, "docs/books/208-cloud-native-applications-container-orchestration.md");
  assert.ok(retrieved.evidence.some(part => /readiness|liveness/i.test(part)));
  assert.match(summary208, /readiness تحدد هل تستقبل الخدمة traffic جديدًا/);
});

test("Book 209 retrieves cache-stampede mitigation from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "large-scale data processing caching systems cache stampede";
  const retrieved = api.retrieve(question, book209);
  assert.equal(retrieved.book.id, 209);
  assert.equal(retrieved.source, "docs/books/209-large-scale-data-processing-caching-systems.md");
  assert.ok(retrieved.evidence.some(part => /cache stampede|request coalescing/i.test(part)));
  assert.match(summary209, /request coalescing/);
});

test("Book 210 retrieves the SLI, SLO and SLA definitions from its source", () => {
  const context = {};
  vm.runInNewContext(catalog, context);
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  const question = "production observability SRE incident management SLI SLO SLA";
  const retrieved = api.retrieve(question, book210);
  assert.equal(retrieved.book.id, 210);
  assert.equal(retrieved.source, "docs/books/210-production-observability-sre-incident-management.md");
  assert.ok(retrieved.evidence.some(part => /SLI|SLO|SLA/i.test(part)));
  assert.match(summary210, /SLI هو القياس الفعلي.*SLO هو الهدف الداخلي.*SLA هو التزام خارجي/);
});
