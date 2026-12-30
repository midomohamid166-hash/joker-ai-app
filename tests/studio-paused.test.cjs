const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const video=fs.readFileSync("video-studio.html","utf8");
test("video studio disables paid generation while local editing remains available", () => {
  assert.match(video, /aiButton\.disabled=true/);
  assert.match(video, /التوليد الحي عبر مزود مدفوع متوقف/);
  assert.match(video, /أدوات القص وإضافة العناوين والتصدير المحلي/);
});
