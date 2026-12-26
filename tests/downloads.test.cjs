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
