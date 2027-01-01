"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const chatHandler = require("../../api/chat.js");

const providerEnv = [
  "GROQ_API_KEY", ...Array.from({ length: 12 }, (_, i) => "GROQ_API_KEY_" + (i + 1)),
  "GEMINI_API_KEY", ...Array.from({ length: 5 }, (_, i) => "GEMINI_API_KEY_" + (i + 1)),
  "OPENROUTER_API_KEY", ...Array.from({ length: 4 }, (_, i) => "OPENROUTER_API_KEY_" + (i + 1))
];

function isolateEnvironment(overrides, run) {
  const names = [...new Set([...providerEnv, "JOKER_ENABLE_LOCAL_OLLAMA_FALLBACK", "JOKER_LOCAL_MODEL_URL", "JOKER_LOCAL_MODEL", "JOKER_LOCAL_VISION_MODEL", "VERCEL_ENV", "NODE_ENV"])];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  Object.assign(process.env, overrides);
  return Promise.resolve().then(run).finally(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });
}

function responseRecorder() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

function request(body, ip = "127.0.0.20") {
  return { method: "POST", url: "/api/chat", headers: { "content-type": "application/json" }, socket: { remoteAddress: ip }, body };
}

function ollamaResponse(content) {
  return {
    ok: true, status: 200,
    headers: { get: () => null },
    text: async () => JSON.stringify({ message: { role: "assistant", content }, done: true })
  };
}

test("loopback Ollama text fallback is opt-in outside Production", async () => {
  await isolateEnvironment({
    NODE_ENV: "test", VERCEL_ENV: "preview", JOKER_ENABLE_LOCAL_OLLAMA_FALLBACK: "1",
    JOKER_LOCAL_MODEL_URL: "http://127.0.0.1:11434",
    JOKER_LOCAL_MODEL: "qwen2.5:0.5b"
  }, async () => {
    const originalFetch = global.fetch;
    let received;
    global.fetch = async (url, options) => {
      assert.equal(String(url), "http://127.0.0.1:11434/api/chat");
      received = JSON.parse(options.body);
      return ollamaResponse("حماية البيانات تمنع الوصول غير المصرح به.");
    };
    try {
      const res = responseRecorder();
      await chatHandler(request({ messages: [{ role: "user", content: "اشرح أهمية حماية البيانات في جملة قصيرة." }], stream: true }), res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, "Ollama Local");
      assert.equal(res.body.model, "qwen2.5:0.5b");
      assert.equal(res.body.local, true);
      assert.equal(received.model, "qwen2.5:0.5b");
      assert.equal(received.stream, false);
      assert.match(res.body.reply, /حماية البيانات/);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("loopback Ollama image fallback forwards decoded image bytes to the vision model", async () => {
  await isolateEnvironment({
    NODE_ENV: "test", VERCEL_ENV: "preview", JOKER_ENABLE_LOCAL_OLLAMA_FALLBACK: "1",
    JOKER_LOCAL_MODEL_URL: "http://127.0.0.1:11434",
    JOKER_LOCAL_VISION_MODEL: "moondream"
  }, async () => {
    const originalFetch = global.fetch;
    let received;
    global.fetch = async (url, options) => {
      received = JSON.parse(options.body);
      return ollamaResponse("A red apple with a green leaf.");
    };
    try {
      const res = responseRecorder();
      await chatHandler(request({
        messages: [{ role: "user", content: "صف الصورة في جملة واحدة.", image: "data:image/png;base64,cG5n" }],
        stream: true
      }), res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, "Ollama Local");
      assert.equal(res.body.model, "moondream");
      assert.equal(res.body.local, true);
      assert.equal(received.model, "moondream");
      assert.deepEqual(received.messages.at(-1).images, ["cG5n"]);
    } finally {
      global.fetch = originalFetch;
    }
  });
});

test("Ollama local fallback is disabled in Production even when configured", async () => {
  await isolateEnvironment({
    NODE_ENV: "production", VERCEL_ENV: "production", JOKER_ENABLE_LOCAL_OLLAMA_FALLBACK: "1",
    JOKER_LOCAL_MODEL_URL: "http://127.0.0.1:11434"
  }, async () => {
    const originalFetch = global.fetch;
    let calls = 0;
    global.fetch = async () => { calls++; return ollamaResponse("must not be used"); };
    try {
      const res = responseRecorder();
      await chatHandler(request({ messages: [{ role: "user", content: "اكتب جملة قصيرة عن حماية البيانات." }] }, "127.0.0.21"), res);
      assert.equal(res.statusCode, 503);
      assert.equal(res.body.code, "AI_PROVIDERS_UNAVAILABLE");
      assert.equal(calls, 0);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
