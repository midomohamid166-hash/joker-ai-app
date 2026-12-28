"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const handler=require("../api/agent-dashboard.js");
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};}

test("operations dashboard reports 13 roles and excludes nonexistent book IDs",async()=>{
 const res=response();await handler({method:"GET"},res);
 assert.equal(res.statusCode,200);
 assert.equal(res.body.summary.agents,13);
 assert.equal(res.body.agents.length,13);
 assert.equal(res.body.summary.books,202);
 assert.deepEqual(res.body.summary.excludedBookIds,[166,167,168,169,170,171,172,173]);
 assert.equal(res.body.github.prs.length,4);
 assert.ok(res.body.github.prs.every(pr=>pr.base==="feature/joker-full-upgrade"&&pr.draft&&pr.merged===false));
});

test("dashboard distinguishes tested routing from live execution and disconnected engines",async()=>{
 const res=response();await handler({method:"GET"},res);
 const memory=res.body.engines.find(x=>x.id==="memory");
 const planning=res.body.engines.find(x=>x.id==="planning");
 const retrieval=res.body.engines.find(x=>x.id==="book-retrieval");
 assert.equal(memory.connectedToChat,false);
 assert.equal(planning.connectedToChat,false);
 assert.equal(retrieval.testState,"success");
 assert.equal(retrieval.testRun,52349524243);
 assert.ok(res.body.agents.every(agent=>agent.state!=="active"));
 assert.equal(res.body.deployment.previewVerified,false);
});

test("dashboard book records are based on actual files and report evidence without inventing missing files",async()=>{
 const res=response();await handler({method:"GET"},res);
 const book19=res.body.books.find(x=>x.id===19);
 const book195=res.body.books.find(x=>x.id===195);
 assert.equal(book19.contentStatus,"file_present");
 assert.equal(book195.contentStatus,"file_present");
 assert.ok(res.body.retrievalSamples.every(s=>s.status==="passed"||s.status==="failed"));
 assert.ok(res.body.retrievalSamples.find(s=>s.agent==="game").topSources.every(s=>s.bookId>=179&&s.bookId<=190));
});

test("Vercel bundles the book corpus for the server-side dashboard reader",()=>{
 const config=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../vercel.json"),"utf8"));
 assert.equal(config.functions["api/agent-dashboard.js"].includeFiles,"{docs/books/**,knowledge/books/**}");
});
