const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const script=fs.readFileSync(path.join(__dirname,"../scripts/release-check.mjs"),"utf8"),workflow=fs.readFileSync(path.join(__dirname,"../.github/workflows/release-rehearsal.yml"),"utf8"),learning=fs.readFileSync(path.join(__dirname,"../joker-learning.js"),"utf8");
test("release check is branch-scoped and refuses any other branch",()=>{assert.match(script,/expectedBranch="feature\/joker-full-upgrade"/);assert.match(script,/RELEASE_BLOCKED_WRONG_BRANCH/);assert.match(script,/GITHUB_REF_NAME/);assert.match(script,/rev-parse.*HEAD/);assert.match(script,/HEAD\^/)});
test("release workflow is read-only, feature-branch-only, and never deploys",()=>{assert.match(workflow,/on:\s*\n\s*workflow_dispatch:/);assert.doesNotMatch(workflow,/\bpush:|\bpull_request:/);assert.match(workflow,/contents:\s*read/);assert.doesNotMatch(workflow,/vercel deploy --prod|vercel action deploy|environment:\s*production/i);assert.match(workflow,/release-preview\.tar\.gz/);assert.match(workflow,/rollback-preview\.tar\.gz/)});
test("release checks validate local assets, JSON config, and public secret exposure",()=>{assert.match(script,/MISSING_LOCAL_ASSET/);assert.match(script,/about:/);assert.match(script,/INVALID_VERCEL_JSON/);assert.match(script,/SERVER_SECRET_REFERENCE_IN_PUBLIC_FILE/);assert.match(script,/artifact-only; no deployment/)});
test("release rehearsal inventories all approved Joker section screens",()=>{
 for(const page of ["program-studio.html","game-studio.html","store.html","projects.html","cyber-lab.html","video-studio.html","joker-royal.css"])assert.ok(script.includes(page),"missing "+page);
 assert.match(script,/localHtmlPages:12/);
});

test("release asset scan does not mistake embedded game bundle templates for missing static files",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../game-studio.html"),"utf8");
 assert.match(game,/h'\+'ref="style\.css"/);
 assert.match(game,/s'\+'rc="game\.js"/);
 assert.doesNotMatch(game,/href="style\.css"|src="game\.js"/);
});

require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded books 178 cannot be retrieved",()=>{
 const learning=globalThis.JokerLearning;
 for(const id of [178]){
  assert.equal(learning.books().some(b=>b.id===id),false);
  assert.equal(learning.bookFor("book "+id),null);
 }
});

require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded book requests do not expose a source context",()=>{
 for(const id of [174,175,176,177,178,180]) assert.equal(globalThis.JokerLearning.contextFor("book "+id).includes("docs/books/"+id+"-"),false);
});
test("Excluded book requests do not return retrieval evidence",()=>{
 for(const id of [174,175,176,177,178,180]) assert.equal(globalThis.JokerLearning.retrieve("book "+id,""),null);
});
test("Approved catalog contains no excluded practical book IDs",()=>{
 const ids=new Set(globalThis.JokerLearning.books().map(b=>b.id));
 for(const id of [174,175,176,177,178,180]) assert.equal(ids.has(id),false);
});
