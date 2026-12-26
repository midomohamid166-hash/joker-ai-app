import test from "node:test";
import assert from "node:assert/strict";
import chat from "../../api/chat.js";
import health from "../../api/health.js";
import runway from "../../api/runway.js";
import { readFileSync } from "node:fs";

const envNames = [
  "GROQ_API_KEY", ...Array.from({ length: 11 }, (_, i) => `GROQ_API_KEY_${i + 1}`),
  "GEMINI_API_KEY", ...Array.from({ length: 11 }, (_, i) => `GEMINI_API_KEY_${i + 1}`),
  "OPENAI_API_KEY", "RUNWAYML_API_SECRET", "RUNWAY_API_KEY"
];
function isolateKeys(t) {
  const previous = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  t.after(() => {
    for (const name of envNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });
  for (const name of envNames) delete process.env[name];
}
function response() {
  return {
    code: 200, headers: {}, payload: undefined,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.payload = value; return this; }
  };
}
const testAuth = { url: "https://joker-test.supabase.co", anonKey: "test-anon-key-public", accessToken: "test-access-token-for-joker-session" };
async function call(handler, { method = "GET", body, headers = {}, authStatus = 200, rateLimitAllowed = true, skipAuth = false, onProviderRequest } = {}) {
  const res = response();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.endsWith("/auth/v1/user")) return jsonResponse(authStatus === 200 ? { id: "123e4567-e89b-42d3-a456-426614174099" } : {}, authStatus);
    if (target.endsWith("/rpc/consume_api_rate_limit")) return jsonResponse(rateLimitAllowed);
    if (target.endsWith("/rpc/record_security_event")) return jsonResponse(null);
    if (onProviderRequest) return onProviderRequest(url, options);
    return originalFetch(url, options);
  };
  const requestBody = handler === chat && body && typeof body === "object" && !skipAuth
    ? { ...body, auth: body.auth || testAuth }
    : body;
  try { await handler({ method, body: requestBody, headers }, res); }
  finally { globalThis.fetch = originalFetch; }
  return res;
}
function jsonResponse(data, status = 200, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => headers[name.toLowerCase()] || null },
    json: async () => data
  };
}

test("main frontend calls the same-origin API routes", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(html, /const API="\/api\/chat"/);
  assert.match(html, /const HEALTH="\/api\/health"/);
});

test("health recognizes the ninth Groq key without exposing it", async t => {
  isolateKeys(t);
  process.env.GROQ_API_KEY_8 = "test-key";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.providers.groq, true);
  assert.equal(r.payload.providers.gemini, false);
  assert.doesNotMatch(JSON.stringify(r.payload), /test-key|Bearer/);
});

test("health recognizes Gemini-only configuration", async t => {
  isolateKeys(t);
  process.env.GEMINI_API_KEY_8 = "test-gemini";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.providers.gemini, true);
});

test("same-origin health handler rejects unsupported methods", async () => {
  const r = await call(health, { method: "POST" });
  assert.equal(r.code, 405);
  assert.equal(r.headers.allow, "GET");
});

test("same-origin chat rejects malformed JSON and invalid messages", async () => {
  const malformed = await call(chat, { method: "POST", body: "{" });
  assert.equal(malformed.code, 400);
  const invalid = await call(chat, { method: "POST", body: { messages: [{ role: "system", content: "unsafe" }] } });
  assert.equal(invalid.code, 400);
});

test("same-origin chat reports missing provider configuration without leaking secrets", async t => {
  isolateKeys(t);
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.fallback, true);
  assert.equal(r.payload.provider, "Joker Local");
  assert.equal(r.headers["x-joker-brain"], "local");
  assert.doesNotMatch(JSON.stringify(r.payload), /test-key|Bearer/);
});

