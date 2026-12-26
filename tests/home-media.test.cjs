const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "home.html"), "utf8");

test("local music stays in the home shell while embedded sections change", () => {
  assert.match(source, /<footer class="music"/);
  assert.match(source, /<iframe id="sectionFrame"/);
  assert.match(source, /function openSection\(page\)/);
  assert.ok(source.indexOf('<footer class="music"') > source.indexOf('<section id="sectionView"'));
});

test("local music playlist persists in IndexedDB without uploading files", () => {
  assert.match(source, /joker-local-media-v1/);
  assert.match(source, /indexedDB\.open\(MEDIA_DB,1\)/);
  assert.match(source, /store\.put\(\{id:index,name:file\.name/);
  assert.match(source, /restorePlaylist\(\);/);
  assert.match(source, /لا يتم رفع الملفات/);
  assert.doesNotMatch(source, /fetch\([^\n]*(?:audioFiles|localAudio|playlist)/i);
});

test("music storage has bounded file count and total size", () => {
  assert.match(source, /MAX_TRACKS=40/);
  assert.match(source, /MAX_BYTES=120\*1024\*1024/);
  assert.match(source, /files\.length>MAX_TRACKS\|\|total>MAX_BYTES/);
});

test("local player exposes seek, repeat, next, previous, and clear controls", () => {
  for (const id of ["audioSeek", "repeat", "clearPlaylist", "prev", "play", "next"]) {
    assert.match(source, new RegExp('id="' + id + '"'));
  }
  assert.match(source, /audio\.addEventListener\("timeupdate",renderProgress\)/);
  assert.match(source, /clearSavedTracks\(\)/);
});

test("player restores the playlist paused and only plays after user action", () => {
  assert.match(source, /setTrack\(0,false\)/);
  assert.match(source, /audio\.play\(\)\.catch/);
});
