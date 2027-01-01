"use strict";
const assert = require("node:assert/strict");
const { executeSpecialist } = require("../lib/joker-specialist-executors.js");

const result = executeSpecialist("android-apps", "Inspect Android lifecycle and navigation", {
  files: {
    "app/MainActivity.kt": [
      "override fun onCreate() {}",
      "override fun onPause() {}",
      "override fun onPause() {}",
      "override fun onResume() {}"
    ].join("\n"),
    "app/OtherActivity.kt": "override fun onStop() {}",
    "app/index.html": [
      '<a href="home.html">Home</a>',
      '<a href="missing.html">Missing</a>',
      '<a href="https://example.com/help">External</a>',
      'navController.navigate("profile")'
    ].join("\n"),
    "app/home.html": "<main>Home</main>",
    "app/profile.html": "<main>Profile</main>",
    "app/Plain.kt": "fun hello() {}"
  }
});
const lifecycle = result.artifacts.lifecycleByFile;
assert.deepEqual(lifecycle.find(item => item.file === "app/MainActivity.kt").callbacks, ["onCreate", "onPause", "onResume"]);
assert.deepEqual(lifecycle.find(item => item.file === "app/OtherActivity.kt").callbacks, ["onStop"]);
assert.equal(lifecycle.some(item => item.file === "app/Plain.kt"), false);
const navigation = result.artifacts.localNavigation;
assert.equal(navigation.find(item => item.target === "home.html").status, "resolved");
assert.equal(navigation.find(item => item.target === "profile").status, "resolved");
assert.equal(navigation.find(item => item.target === "missing.html").status, "unresolved");
assert.equal(navigation.find(item => item.target === "https://example.com/help").status, "not-local");
console.log("Android lifecycle and navigation mapping checks passed");