test("same-origin chat tries all configured Groq keys before returning", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "first-key";
  process.env.GROQ_API_KEY_8 = "ninth-key";
  process.env.GROQ_API_KEY_11 = "eleventh-key";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(options.headers.Authorization);
    if (seen.length <= 2) return jsonResponse({ error: { message: "invalid key" } }, 401);
    const sent = JSON.parse(options.body);
    assert.equal(sent.model, "openai/gpt-oss-120b");
    assert.equal(sent.messages[0].role, "system");
    assert.match(sent.messages[0].content, /أنت Joker، المساعد الذكي الرئيسي داخل تطبيق Joker/);
    assert.match(sent.messages[0].content, /لا تدّعِ أنك نموذج OpenAI/);
    assert.match(sent.messages[0].content, /لا تخترع حقائق أو مصادر أو نتائج اختبارات/);
    assert.equal(sent.messages.at(-1).content, "hello");
    return jsonResponse({ choices: [{ message: { content: "Joker reply" } }] });
  };
  const r = await call(chat, {
    method: "POST",
    body: { persona: "unknown-user-instructions", messages: [{ role: "user", content: "hello" }] }
  });
  assert.deepEqual(seen, ["Bearer first-key", "Bearer ninth-key", "Bearer eleventh-key"]);
  assert.equal(r.code, 200);
  assert.equal(r.payload.reply, "Joker reply");
  assert.equal(r.payload.provider, "Groq");
});

test("GPT persona uses the configured Groq model without an OpenAI key", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-test-key";
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer groq-test-key");
    const sent = JSON.parse(options.body);
    assert.equal(sent.model, "openai/gpt-oss-120b");
    assert.match(sent.messages[0].content, /المساعد الذكي الرئيسي داخل تطبيق Joker/);
    assert.equal(sent.messages.at(-1).content, "build a game");
    return jsonResponse({ choices: [{ message: { content: "Joker guidance from Groq" } }] });
  };
  const r = await call(chat, { method: "POST", body: {
    persona: "gpt",
    messages: [{ role: "user", content: "build a game" }]
  }});
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Groq");
  assert.equal(r.payload.reply, "Joker guidance from Groq");
});

test("GPT mode reports missing providers without requiring an OpenAI key", async t => {
  isolateKeys(t);
  const r = await call(chat, { method: "POST", body: {
    persona: "gpt",
    messages: [{ role: "user", content: "hello" }]
  }});
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.fallback, true);
  assert.equal(r.payload.provider, "Joker Local");
});

test("same-origin chat falls back to Gemini when all Groq keys fail", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-key";
  process.env.GEMINI_API_KEY = "gemini-key";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(String(url));
    if (String(url).includes("api.groq.com")) return jsonResponse({ error: { message: "temporary" } }, 503);
    const sent = JSON.parse(options.body);
    assert.match(sent.systemInstruction.parts[0].text, /أنت Joker، المساعد الذكي الرئيسي داخل تطبيق Joker/);
    assert.equal(sent.contents[0].role, "user");
    return jsonResponse({ candidates: [{ content: { parts: [{ text: "Hi from Gemini" }] } }] });
  };
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(seen.length, 2); // one Groq key attempt, then one Gemini attempt
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.reply, "Hi from Gemini");
});

test("same-origin chat preserves retry timing after provider rate limits", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "rate-limited-key";
  globalThis.fetch = async () => jsonResponse({ error: "rate limited" }, 429, { "retry-after": "9" });
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.fallback, true);
  assert.equal(r.payload.provider, "Joker Local");
  assert.equal(r.headers["x-joker-fallback"], "cloud_rate_limited");
});


test("same-origin chat falls back to Gemini after a Groq 429 when Gemini is configured", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-rate-limited-key";
  process.env.GEMINI_API_KEY = "gemini-fallback-key";
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    if (String(url).includes("api.groq.com")) {
      return jsonResponse({ error: { message: "rate limited" } }, 429, { "retry-after": "864" });
    }
    return jsonResponse({ candidates: [{ content: { parts: [{ text: "Gemini fallback reply" }] } }] });
  };
  const r = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "hello" }]
  } });
  assert.equal(seen.length, 2); // one Groq key attempt, then one Gemini attempt
  assert.match(seen[1], /generativelanguage\.googleapis\.com/);
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.reply, "Gemini fallback reply");
  assert.equal(r.headers["retry-after"], undefined);
});

test("image messages route to Groq's free Qwen vision model", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-test-key";
  const image = "data:image/jpeg;base64,ZmFrZQ==";
  globalThis.fetch = async (url, options) => {
    const sent = JSON.parse(options.body);
    assert.equal(sent.model, "qwen/qwen3.8-27b");
    assert.deepEqual(sent.messages.at(-1).content, [
      { type: "text", text: "What is in this picture?" },
      { type: "image_url", image_url: { url: image } }
    ]);
    return jsonResponse({ choices: [{ message: { content: "A test image." } }] });
  };
  const r = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "What is in this picture?", image }]
  }});
  assert.equal(r.code, 200);
  assert.equal(r.payload.model, "qwen/qwen3.8-27b");
  assert.equal(r.payload.reply, "A test image.");
});

