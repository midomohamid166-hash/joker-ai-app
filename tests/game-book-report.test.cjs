const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
const start=html.indexOf("function validGameBookReport(");
const end=html.indexOf("function safeHtml(",start);
assert.ok(start>=0&&end>start);
const valid=vm.runInNewContext(html.slice(start,end)+"\nvalidGameBookReport");
const base=["033","034","039","043"];
const makeReport=(required)=>({mode:"library",required,read:[...required],missing:[],sections:required.map(id=>({id,headings:["verified section"]}))});\nconst good=()=>makeReport([...base,"036","037"]);
test("complete report accepted with conditional physics book",()=>assert.equal(valid(good()),true));
test("physics book is not mandatory for games without physics mechanics",()=>assert.equal(valid(makeReport([...base])),true));
test("missing base or a conditionally required book is rejected",()=>{
 for(const id of [...base,"036","037"]){
  const a=good();a.read=a.read.filter(x=>x!==id);assert.equal(valid(a),false);
 }
});
test("blocked, incomplete and malformed reports rejected",()=>{
 for(const r of [null,{}, {mode:"library",required:[],read:[],missing:[]},
 {...good(),mode:"blocked"},{...good(),missing:["034"]},{...good(),missing:undefined},
 {...good(),read:null},{...good(),required:null}])assert.equal(valid(r),false);
});
test("both build and revision use the report check",()=>{
 assert.ok(html.includes("!validGameBookReport(bookReport)"));
 assert.ok(html.includes("!validGameBookReport(data?.gameBookReport)"));
});
