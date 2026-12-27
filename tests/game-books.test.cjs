const test=require("node:test");
const assert=require("node:assert/strict");
const {requiredIds,load}=require("../joker-game-books");
test("platform game loads fixed references",async()=>{
 const result=await load("اصنع لعبة منصات ثنائية الأبعاد مع قفز وشخصيات",async id=>"content "+id);
 assert.deepEqual(result.report.required,["033","034","035","036","037","039","043"]);
 assert.deepEqual(result.report.read,result.report.required);
 assert.equal(result.report.mode,"library");
});
test("missing book is reported and blocks generation",async()=>{
 const result=await load("لعبة منصات",async id=>{if(id==="034")throw Error("missing");return "book "+id;});
 assert.deepEqual(result.report.missing,["034"]);
 assert.equal(result.report.mode,"blocked");
 assert.ok(!result.report.read.includes("034"));
});
test("3D multiplayer enemies pixel animation add their fixed IDs",()=>{
 const ids=requiredIds("3D multiplayer enemy AI pixel art animation");
 for(const id of ["033","034","038","039","040","041","043","044","045"])assert.ok(ids.includes(id),id);
});
test("empty books are missing",async()=>{
 const result=await load("game",async()=>" ");
 assert.deepEqual(result.report.missing,["033","034","039","043"]);
});