test("image messages fall back to Gemini Flash-Lite after Groq vision rate limit", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-vision-rate-limited";
  process.env.GEMINI_API_KEY = "gemini-vision-fallback";
  const image = "data:image/jpeg;base64,ZmFrZQ==";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(String(url));
    if (String(url).includes("api.groq.com")) {
      const sent = JSON.parse(options.body);
      assert.equal(sent.model, "qwen/qwen3.8-27b");
      return jsonResponse({ error: { message: "vision rate limited" } }, 429, { "retry-after": "120" });
    }
    assert.match(String(url), /models\/gemini-2\.5-flash-lite:generateContent/);
    const sent = JSON.parse(options.body);
    assert.equal(sent.contents[0].role, "user");
    assert.deepEqual(sent.contents[0].parts, [
      { text: "What is in this picture?" },
      { inlineData: { mimeType: "image/jpeg", data: "ZmFrZQ==" } }
    ]);
    return jsonResponse({ candidates: [{ content: { parts: [{ text: "A cat." }] } }] });
  };
  const r = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "What is in this picture?", image }]
  } });
  assert.equal(seen.length, 2);
  assert.match(seen[1], /generativelanguage\.googleapis\.com/);
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.model, "gemini-2.5-flash-lite");
  assert.equal(r.payload.reply, "A cat.");
  assert.equal(r.headers["retry-after"], undefined);
});

test("image messages reject unsafe data URLs and oversized images", async t => {
  isolateKeys(t);
  const unsafe = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "inspect", image: "https://example.com/image.jpg" }]
  }});
  assert.equal(unsafe.code, 400);
  const oversized = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "inspect", image: "data:image/jpeg;base64," + "A".repeat(5_000_001) }]
  }});
  assert.equal(oversized.code, 400);
});

test("frontend exposes a local image picker and keeps the original image in the message history", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(html, /id="imageInput" type="file"/);
  assert.match(html, /id="imageBtn"/);
  assert.match(html, /item\.image=m\.image/);
});


test("settings clearly distinguish free capabilities from disabled paid services", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(html, /المميزات المجانية داخل Joker/);
  assert.match(html, /غير مفعّلة لضمان عدم وجود أي تكلفة/);
  assert.match(html, /GPT-6 عبر OpenAI API/);
  assert.match(html, /البحث المباشر عبر الويب وتشغيل Code Interpreter/);
});


test("all Joker personas share truthful, context-aware base instructions", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "persona-test-key";
  const expected = [
    "أنت Joker، المساعد الذكي الرئيسي داخل تطبيق Joker",
    "لا تدّعِ أنك نموذج OpenAI",
    "لا تخترع حقائق أو مصادر أو نتائج اختبارات",
    "لا تطلب منه مفاتيح أو كلمات مرور أو أسرارًا",
    "لا تغيّر الإنتاج أو تحذف بيانات",
    "أخرج HTML فقط"
  ];
  for (const persona of ["helpful", "expert", "teacher", "creative", "concise", "gpt"]) {
    globalThis.fetch = async (_url, options) => {
      const sent = JSON.parse(options.body);
      for (const phrase of expected) assert.ok(sent.messages[0].content.includes(phrase), persona + ": " + phrase);
      return jsonResponse({ choices: [{ message: { content: "تم." } }] });
    };
    const r = await call(chat, { method: "POST", body: {
      persona, messages: [{ role: "user", content: "عرّف بنفسك" }]
    }});
    assert.equal(r.code, 200, persona);
  }
});

