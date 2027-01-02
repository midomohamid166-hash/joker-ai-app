"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { execute, parseCSV, correlation } = require("../../lib/joker-data-analysis.js");

test("parses quoted CSV fields, escaped quotes, and CRLF rows", () => {
  assert.deepEqual(parseCSV('name,note\r\nA,"hello, world"\r\nB,"say ""yes"""\r\n'), [
    ["name", "note"], ["A", "hello, world"], ["B", 'say "yes"']
  ]);
});

test("executes ten data-analysis functions with verifiable statistics and relationships", () => {
  const csv = "day,sales,cost\n1,10,2\n2,20,4\n3,30,6\n4,40,8\n";
  const result = execute("analyze sales trend", [], { csv });
  assert.equal(result.agentId, "data-analysis");
  assert.equal(result.senses.length, 10);
  assert.ok(result.senses.every(sense => sense.executed));
  assert.equal(result.artifacts.rowCount, 4);
  assert.equal(result.artifacts.columns[1].mean, 25);
  assert.equal(result.artifacts.columns[1].median, 25);
  assert.equal(result.artifacts.relations.find(pair => pair.a === "sales" && pair.b === "cost").r, 1);
  assert.equal(result.artifacts.quality.passed, true);
  assert.equal(result.artifacts.visualization[1].points.length, 4);
});

test("detects malformed rows, duplicate headers, and unclosed quotes", () => {
  assert.throws(() => execute("analyze", [], { csv: "x,x\n1,2\n" }), /Duplicate CSV headers/);
  assert.throws(() => execute("analyze", [], { csv: "x,y\n1\n" }), /Inconsistent CSV row width/);
  assert.throws(() => parseCSV('x,y\n1,"open\n'), /Unclosed CSV quote/);
});

test("matches analytical memory and returns finite correlation only for valid pairs", () => {
  const result = execute("compare sales trend", [], {
    csv: "sales,cost\n10,2\n20,4\n30,6\n",
    memory: ["sales trend was positive", "unrelated note"]
  });
  assert.deepEqual(result.artifacts.memory.hits, ["sales trend was positive"]);
  assert.equal(correlation([1, null, 3], [2, 4, 6]), 1);
  assert.equal(correlation([1, 1], [2, 3]), null);
});
