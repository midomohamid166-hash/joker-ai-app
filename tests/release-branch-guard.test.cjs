const test=require("node:test"),assert=require("node:assert/strict"),{spawnSync}=require("node:child_process"),path=require("node:path");
const script=path.join(__dirname,"../scripts/release-check.mjs");
const run=(env)=>spawnSync(process.execPath,[script],{cwd:path.join(__dirname,".."),encoding:"utf8",env:{...process.env,...env}});
test("explicit offline PR merge rehearsal passes",()=>{
 const p=run({GITHUB_EVENT_NAME:"pull_request",GITHUB_REF:"refs/pull/29/merge",GITHUB_REF_NAME:"29/merge",JOKER_OFFLINE_PR_REHEARSAL:"1"});
 assert.equal(p.status,0,p.stderr);assert.equal(JSON.parse(p.stdout).ok,true);
});
test("wrong branch without rehearsal flag is rejected",()=>{
 const p=run({GITHUB_EVENT_NAME:"push",GITHUB_REF:"refs/heads/wrong",GITHUB_REF_NAME:"wrong",JOKER_OFFLINE_PR_REHEARSAL:""});
 assert.notEqual(p.status,0);assert.match(p.stderr,/RELEASE_BLOCKED_WRONG_BRANCH:wrong/);
});
test("push cannot use the PR rehearsal exception",()=>{
 const p=run({GITHUB_EVENT_NAME:"push",GITHUB_REF:"refs/pull/29/merge",GITHUB_REF_NAME:"29/merge",JOKER_OFFLINE_PR_REHEARSAL:"1"});
 assert.notEqual(p.status,0);assert.match(p.stderr,/RELEASE_BLOCKED_WRONG_BRANCH:29\/merge/);
});
test("unmarked PR merge is rejected",()=>{
 const p=run({GITHUB_EVENT_NAME:"pull_request",GITHUB_REF:"refs/pull/29/merge",GITHUB_REF_NAME:"29/merge",JOKER_OFFLINE_PR_REHEARSAL:""});
 assert.notEqual(p.status,0);assert.match(p.stderr,/RELEASE_BLOCKED_WRONG_BRANCH:29\/merge/);
});