test("three dummy cloud keys each return 429, then Joker Local responds without leaking credentials", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  const oldConsole = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  t.after(() => {
    globalThis.fetch = oldFetch;
    for (const [name, fn] of Object.entries(oldConsole)) console[name] = fn;
  });
  const dummyGroqA = "DUMMY_GROQ_ALPHA_NEVER_LOG";
  const dummyGroqB = "DUMMY_GROQ_BETA_NEVER_LOG";
  const dummyGemini = "DUMMY_GEMINI_GAMMA_NEVER_LOG";
  process.env.GROQ_API_KEY = dummyGroqA;
  process.env.GROQ_API_KEY_1 = dummyGroqB;
  process.env.GEMINI_API_KEY = dummyGemini;
  const attempts = { groqA: 0, groqB: 0, gemini: 0 };
  const logs = [];
  for (const name of Object.keys(oldConsole)) console[name] = (...args) => logs.push(args.map(String).join(" "));
  globalThis.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes("api.groq.com")) {
      if (options.headers?.Authorization === "Bearer " + dummyGroqA) attempts.groqA++;
      else if (options.headers?.Authorization === "Bearer " + dummyGroqB) attempts.groqB++;
      else throw new Error("Unexpected Groq test credential");
      return jsonResponse({ error: { message: "simulated rate limit " + (options.headers.Authorization.includes(dummyGroqA) ? dummyGroqA : dummyGroqB) } }, 429, { "retry-after": "3" });
    }
    if (target.includes("generativelanguage.googleapis.com")) {
      if (new URL(target).searchParams.get("key") !== dummyGemini) throw new Error("Unexpected Gemini test credential");
      attempts.gemini++;
      return jsonResponse({ error: { message: "simulated rate limit " + dummyGemini } }, 429, { "retry-after": "3" });
    }
    throw new Error("Unexpected upstream host");
  };
  const r = await call(chat, { method: "POST", body: {
    messages: [{ role: "user", content: "اختبار تبديل المزودات ثم العقل المحلي" }]
  }});
  assert.deepEqual(attempts, { groqA: 1, groqB: 1, gemini: 1 });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.fallback, true);
  assert.equal(r.payload.provider, "Joker Local");
  assert.equal(r.headers["x-joker-brain"], "local");
  assert.equal(r.headers["x-joker-fallback"], "cloud_rate_limited");
  const exposed = JSON.stringify({ payload: r.payload, headers: r.headers, logs });
  for (const secret of [dummyGroqA, dummyGroqB, dummyGemini]) assert.equal(exposed.includes(secret), false);
  assert.match(r.payload.reply, /محلي|أقدر|Joker|جوكر/);
});


test("Runway status exposes configuration without exposing credentials", async t => {
  isolateKeys(t);
  const r = await call(runway, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.configured, false);
  assert.deepEqual(r.payload.capabilities, ["text-to-image","image-edit","text-to-video","image-to-video","task-status"]);
});

test("Runway generation requires a server-side secret", async t => {
  isolateKeys(t);
  const r = await call(runway, { method: "POST", body: { action: "video", prompt: "A cinematic city at night" } });
  assert.equal(r.code, 503);
  assert.match(r.payload.error, /RUNWAYML_API_SECRET/);
  assert.doesNotMatch(JSON.stringify(r.payload), /Bearer|secret-value/);
});

test("Runway image generation verifies Supabase and keeps provider credentials server-side", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.RUNWAYML_API_SECRET = "runway-test-secret";
  let sent;
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) {
      assert.equal(options.headers.apikey, "test-anon-key-public");
      assert.equal(options.headers.Authorization, "Bearer test-access-token-for-joker-session");
      return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174099" });
    }
    if (String(url).endsWith("/rpc/consume_api_rate_limit")) return jsonResponse(true);
    if (String(url).endsWith("/rpc/record_security_event")) return jsonResponse(null);
    assert.equal(String(url), "https://api.dev.runwayml.com/v1/text_to_image");
    assert.equal(options.headers.Authorization, "Bearer runway-test-secret");
    assert.equal(options.headers["X-Runway-Version"], "2024-11-06");
    sent = JSON.parse(options.body);
    return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174000", status: "PENDING" });
  };
  const r = await call(runway, { method: "POST", body: {
    action: "image", prompt: "A detailed futuristic city", ratio: "1920:1080", auth: testAuth,
    referenceImage: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8l8AAAAASUVORK5CYII="
  }});
  assert.equal(r.code, 200);
  assert.equal(r.payload.taskId, "123e4567-e89b-42d3-a456-426614174000");
  assert.equal(sent.model, "nano_banana_3");
  assert.equal(sent.ratio, "1920:1080");
  assert.equal(sent.referenceImages[0].uri.startsWith("data:image/png;base64,"), true);
  assert.doesNotMatch(JSON.stringify(r.payload), /runway-test-secret/);
});

