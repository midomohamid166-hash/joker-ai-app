"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { executeSpecialist } = require("../lib/joker-specialist-executors.js");

const task = "راجع الذكاء الاصطناعي: حلل المدخلات والسياق والذاكرة والتخطيط والأدوات وتعدد الوسائط وقياس الدقة وتقييم الإجابات.\nتفضيل المستخدم: الرد مختصر";
const files = {
  "src/ai/engine.js": [
    "export const systemInstruction = 'Joker assistant';",
    "export const promptContext = 'conversation context';",
    "export const availableTools = ['search_files','read_file','validate_plan'];",
    "export function runTool(name,args) { return {name,args}; }",
    "export const image_url = 'attachment';",
    "export const audio = 'audio metadata';",
    "export const video = 'video metadata';",
    "export const response_format = 'json_schema';",
    "export function evaluateAnswer(answer) { return assert(answer); }",
    "export const accuracy = 'source coverage';",
    "// الذكاء الاصطناعي المدخلات السياق التخطيط الأدوات تعدد الوسائط قياس الدقة تقييم الإجابات"
  ].join("\n"),
  "src/ai/memory.js": "// الذاكرة المحلية\nexport function retrieveMemory(memoryContext, query) { return memoryContext; }",
  "assets/brief.png": "image metadata only",
  "assets/voice.wav": "audio metadata only",
  "assets/demo.mp4": "video metadata only"
};

function run(input = {}) {
  return executeSpecialist("artificial-intelligence", task, {
    files, ...input
  });
}

test("AI specialist executes all ten distinct senses with evidence-backed results", () => {
  const result = run();
  assert.equal(result.agentId, "artificial-intelligence");
  assert.equal(result.status, "executed");
  assert.equal(result.senses.length, 10);
  assert.ok(result.senses.every(sense => sense.executed === true));
  assert.deepEqual(result.senses.map(sense => sense.name), [
    "فهم المدخلات", "تحليل السياق", "الاستدلال", "الذاكرة", "التخطيط",
    "استخدام الأدوات", "تعدد الوسائط", "التعلم", "قياس الدقة", "تقييم الإجابات"
  ]);
  const actuals = result.senses.map(sense => sense.actual);
  assert.match(actuals[0], /^intent:review;keywords:\d+;files:5$/);
  assert.equal(actuals[1], "selected:2;relevant:2");
  assert.equal(actuals[2], "claims:5;supported:5;unsupported:0");
  assert.equal(actuals[3], "hits:1;sources:1");
  assert.equal(actuals[4], "steps:4;dependencies:3");
  assert.equal(actuals[5], "executed:3;denied:0;results:3");
  assert.equal(actuals[6], "images:1;audio:1;video:1;metadata-only:true");
  assert.equal(actuals[7], "feedback:1;adapted:concise");
  assert.equal(actuals[8], "claims:5;supported:5;coverage:1.00");
  assert.equal(actuals[9], "score:7/7;passed:true");
  assert.equal(result.evidence.checks, 10);
  assert.equal(result.evidence.executed, 10);
  assert.equal(result.artifacts.modalities.contentAnalysis, false);
});

test("AI memory retrieval uses only supplied memory and matching workspace memory files", () => {
  const result = run({ memory: ["الذاكرة: الرد مختصر", { text: "الأدوات: استخدم الأدوات المسموحة" }] });
  assert.equal(result.artifacts.memory.sources.length, 1);
  assert.ok(result.artifacts.memory.hits.length >= 1);
  assert.ok(result.artifacts.memory.suppliedHits >= 1);
  assert.match(result.senses.find(s => s.name === "الذاكرة").actual, /^hits:3;sources:3$/);
});

test("AI tool use is allowlisted and refuses shell or network requests", () => {
  const result = run({ requestedTools: ["shell", "network", "search_files"] });
  const tools = result.artifacts.tools;
  assert.deepEqual(tools.executed, ["search_files", "read_file", "validate_plan"]);
  assert.deepEqual(tools.denied, ["shell", "network"]);
  assert.equal(result.senses.find(s => s.name === "استخدام الأدوات").actual, "executed:3;denied:2;results:3");
});

test("AI accuracy and answer evaluation fail closed when evidence is incomplete", () => {
  const limited = {
    "src/ai/engine.js": "export const systemInstruction = 'Joker';",
    "src/ai/memory.js": "export function retrieveMemory() {}"
  };
  const result = executeSpecialist("artificial-intelligence", "راجع الذكاء الاصطناعي والذاكرة والأدوات وتعدد الوسائط والتقييم", { files: limited });
  assert.equal(result.artifacts.accuracy.supported, 2);
  assert.equal(result.artifacts.accuracy.unsupported, 3);
  assert.equal(result.artifacts.accuracy.coverage, 0.4);
  assert.equal(result.artifacts.evaluation.passed, false);
  assert.equal(result.senses.find(s => s.name === "تقييم الإجابات").actual, "score:6/7;passed:false");
});

test("AI multimodal sense reports metadata classification without claiming image or audio understanding", () => {
  const result = run();
  assert.deepEqual(result.artifacts.modalities.counts, { images: 1, audio: 1, video: 1, text: 2 });
  assert.equal(result.artifacts.modalities.contentAnalysis, false);
  assert.match(result.senses.find(s => s.name === "تعدد الوسائط").actual, /metadata-only:true/);
});
test("AI specialist registry approval requires ten unit and workbench proofs", () => {
  require("../joker-sensory-registry.js");
  const registry = globalThis.JokerSensoryRegistry;
  const agent = registry.getAgent("artificial-intelligence");
  assert.equal(agent.senses.length, 10);
  assert.ok(agent.senses.every(sense =>
    sense.status === "verified" &&
    sense.evidence.includes("53153204160") &&
    sense.evidence.includes("53153203911") &&
    sense.evidence.includes("metadata-only")
  ));
  const all = registry.getData().agents.flatMap(item => item.senses);
  assert.equal(all.filter(sense => sense.status === "verified" && sense.evidence).length, 73);
  assert.equal(registry.getPendingEvidence().length, 10);
});
