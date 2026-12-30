const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const runwayApi = fs.readFileSync("api/runway.js", "utf8");
const design = fs.readFileSync("design-studio.html", "utf8");
const video = fs.readFileSync("video-studio.html", "utf8");

test("paid media API is hard-disabled and cannot contact a provider", () => {
  assert.match(runwayApi, /res\.status\(503\)/);
  assert.match(runwayApi, /disabled:\s*true/);
  assert.doesNotMatch(runwayApi, /api\.dev\.runwayml\.com/);
  assert.doesNotMatch(runwayApi, /RUNWAY_API_KEY|RUNWAYML_API_SECRET/);
});

test("image studio keeps local design tools while paid generation stays disabled", () => {
  assert.match(design, /runwayConfigured=false/);
  assert.match(design, /generateAiImage"\)\.disabled=true/);
  assert.match(design, /التوليد الحي عبر مزود مدفوع متوقف/);
  assert.doesNotMatch(design, /fetch\(["']\/api\/runway/);
});

test("video studio disables paid generation while local editing remains available", () => {
  assert.match(video, /aiButton\.disabled=true/);
  assert.match(video, /التوليد الحي عبر مزود مدفوع متوقف/);
  assert.match(video, /أدوات القص وإضافة العناوين والتصدير المحلي/);
});

test("paid media endpoint rejects generation without contacting any provider", async () => {
  const handler = require("../api/runway.js");
  const oldFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => { calls++; throw Error("Unexpected paid provider call"); };
  try {
    for (const method of ["GET", "POST"]) {
      const res = { setHeader(){}, status(n){this.code=n;return this;}, json(body){this.body=body;return this;} };
      await handler({method, body:{prompt:"test"}}, res);
      assert.equal(res.code, 503);
      assert.equal(res.body.disabled, true);
      assert.equal(res.body.configured, false);
    }
    assert.equal(calls, 0);
  } finally { global.fetch = oldFetch; }
});