test("Runway video generation accepts the bounded 4K Seedance profile", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.RUNWAY_API_KEY = "runway-video-secret";
  let sent;
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174099" });
    if (String(url).endsWith("/rpc/consume_api_rate_limit")) return jsonResponse(true);
    if (String(url).endsWith("/rpc/record_security_event")) return jsonResponse(null);
    assert.equal(String(url), "https://api.dev.runwayml.com/v1/text_to_video");
    sent = JSON.parse(options.body);
    return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174001" });
  };
  const r = await call(runway, { method: "POST", body: {
    action: "video", prompt: "A cinematic desert sunrise", ratio: "3840:2160", duration: 10, audio: true, auth: testAuth
  }});
  assert.equal(r.code, 200);
  assert.equal(sent.model, "seedance2_5");
  assert.equal(sent.ratio, "3840:2160");
  assert.equal(sent.duration, 10);
  assert.equal(sent.audio, true);
});

test("Runway task status returns only provider output URLs after Supabase verification", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.RUNWAYML_API_SECRET = "runway-status-secret";
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith("/auth/v1/user")) return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174099" });
    if (String(url).endsWith("/rpc/consume_api_rate_limit")) return jsonResponse(true);
    if (String(url).endsWith("/rpc/record_security_event")) return jsonResponse(null);
    assert.equal(String(url), "https://api.dev.runwayml.com/v1/tasks/123e4567-e89b-42d3-a456-426614174002");
    assert.equal(options.headers.Authorization, "Bearer runway-status-secret");
    return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174002", status: "SUCCEEDED", output: ["https://cdn.example.com/media.mp4", "javascript:alert(1)"] });
  };
  const r = await call(runway, { method: "POST", body: { action: "status", taskId: "123e4567-e89b-42d3-a456-426614174002", auth: testAuth } });
  assert.equal(r.code, 200);
  assert.equal(r.payload.status, "SUCCEEDED");
  assert.deepEqual(r.payload.output, ["https://cdn.example.com/media.mp4"]);
});

test("Runway rejects cross-origin requests and invalid image data", async t => {
  isolateKeys(t);
  process.env.RUNWAYML_API_SECRET = "runway-secret";
  const origin = await call(runway, { method: "POST", headers: { origin: "https://attacker.example", host: "joker.example" }, body: { action: "image", prompt: "test" } });
  assert.equal(origin.code, 403);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  globalThis.fetch = async url => {
    if (String(url).endsWith("/auth/v1/user")) return jsonResponse({ id: "123e4567-e89b-42d3-a456-426614174099" });
    if (String(url).endsWith("/rpc/consume_api_rate_limit")) return jsonResponse(true);
    if (String(url).endsWith("/rpc/record_security_event")) return jsonResponse(null);
    return jsonResponse({}, 500);
  };
  const image = await call(runway, { method: "POST", body: { action: "image", prompt: "test", referenceImage: "https://attacker.example/image.png", auth: testAuth } });
  assert.equal(image.code, 400);
});

test("Runway rejects unauthenticated users before starting paid jobs", async t => {
  isolateKeys(t);
  process.env.RUNWAYML_API_SECRET = "runway-secret";
  let runwayCalled = false;
  const r = await call(runway, {
    method: "POST",
    body: { action: "video", prompt: "test", auth: testAuth },
    authStatus: 401,
    onProviderRequest: async () => { runwayCalled = true; return jsonResponse({}, 200); }
  });
  assert.equal(r.code, 401);
  assert.equal(runwayCalled, false);
});

test("chat rejects requests without a verified session", async () => {
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] }, skipAuth: true });
  assert.equal(r.code, 401);
});
test("chat rejects cross-origin browser requests", async () => {
  const r = await call(chat, { method: "POST", headers: { origin: "https://attacker.example", host: "joker-ai-app.vercel.app" }, body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(r.code, 403);
});
test("chat enforces durable per-user rate limits", async () => {
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] }, rateLimitAllowed: false });
  assert.equal(r.code, 429);
  assert.equal(r.headers["retry-after"], "60");
});
test("Joker Local performs safe offline arithmetic with Arabic digits and precedence", async t => {
  isolateKeys(t);
  const cases = [
    ["احسب 12 * (3 + 2)", "60"],
    ["احسب ٧٥ ÷ ٣", "25"],
    ["calculate 2^3 + 4", "12"]
  ];
  for (const [message, expected] of cases) {
    const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: message }] } });
    assert.equal(r.code, 200);
    assert.equal(r.payload.provider, "Joker Local");
    assert.match(r.payload.reply, new RegExp(expected + "$"));
  }
});
