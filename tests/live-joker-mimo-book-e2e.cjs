const fs = require("node:fs");
const path = require("node:path");
require("../knowledge/books/catalog.js");
require("../joker-learning.js");
const learning = globalThis.JokerLearning;
const baseUrl = String(process.env.BASE_URL || "").replace(/\/+$/, "");
const expectedSha = process.env.EXPECTED_COMMIT_SHA || "";
const outputPath = path.join(process.cwd(), "test-results", "joker-mimo-live-evidence.json");

function writeEvidence(value) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(value, null, 2) + "\n");
}
function skip(reason, extra = {}) {
  const value = { status: "skipped", reason, expectedCommit: expectedSha, at: new Date().toISOString(), ...extra };
  writeEvidence(value);
  console.log("JOKER_MIMO_LIVE_E2E_SKIPPED " + JSON.stringify(value));
  process.exit(0);
}
async function main() {
  if (!baseUrl) throw new Error("BASE_URL is required");
  const healthResponse = await fetch(baseUrl + "/api/health", { signal: AbortSignal.timeout(15000), cache: "no-store" });
  const health = await healthResponse.json().catch(() => ({}));
  if (!healthResponse.ok || !health.ok) throw new Error("Same-origin backend health failed: HTTP " + healthResponse.status);
  if (expectedSha && health.commitSha !== expectedSha) skip("Preview commit does not match the tested branch commit", { deployedCommit: health.commitSha || null, health });
  const bookCases = [
    {
      id: 165,
      question: "الكتاب 165 Advanced Cybersecurity Guide: اشرح Defense in Depth وكيف يقلل أثر اختراق مكون واحد، واربطه بمبدأ Least Privilege.",
      required: [/(?:Defense in Depth|الدفاع متعدد الطبقات)/i, /(?:Least Privilege|أقل\\s*(?:صلاحية|امتيازات))/i]
    },
    {
      id: 200,
      question: "الكتاب 200 Real-Time Audio & Video Communication: اشرح Jitter Buffer ودوره في التعامل مع تقلبات الشبكة، واربطه بميزانية التأخير ومزامنة الصوت والفيديو.",
      required: [/(?:Jitter Buffer|مخزن التذبذب)/i, /(?:latency|التأخير)/i, /(?:synchronization|المزامنة)/i]
    }
  ];
  const results = [];
  const bookEvidence = [];
  for (const selected of bookCases) {
    const book = learning.bookFor(selected.question);
    if (!book || book.id !== selected.id) throw new Error("JokerLearning did not route the live test to book " + selected.id);
    const sourcePath = path.join(__dirname, "..", book.path);
    const summaryPath = path.join(__dirname, "..", book.summaryPath);
    const sourceText = fs.readFileSync(sourcePath, "utf8").slice(0, 18000);
    const summaryText = fs.readFileSync(summaryPath, "utf8").slice(0, 6000);
    const retrieved = learning.retrieve(selected.question, sourceText);
    if (!retrieved || retrieved.book.id !== selected.id || !retrieved.evidence?.length) throw new Error("Book " + selected.id + " evidence retrieval failed before the live model call");
    const learningContext = [
      learning.contextFor(selected.question),
      "مصدر المعرفة: " + book.id + " — " + book.path,
      "ملخص المصدر: " + book.summaryPath,
      summaryText,
      sourceText,
      "مقاطع مسترجعة من المصدر:\\n" + retrieved.evidence.join("\\n\\n")
    ].join("\\n\\n").slice(0, 12000);
    bookEvidence.push({ id: book.id, title: book.title, source: book.path, summary: book.summaryPath });
    const cases = [
      { persona: "helpful", name: "Joker", question: "بصفتك جوكر، " + selected.question + " أجب بالعربية واذكر رقم الكتاب وعنوانه في سطر المصدر." },
      { persona: "mimo", name: "Mimo", question: "بصفتك ميمو، " + selected.question + " اشرحها ببساطة وبنبرة ودودة، واذكر رقم الكتاب وعنوانه في سطر المصدر." }
    ];
    for (const item of cases) {
      const response = await fetch(baseUrl + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: item.persona, messages: [{ role: "user", content: item.question }], learning_context: learningContext }),
        signal: AbortSignal.timeout(60000),
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 429 || response.status === 503 || !["Groq", "Gemini"].includes(data.provider) || (data.fallback && data.provider !== "Gemini")) {
        const evidence = {
          status: "skipped",
          reason: "A real cloud model response was unavailable; Joker Local is not counted as live success.",
          expectedCommit: expectedSha,
          deployedCommit: health.commitSha || null,
          health,
          completedLiveReplies: results,
          failedPersona: item.name,
          failedBook: selected.id,
          httpStatus: response.status,
          provider: data.provider || null,
          fallback: Boolean(data.fallback),
          error: data.error || data.diagnostics?.notice || null,
          attempts: data.details || data.diagnostics?.attempts || [],
          at: new Date().toISOString()
        };
        writeEvidence(evidence);
        console.log("JOKER_MIMO_LIVE_E2E_SKIPPED " + JSON.stringify(evidence));
        process.exit(0);
      }
      if (!response.ok || typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error(item.name + " book " + selected.id + " live chat failed: HTTP " + response.status + " " + JSON.stringify(data).slice(0, 1200));
      }
      if (data.learning_reference?.id !== selected.id || data.learning_reference?.path !== book.path) {
        throw new Error(item.name + " response did not carry the verified book " + selected.id + " reference metadata");
      }
      if (!new RegExp("(?:الكتاب\\\\s*" + selected.id + "|book\\\\s*" + selected.id + "|" + book.title.replace(/[.*+?^\\\\$\{\}()|[\]\\\\]/g, "\\\\$&") + ")", "i").test(data.reply)) {
        throw new Error(item.name + " reply did not cite book " + selected.id + " by number or title: " + data.reply.slice(0, 1200));
      }
      for (const pattern of selected.required) {
        if (!pattern.test(data.reply)) throw new Error(item.name + " reply did not demonstrate use of book " + selected.id + " concepts: " + data.reply.slice(0, 1200));
      }
      results.push({
        bookId: selected.id,
        persona: item.name,
        personaId: item.persona,
        question: item.question,
        provider: data.provider,
        model: data.model || null,
        reply: data.reply,
        learningReference: data.learning_reference
      });
    }
  }
  for (const book of bookCases) {
    const pair = results.filter(item => item.bookId === book.id);
    if (pair.length !== 2 || pair[0].reply.trim() === pair[1].reply.trim()) {
      throw new Error("Joker and Mimo did not produce distinct live replies for book " + book.id);
    }
  }
  const evidence = {
    status: "passed",
    testedCommit: expectedSha || null,
    deployedCommit: health.commitSha || null,
    backend: baseUrl + "/api/chat",
    books: bookEvidence,
    results,
    at: new Date().toISOString()
  };
  writeEvidence(evidence);
  console.log("JOKER_MIMO_LIVE_E2E_PASSED " + JSON.stringify(evidence));
}
main().catch(error => {
  const failure = { status: "failed", error: error.message, expectedCommit: expectedSha, at: new Date().toISOString() };
  writeEvidence(failure);
  console.error("JOKER_MIMO_LIVE_E2E_FAILED " + JSON.stringify(failure));
  process.exit(1);
});
