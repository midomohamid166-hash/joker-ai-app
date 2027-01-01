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
const expected1=["matches:3","markers:5","matches:3","matches:1","markers:1","handlers:2","calls:2","matches:5","matches:3","matches:2"];
const names=["رؤية المشهد","قراءة المستويات","الحركة","الفيزياء","التصادم","التحكم","الصوت","ذكاء الشخصيات","توازن اللعب","جودة اللعبة"];
for(let i=0;i<10;i++)test("game sense "+(i+1)+" — "+names[i]+" returns a concrete result",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"game-development");
 assert.equal(out.senses.length,10);
 assert.equal(out.senses[i].name,names[i]);
 assert.equal(out.senses[i].actual,expected1[i]);
 assert.equal(out.senses[i].executed,true);
 assert.ok(out.senses[i].source);
});
test("second compound game audit verifies present and missing systems across all ten senses",()=>{
 const out=run(task2,files2);
 assert.deepEqual(out.senses.map(s=>s.actual),["matches:2","markers:2","matches:1","matches:0","markers:0","handlers:0","calls:0","matches:0","matches:1","matches:0"]);
 assert.equal(out.artifacts.scenes,2);
 assert.equal(out.artifacts.physics,0);
 assert.equal(out.artifacts.controls,0);
 assert.equal(out.artifacts.audio,0);
 assert.equal(out.artifacts.levels,2);
});
test("game specialist registry records all ten mobile workbench proofs",()=>{
 require("../joker-sensory-registry.js");
 const agent=globalThis.JokerSensoryRegistry.getAgent("game-development");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="verified"&&s.evidence.includes("53144586309")&&s.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
});
