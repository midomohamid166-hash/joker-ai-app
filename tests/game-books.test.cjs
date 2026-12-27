const test=require("node:test");
const assert=require("node:assert/strict");
const {requiredIds,load}=require("../joker-game-books");
test("platform game loads fixed references",async()=>{
 const result=await load("اصنع لعبة منصات ثنائية الأبعاد مع قفز وشخصيات",async id=>"content "+id);
 assert.deepEqual(result.report.required,["033","034","035","036","037","039","043"]);
 assert.deepEqual(result.report.read,result.report.required);
 assert.equal(result.report.mode,"library");
});
test("large multi-stage jump game requires physics book",async()=>{
 const result=await load("مغامرة كبيرة متعددة المراحل فيها حركة وقفز وتحكم لمس",async id=>"content "+id);
 assert.deepEqual(result.report.required,["033","034","036","039","043"]);
 assert.deepEqual(result.report.read,result.report.required);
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

test("explicit exclusions do not load unwanted books",()=>{
 const ids=requiredIds("لعبة بدون أعداء وبدون لعب جماعي");
 assert.ok(!ids.includes("041")); assert.ok(!ids.includes("040"));
 const mixed=requiredIds("لعبة 3D بدون 2D");
 assert.ok(mixed.includes("038")); assert.ok(!mixed.includes("037"));
});
test("positive features survive an exclusion in another clause",()=>{
 const ids=requiredIds("3D without enemies but multiplayer");
 assert.ok(ids.includes("038")); assert.ok(ids.includes("040")); assert.ok(!ids.includes("041"));
});

test("a narrative puzzle game without physics does not require book 036",async()=>{
 const result=await load("لعبة ألغاز قصصية بالتناوب واختيار الحوار دون قفز أو تصادم أو جاذبية",async id=>"book "+id);
 assert.ok(!result.report.required.includes("036"));
 assert.equal(result.report.mode,"library");
});
test("a platform adventure with jumping and collisions requires book 036",async()=>{
 const result=await load("لعبة مغامرات منصات فيها قفز وتصادم وجاذبية",async id=>"book "+id);
 assert.ok(result.report.required.includes("036"));
 assert.equal(result.report.mode,"library");
});
test("actual library files load with section headings for a real game brief",async()=>{
 const {loadFromDisk}=require("../joker-game-books");
 const result=await loadFromDisk("مغامرة مراحل مع حركة وقفز وتحكم لمس");
 assert.equal(result.report.mode,"library");
 assert.equal(result.report.missing.length,0);
 assert.ok(result.report.required.includes("036"));
 assert.deepEqual(result.report.read,result.report.required);
});
