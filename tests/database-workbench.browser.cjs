"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const commit = process.env.GITHUB_SHA || "";
const branch = process.env.GITHUB_REF_NAME || "";
const tapPath = path.join(root, "test-results", "postgres-integration.tap");
const artifactDir = path.join(root, "test-results", "database-workbench");
const reportPath = path.join(artifactDir, "workbench-report.json");
const screenshotPath = path.join(artifactDir, "database-workbench.png");
const senseNames = [
  "قراءة المخطط", "فهم العلاقات", "الاستعلامات", "الفهارس", "سلامة البيانات",
  "الصلاحيات", "التزامن", "النسخ والاسترجاع", "الأداء", "جودة البيانات"
];

function parseTap(source) {
  const count = key => Number(source.match(new RegExp("^# " + key + " (\\d+)$", "m"))?.[1] ?? -1);
  const results = [...source.matchAll(/^ok (\d+) - (.+)$/gm)].map(match => ({
    number: Number(match[1]), name: match[2]
  }));
  return { tests: count("tests"), passed: count("pass"), failed: count("fail"), results };
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(data));
}

function contentType(file) {
  return ({
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".json": "application/json",
    ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp"
  })[path.extname(file).toLowerCase()] || "application/octet-stream";
}

async function main() {
  assert.match(commit, /^[a-f0-9]{40}$/, "GITHUB_SHA must identify the exact tested commit");
  const head = require("node:child_process").execFileSync("git", ["rev-parse", "HEAD"], { cwd: root }).toString().trim();
  assert.equal(head, commit, "browser evidence must use the exact PostgreSQL-tested SHA");
  const tap = fs.readFileSync(tapPath, "utf8");
  const parsed = parseTap(tap);
  assert.equal(parsed.tests, 10, "PostgreSQL report must contain exactly ten tests");
  assert.equal(parsed.passed, 10, "all ten PostgreSQL tests must pass");
  assert.equal(parsed.failed, 0, "no PostgreSQL test may fail");
  assert.equal(parsed.results.length, 10, "all ten individual TAP results must be present");
  assert.ok(parsed.results.every((result, index) => result.number === index + 1), "TAP results must be complete and ordered");
  const specialistExecution = {
    agentId: "databases",
    status: "executed",
    summary: "تنفيذ فعلي لعشر عمليات PostgreSQL 16 ناجحة؛ النتيجة مرتبطة بنفس Commit SHA. العدد الرسمي الحالي 73/250 ولا يتغير بهذا الاختبار.",
    findings: [
      "PostgreSQL 16 integration: 10/10 PASS, 0 FAIL.",
      "Commit SHA: " + commit,
      "مصدر كل نتيجة: TAP reporter من الاختبارات التي نفذت على قاعدة PostgreSQL حقيقية."
    ],
    senses: parsed.results.map((result, index) => ({
      name: senseNames[index],
      actual: "PASS — " + result.name,
      source: "postgresql16.integration.test #" + result.number,
      executed: true
    })),
    evidence: { commit, branch, database: "PostgreSQL 16", report: "test-results/postgres-integration.tap", tests: parsed.tests, passed: parsed.passed, failed: parsed.failed },
    artifacts: { executionMode: "live-postgresql-integration", serverVersion: "PostgreSQL 16" }
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/api/dev-task" && req.method === "POST") {
      let body = "";
      req.on("data", chunk => { body += chunk; });
      req.on("end", () => {
        let input;
        try { input = JSON.parse(body); } catch { return send(res, 400, { ok: false, error: "Invalid JSON" }); }
        if (typeof input.task !== "string" || !/قاعدة بيانات|PostgreSQL/i.test(input.task)) {
          return send(res, 400, { ok: false, error: "Database verification task required" });
        }
        return send(res, 200, {
          ok: true, status: "pending_human_review",
          summary: "تم عرض تقرير التحقق الفعلي داخل ورشة تطوير جوكر.",
          plan: ["مراجعة نتائج PostgreSQL العشرة ومطابقتها مع Commit SHA."],
          risks: ["هذا إثبات اختبارات تكامل محلية؛ لا يغير قاعدة الإنتاج ولا ينشر أي شيء."],
          tests: ["10 PostgreSQL integration tests: PASS."],
          changes: [], specialistExecution, applied: false, deployed: false
        });
      });
      return;
    }
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const file = path.resolve(root, "." + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) return send(res, 403, { error: "forbidden" });
    fs.readFile(file, (error, bytes) => {
      if (error) return send(res, 404, { error: "not found" });
      res.statusCode = 200;
      res.setHeader("content-type", contentType(file));
      res.end(bytes);
    });
  });

  fs.mkdirSync(artifactDir, { recursive: true });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 430, height: 1600 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(15000);
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(String(error)));
  try {
    await page.goto(base + "/chat.html", { waitUntil: "load" });
    await page.waitForFunction(() => !!window.JokerDevWorkbench);
    const registryAudit = await page.evaluate(() => {
      const data = window.JokerSensoryRegistry?.getData?.();
      if (!data) throw new Error("Canonical sensory registry is not loaded in chat.html");
      return {
        verifiedAgents: data.approvalAudit.verifiedAgents,
        verifiedSenses: data.approvalAudit.verifiedSenses,
        totalAgents: data.agents.length,
        totalSenses: data.agents.reduce((n, agent) => n + agent.senses.length, 0)
      };
    });
    assert.deepEqual(registryAudit, { verifiedAgents: 7, verifiedSenses: 73, totalAgents: 25, totalSenses: 250 });
    specialistExecution.evidence.registryAudit = registryAudit;
    await page.evaluate(() => {
      window.JokerSupabase = {
        execute: async action => {
          if (action === "status") return { signedIn: true, userId: "database-workbench-proof" };
          if (action === "getAuthContext") return {
            url: "https://proof-project.supabase.co",
            anonKey: "public-anon-test-key",
            accessToken: "test-access-token-long-enough-for-the-workbench"
          };
          throw new Error("Unexpected auth action: " + action);
        }
      };
      window.JokerDevWorkbench.open();
    });
    await page.locator("#jokerDevTask").fill("نفّذ مراجعة قواعد بيانات PostgreSQL واعرض نتائج الحواس العشر المثبتة في تقرير التكامل.");
    await page.getByRole("button", { name: "+ إضافة ملف" }).click();
    const fileCard = page.locator("#jokerDevFiles .dev-card").first();
    await fileCard.locator("input").fill("db/schema.sql");
    await fileCard.locator("textarea").fill("CREATE TABLE users (id BIGINT PRIMARY KEY, email TEXT NOT NULL UNIQUE);");
    await page.getByRole("button", { name: "اطلب اقتراح جوكر" }).click();
    await page.waitForFunction(() => document.querySelector("#jokerDevStatus")?.textContent.includes("وصل اقتراح جوكر"));
    const panelText = await page.locator("#jokerDevPanel").innerText();
    const outputText = await page.locator("#jokerDevOutput").innerText();
    assert.match(panelText, /ورشة تطوير جوكر/);
    assert.match(outputText, /تنفيذ الوكيل المتخصص: databases/);
    assert.match(outputText, /PostgreSQL 16 integration: 10\/10 PASS, 0 FAIL/);
    assert.match(panelText, /تم تنفيذ اختبارات تكامل PostgreSQL 16: 10\/10 ناجحة، 0 فشل/);
    assert.doesNotMatch(panelText, /لم يتم تشغيل اختبارات/);
    assert.match(outputText, new RegExp(commit));
    for (let i = 0; i < senseNames.length; i++) {
      assert.ok(outputText.includes(senseNames[i]), "workbench omitted sense: " + senseNames[i]);
      assert.ok(outputText.includes(parsed.results[i].name), "workbench omitted executed result: " + parsed.results[i].name);
    }
    assert.doesNotMatch(outputText, /static-inspection-only|executed: false/);
    assert.equal(pageErrors.length, 0, "workbench browser page must have no runtime errors");
    await page.locator("#jokerDevPanel").evaluate(panel => {
      panel.style.maxHeight = "none";
      panel.style.height = "auto";
      panel.style.overflow = "visible";
      panel.querySelectorAll("pre").forEach(node => {
        node.style.maxHeight = "none";
        node.style.overflow = "visible";
      });
      const overlay = panel.parentElement;
      overlay.style.position = "absolute";
      overlay.style.inset = "0";
      overlay.style.height = "auto";
      overlay.style.minHeight = "100%";
      overlay.style.alignItems = "flex-start";
      overlay.style.overflow = "visible";
      document.documentElement.style.height = "auto";
      document.body.style.height = "auto";
    });
    await page.locator("#jokerDevPanel").screenshot({ path: screenshotPath });
    const report = {
      schemaVersion: 1, commit, branch,
      mode: "actual chat.html and Joker development workbench; local API adapter displays the same-run PostgreSQL TAP report",
      database: { engine: "PostgreSQL 16", tests: parsed.tests, passed: parsed.passed, failed: parsed.failed, results: parsed.results },
      workbench: { opened: true, submitted: true, specialist: "databases", allTenSensesVisible: true, exactCommitVisible: true, screenshotIncludesAllTenResults: true, applied: false, deployed: false },
      pageErrors, screenshot: "database-workbench.png", status: "PASS"
    };
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  process.stderr.write(String(error && error.stack || error) + "\n");
  process.exitCode = 1;
});
