"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitForApiCount(apiResults, count, timeoutMs = 180000) {
  const started = Date.now();
  while (apiResults.length < count && Date.now() - started < timeoutMs) await delay(50);
  assert.ok(apiResults.length >= count, "expected " + count + " /api/chat responses; got " + apiResults.length);
}

(async () => {
  const root = path.resolve("test-results/joker-local-app-chat");
  fs.mkdirSync(root, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(90000);
  const pageErrors = [];
  const apiResults = [];
  const apiRequests = [];
  page.on("pageerror", error => pageErrors.push(String(error?.message || error)));
  page.on("request", request => {
    if (request.url().endsWith("/api/chat")) {
      try { apiRequests.push(JSON.parse(request.postData() || "{}")); }
      catch (_) { apiRequests.push({ parseError: true, raw: request.postData() || "" }); }
    }
  });
  page.on("response", async response => {
    if (!response.url().endsWith("/api/chat")) return;
    try {
      const requestBody = JSON.parse(response.request().postData() || "{}");
      apiResults.push({ status: response.status(), requestBody, body: await response.json() });
    } catch (error) {
      apiResults.push({ status: response.status(), body: { error: String(error?.message || error) } });
    }
  });

  const report = {
    schema: "joker-local-app-inference/v1",
    commit: process.env.GITHUB_SHA || "unknown",
    branch: process.env.GITHUB_REF_NAME || "feature/joker-full-upgrade",
    senses: {},
    capabilities: {}
  };

  try {
    await page.goto("http://127.0.0.1:8765/chat.html", { waitUntil: "domcontentloaded" });
    await page.context().grantPermissions(["microphone"], { origin: "http://127.0.0.1:8765" });
    await page.waitForFunction(() => !!document.getElementById("composer") && !!document.getElementById("prompt"));
    const health = await page.evaluate(async () => {
      const response = await fetch("/api/health", { cache: "no-store" });
      const data = await response.json();
      return { status: response.status, ok: data.ok === true, commitSha: data.commitSha, branch: data.branch, environment: data.deployment?.environment };
    });
    assert.equal(health.status, 200);
    assert.equal(health.commitSha, report.commit);
    assert.equal(health.branch, "feature/joker-full-upgrade");
    report.health = health;

    await page.locator("#voiceBtn").click();
    await page.waitForFunction(() => window.JokerSensoryRuntime?.recent?.().some(item =>
      item.channel === "audio" && item.meta?.source === "joker.microphone.capture.start"
    ), { timeout: 15000 });
    const microphoneEvidence = await page.evaluate(() => window.JokerSensoryRuntime.recent()
      .filter(item => item.channel === "audio" && item.meta?.source?.startsWith("joker.microphone.capture."))
      .map(item => ({ source: item.meta.source, actual: item.meta.actual, status: item.meta.status })));
    assert.ok(microphoneEvidence.some(item => item.source === "joker.microphone.capture.start" && item.actual === "live" && item.status === "observed"),
      "the actual Joker voice button must obtain a live browser microphone audio track");
    report.capabilities.microphoneCapture = { status: "PASS", source: "actual-voice-button-getUserMedia-stream", events: microphoneEvidence };

    // SpeechRecognition is evaluated separately from microphone capture. A live
    // MediaStream is not proof that Arabic speech was recognized.
    const recognitionCapability = await page.evaluate(() => ({
      supported: typeof (window.SpeechRecognition || window.webkitSpeechRecognition) === "function"
    }));
    let recognitionStarted = false;
    if (recognitionCapability.supported) {
      try {
        await page.waitForFunction(() => window.JokerSensoryRuntime?.recent?.().some(item =>
          item.channel === "audio" && (
            item.meta?.source === "joker.speech.recognition.start" ||
            item.meta?.source === "joker.speech.recognition.error"
          )
        ), { timeout: 8000 });
      } catch (_) {}
      recognitionStarted = await page.evaluate(() => window.JokerSensoryRuntime?.recent?.().some(item =>
        item.channel === "audio" && item.meta?.source === "joker.speech.recognition.start" &&
        item.meta?.status === "observed"
      ) === true);
    }
    const recognitionEvidence = await page.evaluate(() => window.JokerSensoryRuntime?.recent?.()
      .filter(item => item.channel === "audio" && (
        item.meta?.source === "joker.speech.recognition.start" ||
        item.meta?.source === "joker.speech.recognition.error"
      ))
      .map(item => ({ source: item.meta.source, actual: item.meta.actual, status: item.meta.status })) || []);
    report.senses.earRecognition = {
      status: "PARTIAL",
      source: "actual-voice-button-speech-recognition-capability",
      supported: recognitionCapability.supported,
      recognitionStarted,
      transcriptReceived: false,
      reason: !recognitionCapability.supported
        ? "browser_speech_recognition_unsupported"
        : recognitionStarted
          ? "recognition_started_but_no_real_spoken_transcript_was_supplied"
          : "recognition_did_not_start_or_browser_service_unavailable",
      events: recognitionEvidence,
      note: "No synthetic transcript is injected; this cannot pass the Arabic speech-recognition acceptance test."
    };

    const placeEvidence = await page.evaluate(() => {
      const composer = document.getElementById("composer");
      const event = window.JokerSensoryRuntime?.recent?.().find(item =>
        item.channel === "spatial" &&
        item.meta?.source === "chat.route" &&
        item.meta?.expected === "chat composer mounted"
      );
      return {
        route: window.location.pathname,
        composerMounted: !!composer && composer.isConnected,
        runtimeObserved: !!event && event.meta?.actual === "true"
      };
    });
    assert.match(placeEvidence.route, /\/chat\.html$/);
    assert.equal(placeEvidence.composerMounted, true, "actual chat route must mount the real composer");
    assert.equal(placeEvidence.runtimeObserved, true, "Joker spatial runtime must observe the real route");
    const routePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await routePage.goto("http://127.0.0.1:8765/home.html", { waitUntil: "domcontentloaded" });
    await routePage.waitForFunction(() => !!window.JokerSensoryRuntime);
    const homeRoute = await routePage.evaluate(() => ({
      path: location.pathname,
      observed: window.JokerSensoryRuntime.recent().some(item =>
        item.channel === "spatial" && item.meta?.source === "joker.route.pathname" &&
        item.meta?.route === location.pathname && item.meta?.actual === location.pathname
      )
    }));
    assert.equal(homeRoute.path, "/home.html");
    assert.equal(homeRoute.observed, true, "Joker must observe the actual home route");
    await routePage.goto("http://127.0.0.1:8765/chat.html", { waitUntil: "domcontentloaded" });
    await routePage.waitForSelector("#composer");
    const chatRoute = await routePage.evaluate(() => ({
      path: location.pathname,
      observed: window.JokerSensoryRuntime.recent().some(item =>
        item.channel === "spatial" && item.meta?.source === "joker.route.pathname" &&
        item.meta?.route === location.pathname && item.meta?.actual === location.pathname
      )
    }));
    assert.equal(chatRoute.path, "/chat.html");
    assert.equal(chatRoute.observed, true, "Joker must observe the actual chat route");
    await routePage.close();
    report.senses.place = {
      status: "PASS",
      source: "actual-home-and-chat-routes-observed-by-joker-runtime",
      homeRoute,
      chatRoute
    };

    // Exercise Joker's real chat controls and local memory path before model requests.
    const composerGeometry = await page.evaluate(() => {
      const composer = document.getElementById("composer");
      const rect = composer?.getBoundingClientRect();
      const event = window.JokerSensoryRuntime?.recent?.().find(item =>
        item.channel === "physics" && item.meta?.source === "joker.layout.horizontal.overflow"
      );
      const overflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth + 1;
      return {
        visible: !!rect && rect.width > 0 && rect.height > 0,
        insideViewport: !!rect && rect.left >= -1 && rect.right <= innerWidth + 1,
        noHorizontalOverflow: !overflow,
        runtimeEvent: event ? { expected: event.meta.expected, actual: event.meta.actual, status: event.meta.status } : null
      };
    });
    assert.equal(composerGeometry.visible, true);
    assert.equal(composerGeometry.insideViewport, true);
    assert.equal(composerGeometry.noHorizontalOverflow, true);
    assert.ok(composerGeometry.runtimeEvent, "actual composer layout must be observed by Joker physics telemetry");
    assert.equal(composerGeometry.runtimeEvent.status, "observed");
    report.senses.physics = {
      status: "PASS",
      source: "actual-chat-composer-layout-and-viewport",
      ...composerGeometry
    };

    await page.locator("#prompt").fill("");
    const sendBox = await page.locator("#sendBtn").boundingBox();
    assert.ok(sendBox, "send button must have a measurable touch target");
    await page.touchscreen.tap(sendBox.x + sendBox.width / 2, sendBox.y + sendBox.height / 2);
    const touchEvent = await page.evaluate(() => window.JokerSensoryRuntime?.recent?.().find(item =>
      item.channel === "interaction" && item.meta?.source === "joker.chat.send.touch"
    ) || null);
    assert.ok(touchEvent, "actual trusted touch pointerdown must reach Joker sensory runtime");
    assert.equal(touchEvent.meta.status, "observed");
    report.senses.touch = {
      status: "PASS",
      source: "actual-mobile-touchscreen-tap-on-send-button",
      event: { source: touchEvent.meta.source, expected: touchEvent.meta.expected, actual: touchEvent.meta.actual }
    };

    const composerBox = await page.locator("#composer").boundingBox();
    assert.ok(composerBox && composerBox.width > 30 && composerBox.height > 20, "composer must have a usable touch area");
    await page.mouse.move(composerBox.x + 5, composerBox.y + composerBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(composerBox.x + Math.min(85, composerBox.width - 2), composerBox.y + composerBox.height / 2, { steps: 8 });
    await page.mouse.up();
    const motionEvent = await page.evaluate(() => window.JokerSensoryRuntime?.recent?.().find(item =>
      item.channel === "motion" && item.meta?.source === "joker.composer.pointer.travel"
    ) || null);
    assert.ok(motionEvent, "real pointer displacement on the chat composer must be observed");
    assert.equal(motionEvent.meta.status, "observed");
    report.senses.motion = {
      status: "PASS",
      source: "actual-composer-pointer-displacement",
      displacement: motionEvent.meta.actual
    };

    const beforeMemory = await page.locator(".assistant .bubble").count();
    const memoryText = "قرار اختبار ذاكرة جوكر المحلية رقم 731 محفوظ داخل التطبيق.";
    await page.locator("#prompt").fill("احفظ في ذاكرة جوكر: " + memoryText);
    await page.locator("#sendBtn").click();
    await page.waitForFunction(previous => document.querySelectorAll(".assistant .bubble").length > previous, beforeMemory);
    const memoryEvidence = await page.evaluate(expected => {
      const event = window.JokerSensoryRuntime?.recent?.().find(item =>
        item.channel === "memory" && item.meta?.source === "joker.memory.save"
      );
      const saved = JSON.parse(localStorage.getItem("joker.memory.v1") || "null");
      return {
        event: event ? { source: event.meta.source, actual: event.meta.actual, status: event.meta.status } : null,
        persisted: !!saved && Array.isArray(saved.items) && saved.items.some(item => item.text === expected)
      };
    }, memoryText);
    assert.ok(memoryEvidence.event, "Joker memory save must emit its actual runtime event");
    assert.equal(memoryEvidence.event.status, "observed");
    assert.equal(memoryEvidence.persisted, true, "the requested note must persist in Joker's actual local memory store");
    report.senses.memory = {
      status: "PASS",
      source: "actual-chat-memory-command-to-localStorage",
      event: memoryEvidence.event,
      persisted: memoryEvidence.persisted
    };

    const beforeText = await page.locator(".assistant .bubble").count();
    const textPrompt = "اكتب جملة عربية قصيرة تشرح أهمية حماية البيانات الشخصية على الإنترنت.";
    await page.locator("#prompt").fill(textPrompt);
    const textStarted = Date.now();
    await page.locator("#sendBtn").click();
    await page.waitForFunction(previous => document.querySelectorAll(".assistant .bubble").length > previous, beforeText, { timeout: 90000 });
    await waitForApiCount(apiResults, 1);
    const textReply = (await page.locator(".assistant .bubble").last().innerText()).trim();
    const textResponse = apiResults[0];
    assert.ok(textReply.length >= 8, "local text model must return a meaningful reply");
    assert.match(textReply, /(البيانات|الحماية)/, "the actual local model reply must reach the visible Joker chat bubble and address the requested topic");
    assert.doesNotMatch(textReply, /تعذر الحصول على رد/, "a successful Ollama API response must not be rendered as a provider failure");
    assert.equal(textResponse.status, 200);
    assert.equal(apiRequests[0]?.user_prompt, textPrompt, "actual /api/chat request must carry the original user prompt separately from injected context");
    assert.equal(textResponse.body.provider, "Ollama Local");
    assert.equal(textResponse.body.model, "qwen2.5:1.5b");
    assert.equal(textResponse.body.local, true);
    assert.equal(textResponse.body.fallback, true);
    report.senses.language = {
      status: "PASS",
      source: "actual-chat-ui-to-api-chat-to-ollama",
      model: textResponse.body.model,
      provider: textResponse.body.provider,
      reply: textReply,
      latencyMs: Date.now() - textStarted
    };
    await page.screenshot({ path: path.join(root, "chat-local-text.png"), fullPage: true });

    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256"><rect width="256" height="256" fill="#fff"/><path d="M128 74 C120 47 137 34 157 30" fill="none" stroke="#6b4423" stroke-width="9" stroke-linecap="round"/><path d="M145 49 C175 17 209 35 202 65 C181 82 157 76 145 49Z" fill="#278b43"/><path d="M128 77 C91 52 47 85 53 143 C59 205 98 226 128 205 C158 226 197 205 203 143 C209 85 165 52 128 77Z" fill="#d71920" stroke="#8f1017" stroke-width="5"/><ellipse cx="99" cy="116" rx="12" ry="22" fill="#f36a68" opacity=".7"/></svg>';
    const pngDataUrl = await page.evaluate(async source => {
      const blob = new Blob([source], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      canvas.getContext("2d").drawImage(image, 0, 0);
      URL.revokeObjectURL(url);
      return canvas.toDataURL("image/png");
    }, svg);
    const pngBuffer = Buffer.from(pngDataUrl.split(",")[1], "base64");
    await page.locator("#imageInput").setInputFiles({ name: "red-apple.png", mimeType: "image/png", buffer: pngBuffer });
    await page.waitForFunction(() => !document.getElementById("imagePreview")?.hidden);
    const beforeVision = await page.locator(".assistant .bubble").count();
    await page.locator("#prompt").fill("صف محتوى الصورة في جملة واحدة.");
    const visionStarted = Date.now();
    await page.locator("#sendBtn").click();
    await page.waitForFunction(previous => document.querySelectorAll(".assistant .bubble").length > previous, beforeVision, { timeout: 180000 });
    await waitForApiCount(apiResults, 2);
    const visionReply = (await page.locator(".assistant .bubble").last().innerText()).trim();
    const visionResponse = apiResults[1];
    assert.ok(visionReply.length >= 5, "local vision model must return a description");
    assert.equal(visionResponse.status, 200);
    assert.equal(visionResponse.body.provider, "Ollama Local");
    assert.equal(visionResponse.body.model, "moondream");
    assert.equal(visionResponse.body.local, true);
    assert.equal(visionResponse.body.fallback, true);
    assert.match(visionReply, /(apple|fruit|red|تفاحة|فاكهة|أحمر)/i, "vision reply should identify the red fruit in the supplied image");
    report.senses.eye = {
      status: "PASS",
      source: "actual-chat-image-input-to-api-chat-to-ollama-vision",
      model: visionResponse.body.model,
      provider: visionResponse.body.provider,
      reply: visionReply,
      latencyMs: Date.now() - visionStarted,
      imageBytes: pngBuffer.length,
      imageDimensions: "512x512"
    };
    await page.screenshot({ path: path.join(root, "chat-local-vision.png"), fullPage: true });

    assert.equal(pageErrors.length, 0, "chat UI must have no uncaught page errors");
    report.senses.quality = {
      status: "PASS",
      source: "actual-chat-ui-and-local-api",
      pageErrors,
      apiResponses: apiResults.map(item => ({ status: item.status, provider: item.body?.provider, model: item.body?.model }))
    };
    report.senses.timing = {
      status: "PASS",
      source: "measured-end-to-end-chat-response",
      textLatencyMs: report.senses.language.latencyMs,
      visionLatencyMs: report.senses.eye.latencyMs
    };
    report.summary = {
      passed: Object.values(report.senses).filter(item => item.status === "PASS").length,
      partial: Object.values(report.senses).filter(item => item.status === "PARTIAL").length,
      blocked: Object.values(report.senses).filter(item => item.status === "BLOCKED").length,
      failed: Object.values(report.senses).filter(item => item.status === "FAIL").length,
      note: "Development-only local-model proofs; speech recognition remains partial without a real spoken Arabic transcript; official agent/sense approvals are unchanged."
    };
    fs.writeFileSync(path.join(root, "report.json"), JSON.stringify(report, null, 2));
    report.apiRequests = apiRequests;
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    report.error = String(error?.stack || error);
    report.pageErrors = pageErrors;
    report.apiResults = apiResults;
    report.apiRequests = apiRequests;
    fs.writeFileSync(path.join(root, "report.json"), JSON.stringify(report, null, 2));
    throw error;
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
