const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const home = read("home.html");
const downloads = read("joker-downloads.js");
const games = read("game-studio.html");
const programs = read("program-studio.html");

test("download center is fixed in the home shell outside section iframe", () => {
  assert.match(home, /id="downloadPanel"/);
  assert.match(home, /id="openDownloads"/);
  assert.match(home, /id="downloadItems"/);
  assert.match(home, /<iframe id="sectionFrame"/);
  assert.match(home, /joker-downloads\.js/);
});

test("download manager validates blob and same-origin URL downloads", () => {
  assert.match(downloads, /blob instanceof Blob/);
  assert.match(downloads, /parsed\.origin!==location\.origin/);
  assert.match(downloads, /response\.body\.getReader\(\)/);
  assert.match(downloads, /received\/total/);
  assert.match(downloads, /URL\.createObjectURL\(blob\)/);
  assert.match(downloads, /a\.download=filename/);
});

test("download history is bounded and rendered as text", () => {
  assert.match(downloads, /MAX_ITEMS=30/);
  assert.match(downloads, /localStorage\.setItem\(KEY/);
  assert.match(downloads, /name\.textContent=item\.name/);
  assert.doesNotMatch(downloads, /innerHTML/);
});

test("program and game exports are routed to the shared download shelf", () => {
  assert.match(games, /window\.parent\.JokerDownloads\?\.downloadBlob/);
  assert.match(programs, /window\.parent\.JokerDownloads\?\.downloadBlob/);
});

test("large downloads are capped and active downloads can be cancelled", () => {
  assert.match(downloads, /MAX_DOWNLOAD_BYTES=100\*1024\*1024/);
  assert.match(downloads, /total>MAX_DOWNLOAD_BYTES/);
  assert.match(downloads, /received>MAX_DOWNLOAD_BYTES/);
  assert.match(downloads, /new AbortController\(\)/);
  assert.match(downloads, /signal:controller\.signal/);
  assert.match(downloads, /function cancel\(name\)/);
  assert.match(downloads, /global\.JokerDownloads=\{downloadBlob,downloadUrl,cancel,record\}/);
  assert.match(downloads, /تم إلغاء التنزيل/);
});

test("active downloads expose an accessible cancel control in the fixed shelf", () => {
  assert.match(downloads, /activeDownloads\.has\(item\.name\)/);
  assert.match(downloads, /className="download-cancel"/);
  assert.match(downloads, /setAttribute\("aria-label","إلغاء تنزيل "/);
  assert.match(downloads, /addEventListener\("click",\(\)=>cancel\(item\.name\)\)/);
  assert.match(downloads, /recordProgress\(filename,"جارٍ بدء التنزيل"\)/);
});

test("completed exports clear stale progress from a previous download", () => {
  const record = downloads.match(/function record\\(name,size,state\\)\\{[^\\n]+/);
  assert.ok(record);
  assert.match(record[0], /existing\\.percent=null/);
});
