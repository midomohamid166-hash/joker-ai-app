"use strict";
const assert = require("node:assert/strict");
const { executeSpecialist } = require("../lib/joker-specialist-executors.js");
const result = executeSpecialist("android-apps", "Review mobile navigation", {files:{
  "app/index.html": '<a href="details.html?x=1">Details</a><a href="missing.html">Missing</a><a href="#top">Top</a><a href="https://example.com">External</a>',
  "app/details.html": "<main>Details</main>"
}});
const targets = result.artifacts.localNavigation;
assert.equal(targets.find(x=>x.target==="details.html?x=1").resolved,"app/details.html");
assert.equal(targets.find(x=>x.target==="missing.html").status,"unresolved");
assert.equal(targets.find(x=>x.target==="#top").status,"not-local");
assert.equal(targets.find(x=>x.target==="https://example.com").status,"not-local");
console.log("Android workspace navigation checks passed");
