"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("knowledge retrieval matches complete tokens and preserves locations",()=>{
 const out=executeSpecialist("library-knowledge","cat قمر",{files:{"notes.md":"# Notes\ncat قمر\ncategory قمرية"}});
 assert.deepEqual(out.artifacts.search.map(x=>x.line),[2]);
 assert.equal(out.artifacts.search[0].matches,2);
});
test("empty matches do not invent results",()=>{
 const out=executeSpecialist("library-knowledge","missing",{files:{"notes.md":"# Notes\nordinary text"}});
 assert.deepEqual(out.artifacts.search,[]);
});
