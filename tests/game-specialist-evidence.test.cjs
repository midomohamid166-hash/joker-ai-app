const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("game specialist locates source evidence without claiming runtime validation",()=>{
 const result=executeSpecialist("game-development","Analyze the game", {files:{"game.js":"class DemoScene {\n gravity = 9;\n collision = true;\n pointerdown = true;\n}\n","notes.md":"level gravity collision"}});
 assert.deepEqual(result.artifacts.scenes,[{file:"game.js",line:1}]);
 assert.deepEqual(result.artifacts.physics,[{file:"game.js",line:2}]);
 assert.deepEqual(result.artifacts.collisions,[{file:"game.js",line:3}]);
 assert.deepEqual(result.artifacts.controls,[{file:"game.js",line:4}]);
 assert.equal(result.artifacts.execution,"static-inspection-only");
 assert.equal(result.senses.find(x=>x.name==="توازن اللعب").executed,false);
 assert.equal(result.senses.find(x=>x.name==="ذكاء الشخصيات").executed,false);
});
