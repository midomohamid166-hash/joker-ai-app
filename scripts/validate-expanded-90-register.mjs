#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const planPath = path.join(root, "docs/expanded-90-senses-plan.json");
const registerPath = path.join(root, "evidence/expanded-90-source-register.json");
const required = [
  "senseId", "agentId", "agentName", "senseName", "sourceDocument",
  "sourceLineOrSection", "relationshipToOfficial250", "duplicateOfOfficialSenseId",
  "operation", "input", "output", "positiveTest", "negativeTest"
];
const contamination = [
  "يُرجى استخدام الرمز البرمجي بحذر.",
  "يرجى استخدام الرمز البرمجي بحذر."
];
const errors = [];
const warnings = [];

function readJson(file) {
  const raw = fs.readFileSync(file, "utf8");
  for (const phrase of contamination) {
    if (raw.includes(phrase)) errors.push(`${path.relative(root, file)}: contamination phrase found: ${phrase}`);
  }
  try { return JSON.parse(raw); }
  catch (error) {
    errors.push(`${path.relative(root, file)}: invalid JSON: ${error.message}`);
    return null;
  }
}
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

const plan = readJson(planPath);
const register = readJson(registerPath);
if (!plan || !register) {
  console.error("VALIDATION_FAILED");
  process.exit(1);
}
if (plan.scope?.firstIndex !== 251 || plan.scope?.lastIndex !== 340 || plan.scope?.total !== 90) {
  errors.push("Plan scope must be exactly 251-340 (90 senses).");
}
if (!Array.isArray(plan.senses) || plan.senses.length !== 90) {
  errors.push("Plan must contain exactly 90 senses.");
}
if (register.expectedCount !== 90 || !Array.isArray(register.items) || register.items.length !== 90) {
  errors.push("Register must contain exactly 90 items.");
}
if (register.branch !== "batch/joker-matrix-five-groups") {
  errors.push("Register branch does not match the authorized draft branch.");
}
if (register.executionPolicy?.official250CountImpact !== 0) {
  errors.push("Official 250 count impact must remain zero.");
}
if (register.executionPolicy?.status !== "designed_not_built") {
  errors.push("All expanded senses must remain designed_not_built.");
}
if (register.executionPolicy?.totalRequiredCases !== 180) {
  errors.push("Expected exactly 180 acceptance/rejection cases.");
}

const planByIndex = new Map((plan.senses || []).map(s => [s.index, s]));
const seenIds = new Set();
const seenIndexes = new Set();
for (const item of register.items || []) {
  const index = item.index;
  if (!Number.isInteger(index) || index < 251 || index > 340) {
    errors.push(`Invalid index: ${index}`);
    continue;
  }
  if (seenIndexes.has(index)) errors.push(`Duplicate index: ${index}`);
  seenIndexes.add(index);
  if (!nonEmpty(item.senseId)) errors.push(`Missing senseId at index ${index}`);
  else if (seenIds.has(item.senseId)) errors.push(`Duplicate senseId: ${item.senseId}`);
  else seenIds.add(item.senseId);

  const canonical = planByIndex.get(index);
  if (!canonical) {
    errors.push(`Index ${index} does not exist in canonical plan.`);
    continue;
  }
  const comparisons = [
    ["senseId", canonical.senseId],
    ["agentId", canonical.agentId],
    ["agentName", canonical.agentName],
    ["senseName", canonical.senseName]
  ];
  for (const [field, expected] of comparisons) {
    if (item[field] !== expected) errors.push(`Index ${index}: ${field} mismatch.`);
  }
  for (const field of required) {
    if (!(field in item)) errors.push(`Index ${index}: missing ${field}.`);
  }
  if (item.sourceDocument !== "docs/expanded-90-senses-plan.json") {
    errors.push(`Index ${index}: incorrect sourceDocument.`);
  }
  if (item.relationshipToOfficial250 !== "strictly_isolated_expansion_outside_250") {
    errors.push(`Index ${index}: official-250 isolation marker mismatch.`);
  }
  if (item.duplicateOfOfficialSenseId !== null) {
    errors.push(`Index ${index}: duplicateOfOfficialSenseId must be null unless independently proven otherwise.`);
  }
  if (item.status !== "designed_not_built" || item.implementationStatus !== "not_implemented") {
    errors.push(`Index ${index}: implementation/status freeze violated.`);
  }

  for (const field of ["operation", "positiveTest", "negativeTest"]) {
    if (!nonEmpty(item[field])) errors.push(`Index ${index}: missing/empty contract ${field}.`);
  }
  if (!isObject(item.input)) errors.push(`Index ${index}: input must be an object.`);
  if (!isObject(item.output)) errors.push(`Index ${index}: output must be an object.`);
  if (nonEmpty(item.negativeTest) && !/(يرفض|رفض|مرفوض|false|INVALID|invalid|error|throw|reject)/i.test(item.negativeTest)) {
    errors.push(`Index ${index}: negativeTest has no recognizable rejection/result assertion.`);
  }
}
for (let index = 251; index <= 340; index++) {
  if (!seenIndexes.has(index)) errors.push(`Missing index: ${index}`);
}
if (seenIds.size !== 90) errors.push(`Expected 90 unique senseIds, found ${seenIds.size}.`);
if (register.itemCount !== register.items.length) errors.push("itemCount does not match items.length.");
if (register.items.some(item => item.agentId === "studio" || item.agentId === "cartoon" ||
    /studio|cartoon/i.test(item.senseId || ""))) {
  errors.push("Studio/Cartoon must remain excluded.");
}
if (register.status !== "validated") {
  warnings.push(`Register status is '${register.status}', not 'validated'.`);
}
if (errors.length) {
  console.error(JSON.stringify({ status: "failed", errorCount: errors.length, warningCount: warnings.length, errors, warnings }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({
  status: "passed",
  count: register.items.length,
  uniqueIds: seenIds.size,
  range: "251-340",
  canonicalIdentityMatch: true,
  jsonParse: true,
  contractFieldsPresent: true,
  warnings
}, null, 2));
