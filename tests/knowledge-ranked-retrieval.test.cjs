"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("rank matching lines and preserve source locations",()=>{
 const a=executeSpecialist("library-knowledge","planet orbit",{files:{"a.md":"# Planet\nplanet orbit https://example.org","b.md":"planet only"}}).artifacts;
 assert.equal(a.search[0].path,"a.md");assert.equal(a.search[0].line,2);
 assert.equal(a.search[0].matches,2);assert.equal(a.links[0].line,2);
 assert.equal(a.headings[0].title,"Planet");
});
test("empty knowledge does not invent sources",()=>{
 const a=executeSpecialist("library-knowledge","planet orbit",{files:{}}).artifacts;
 assert.deepEqual(a.search,[]);assert.deepEqual(a.links,[]);
});
