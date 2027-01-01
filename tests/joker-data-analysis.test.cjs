"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {execute,parseCSV,correlation}=require("../lib/joker-data-analysis.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const csv='time,value,other\n1,2,4\n2,4,8\n3,6,12\n4,8,16\n';
test("CSV quoted commas, newlines, escaped quotes and malformed input",()=>{
 assert.deepEqual(parseCSV('a,b\n"hello, world","a""b"\n'),[['a','b'],['hello, world','a"b']]);
 assert.deepEqual(parseCSV('a\n"two\nlines"'),[['a'],['two\nlines']]);
 assert.throws(()=>parseCSV('a\n"broken'),/Unclosed/);
 assert.throws(()=>execute('',[],{csv:'a,b\n1'}),/width/);
});
test("ten analytical senses run through the specialist",()=>{
 const r=executeSpecialist("data-analysis","تحليل البيانات",{csv,memory:["تحليل البيانات السابق"]});
 assert.equal(r.senses.length,10);assert.ok(r.senses.every(s=>s.executed));
 assert.deepEqual(r.artifacts.columns.map(c=>c.mean),[2.5,5,10]);
 assert.equal(r.artifacts.columns[1].median,5);
 assert.ok(Math.abs(r.artifacts.relations[0].r-1)<1e-9);
 assert.ok(r.artifacts.quality.passed);assert.equal(r.artifacts.memory.hits.length,1);
 assert.equal(r.artifacts.visualization[1].points.length,4);
});
test("missing values, outliers, constant series and numeric validation",()=>{
 const r=execute("",[],{csv:"x,y\n1,5\n1,5\n1,5\n1,5\n1,5\n1,5\n1,5\n1,5\n100,5\n,5"});
 assert.equal(r.artifacts.columns[0].missing,1);
 assert.deepEqual(r.artifacts.columns[0].outliers,[8]);
 assert.equal(r.artifacts.relations[0].r,null);
 assert.equal(correlation([1,1],[2,3]),null);
 assert.throws(()=>execute("",[],{csv:"a,a\n1,2"}),/Duplicate/);
});

test("explicit workspace analytical memory is matched and invalid memory rejected",()=>{
 const files=[{path:"data/sales.csv",content:csv},{path:"data/analytical-memory.json",content:'["تحليل البيانات السابق","unrelated"]'}];
 const r=executeSpecialist("data-analysis","تحليل البيانات",{files:Object.fromEntries(files.map(f=>[f.path,f.content]))});
 assert.deepEqual(r.artifacts.memory.hits,["تحليل البيانات السابق"]);
 assert.equal(r.senses.find(s=>s.name==="الذاكرة التحليلية").actual,"1");
 assert.throws(()=>execute("x",[{path:"analytical-memory.json",content:"{}"}],{csv}),/Invalid analytical memory/);
});
