"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const executors=require("../lib/joker-specialist-executors.js");
const task1="طوّر لعبة منصات ثنائية الأبعاد بمحرك Phaser، أضف مشهدًا ومستوى أولًا، حركة لاعب وقفزًا، فيزياء وتصادمًا، تحكم لوحة المفاتيح واللمس، مؤثرات صوتية، عدوًا ذكيًا ونظام نقاط وصحة وصعوبة متدرجة.";
const files1={
 "src/scenes/LevelOneScene.js":`export class LevelOneScene extends Phaser.Scene {
 create() {
  this.add.sprite(0, 0, "hero");
  this.physics.add.collider(player, enemy);
  this.input.keyboard.on("keydown", jump);
  this.input.on("pointerdown", move);
  this.sound.add("jump").play();
  player.velocity = 10;
  player.animation = "run";
  enemy.ai = true;
  enemy.behavior = "patrol";
  player.score = 0;
  player.health = 3;
  player.damage = 1;
  this.level = "level-1";
 }
}`,
 "src/game/LevelManager.js":"export const stage = 1; export const world2 = {};",
 "tests/game.test.js":"test('collision',()=>assert.equal(true,true));"
};
const task2="راجع لعبة موجودة فيها مشهد واحد ومستوى غير مكتمل وحركة متقطعة وتصادم مفقود وتحكم محدود وصوت مفقود وعدو بلا سلوك وتوازن نقاط غير مضبوط، وجهز إصلاحات.";
const files2={
 "src/game/OldScene.js":`class OldScene {
 create() {
  this.add.sprite(0,0,"hero");
  player.move = "slow";
  this.level = "level-0";
 }
}`,
 "src/game/score.js":"export const score = 0;",
 "README.md":"# Legacy game"
};
function run(task,files){return executors.executeSpecialist("game-development",task,{files});}
const names=["قراءة المستويات","الحركة والفيزياء","التصادم","التحكم","الصوت","رؤية المشهد","ذكاء الشخصيات","توازن اللعب","جودة اللعبة","فحص الجودة"];
test("game source audit locates evidence and separates runtime checks",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"game-development");
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.execution,"static-inspection-only");
 for(const key of ["scenes","levels","physics","collisions","controls","audio","tests"]) assert.ok(out.artifacts[key].length>0,key);
 for(const name of ["ذكاء الشخصيات","توازن اللعب"]) assert.equal(out.senses.find(s=>s.name===name).executed,false);
});
test("legacy game audit identifies missing source evidence",()=>{
 const out=run(task2,files2);
 assert.ok(out.artifacts.scenes.length>0);
 for(const key of ["physics","collisions","controls","audio"]) assert.equal(out.artifacts[key].length,0,key);
 assert.equal(out.artifacts.execution,"static-inspection-only");
});
test("game specialist registry records all ten mobile workbench proofs",()=>{
 require("../joker-sensory-registry.js");
 const agent=globalThis.JokerSensoryRegistry.getAgent("game-development");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="verified"&&s.evidence.includes("53144586309")&&s.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
});
