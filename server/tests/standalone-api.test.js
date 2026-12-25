import test from "node:test";
import assert from "node:assert/strict";
import chat from "../api/chat.js";

const envNames = [
  "GROQ_API_KEY", ...Array.from({ length: 8 }, (_, i) => `GROQ_API_KEY_${i + 1}`),
  "GEMINI_API_KEY", ...Array.from({ length: 8 }, (_, i) => `GEMINI_API_KEY_${i + 1}`)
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

function makeResponse() {
  return {
    code: 200, headers: {}, payload: undefined,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.payload = value; return this; },
    end() { return this; }
  };
}

async function call(body) {
  const res = makeResponse();
  await chat({ method: "POST", headers: {}, body }, res);
  return res;
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => data
  };
}

test("standalone server routes validated images to Groq vision", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "server-test-key";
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
  const result = await call({
    messages: [{ role: "user", content: "What is in this picture?", image }]
  });
  assert.equal(result.code, 200);
  assert.equal(result.payload.reply, "A test image.");
});

test("standalone server rejects malformed image data and enforces aggregate limits", async t => {
  isolateKeys(t);
  const invalid = await call({
    messages: [{ role: "user", content: "inspect", image: "data:image/jpeg;base64,not-base64?" }]
  });
  assert.equal(invalid.code, 400);

  const image = "data:image/jpeg;base64," + "A".repeat(2_600_000);
  const oversized = await call({
    messages: [
      { role: "user", content: "first", image },
      { role: "user", content: "second", image }
    ]
  });
  assert.equal(oversized.code, 413);
});

test("standalone server rejects more than three image attachments", async t => {
  isolateKeys(t);
  const image = "data:image/jpeg;base64,ZmFrZQ==";
  const result = await call({
    messages: Array.from({ length: 4 }, (_, i) => ({
      role: "user", content: "image " + i, image
    }))
  });
  assert.equal(result.code, 413);
});
