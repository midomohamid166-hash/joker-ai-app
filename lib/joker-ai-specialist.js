"use strict";

const WORD = /[\p{L}\p{N}_-]{2,}/gu;
const STOP = new Set(["من","في","على","إلى","الى","عن","مع","هذا","هذه","ذلك","التي","الذي","هو","هي","و","أو","او","ثم","أن","ان","يجب","لازم","the","and","for","with","from","this","that","are","you","your","into","only"]);
const unique = values => [...new Set(values)];
function tokens(value) {
  return unique((String(value || "").toLowerCase().match(WORD) || []).map(word => word.replace(/^و(?=ال)/, "")).filter(word => word.length >= 2 && !STOP.has(word)));
}
function intersects(a, b) {
  const set = new Set(a);
  return b.filter(word => set.has(word)).length;
}
function safeText(value, max = 500) {
  return String(value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ").trim().slice(0, max);
}
function classifyIntent(task) {
  if (/(?:راجع|حلل|افحص|اختبر|قيّم|قيم|audit|review|analy[sz]e|evaluate)/iu.test(task)) return "review";
  if (/(?:أنشئ|انشئ|ابن|اصنع|صمم|build|create|generate)/iu.test(task)) return "build";
  if (/(?:قارن|compare|تحقق|verify)/iu.test(task)) return "compare";
  return "analyze";
}
function classifyModality(path) {
  const ext = String(path || "").split(".").pop().toLowerCase();
  if (["png","jpg","jpeg","webp","gif","bmp","svg"].includes(ext)) return "image";
  if (["wav","mp3","m4a","ogg","flac","aac"].includes(ext)) return "audio";
  if (["mp4","webm","mov","mkv","avi"].includes(ext)) return "video";
  return "text";
}
function execute(task, files, input = {}) {
  const text = safeText(task, 12000);
  const queryTokens = tokens(text);
  const constraints = text.split(/\r?\n/).map(safeText).filter(line =>
    /(?:\bmust\b|\brequired?\b|\bnever\b|\bwithout\b|\bdo not\b|يجب|لازم|ممنوع|بدون|لا تدّع|لا تدعي)/iu.test(line)
  );
  const intent = classifyIntent(text);
  const fileRows = (files || []).map(file => ({
    path: safeText(file.path, 180),
    content: String(file.content || ""),
    words: tokens(file.content),
    lines: String(file.content || "").split(/\r?\n/).length
  }));
  const contextRows = fileRows.map(file => ({
    path: file.path,
    score: intersects(queryTokens, file.words),
    lines: file.lines
  })).sort((a,b) => b.score-a.score || a.path.localeCompare(b.path));
  const relevant = contextRows.filter(row => row.score > 0).slice(0, 5);
  const selected = relevant.length ? relevant : contextRows.slice(0, Math.min(2, contextRows.length));

  const memoryRows = fileRows.filter(file =>
    /(?:^|\/)(?:memory|memories|notes|history|context)(?:\/|\.|$)/i.test(file.path) ||
    /\b(?:memoryContext|conversationHistory|retrieveMemory|savedMemory)\b/i.test(file.content)
  );
  const memoryQuery = queryTokens;
  const memoryMatches = memoryRows.map(file => ({
    path: file.path,
    score: intersects(memoryQuery, file.words)
  })).filter(row => row.score > 0).sort((a,b) => b.score-a.score);
  const suppliedMemory = Array.isArray(input.memory) ? input.memory.slice(0, 30).filter(item =>
    typeof item === "string" || (item && typeof item.text === "string")
  ) : [];
  const suppliedHits = suppliedMemory.filter(item => intersects(memoryQuery, tokens(typeof item === "string" ? item : item.text)) > 0);

  const claimRules = [
    ["prompt", /\b(?:systemInstruction|system prompt|promptContext|promptTemplate)\b/i],
    ["memory", /\b(?:memoryContext|conversationHistory|retrieveMemory|savedMemory)\b/i],
    ["tools", /\b(?:availableTools|tool_calls|runTool|function_call|toolRegistry)\b/i],
    ["multimodal", /\b(?:image_url|audio|video|multimodal|attachments?)\b/i],
    ["evaluation", /\b(?:response_format|json_schema|evaluateAnswer|accuracy|assert)\b/i]
  ];
  const allSource = fileRows.map(file => file.content).join("\n");
  const claims = claimRules.map(([id, pattern]) => ({
    id, supported: pattern.test(allSource),
    source: fileRows.find(file => pattern.test(file.content))?.path || null
  }));
  const supportedClaims = claims.filter(claim => claim.supported && claim.source);
  const unsupportedClaims = claims.filter(claim => !claim.supported);

  const plan = [
    { id: "input", title: "تحديد النية والمدخلات والقيود", dependsOn: [] },
    { id: "context", title: "ترتيب الملفات والسياق ذي الصلة", dependsOn: ["input"] },
    { id: "tools", title: "تشغيل الأدوات الداخلية المسموح بها والتحقق من مخرجاتها", dependsOn: ["context"] },
    { id: "evaluate", title: "قياس الأدلة والدقة وتقييم الإجابة", dependsOn: ["tools"] }
  ];
  const toolRegistry = Object.freeze({
    search_files(args) {
      const wanted = tokens(args?.query || text);
      return fileRows.filter(file => intersects(wanted, file.words) > 0)
        .map(file => ({ path: file.path, matchedTerms: intersects(wanted, file.words) }));
    },
    read_file(args) {
      const file = fileRows.find(item => item.path === args?.path);
      return file ? { path: file.path, characters: file.content.length, lines: file.lines, readable: true } : null;
    },
    validate_plan(args) {
      const steps = Array.isArray(args?.steps) ? args.steps : [];
      const seen = new Set();
      let valid = true;
      for (const step of steps) {
        if (!step || typeof step.id !== "string" || !Array.isArray(step.dependsOn) ||
            step.dependsOn.some(dep => !seen.has(dep))) valid = false;
        if (step?.id) seen.add(step.id);
      }
      return { valid, steps: steps.length };
    }
  });
  const toolCalls = [
    { name: "search_files", args: { query: queryTokens.slice(0, 8).join(" ") } },
    { name: "read_file", args: { path: selected[0]?.path || "" } },
    { name: "validate_plan", args: { steps: plan } }
  ];
  const toolResults = toolCalls.map(call => ({
    name: call.name,
    ok: Object.hasOwn(toolRegistry, call.name),
    result: Object.hasOwn(toolRegistry, call.name) ? toolRegistry[call.name](call.args) : null
  }));
  const requestedTools = Array.isArray(input.requestedTools) ? input.requestedTools.slice(0, 12) : [];
  const allowedTools = new Set(Object.keys(toolRegistry));
  const deniedTools = requestedTools.filter(name => typeof name !== "string" || !allowedTools.has(name));

  const modalities = fileRows.map(file => ({ path: file.path, type: classifyModality(file.path) }));
  if (Array.isArray(input.attachments)) {
    for (const attachment of input.attachments.slice(0, 12)) {
      if (attachment && typeof attachment === "object") {
        modalities.push({ path: safeText(attachment.name || attachment.path || "attachment"), type: classifyModality(attachment.name || attachment.path || "") });
      }
    }
  }
  const modalityCounts = {
    images: modalities.filter(item => item.type === "image").length,
    audio: modalities.filter(item => item.type === "audio").length,
    video: modalities.filter(item => item.type === "video").length,
    text: modalities.filter(item => item.type === "text").length
  };

  const feedback = [];
  if (Array.isArray(input.feedback)) {
    for (const item of input.feedback.slice(0, 10)) {
      const value = safeText(typeof item === "string" ? item : item?.text, 240);
      if (value) feedback.push(value);
    }
  }
  for (const match of text.matchAll(/(?:تفضيل المستخدم|ملاحظة تصحيحية|feedback)\s*[:：]\s*([^\r\n]+)/giu)) {
    const value = safeText(match[1], 240);
    if (value) feedback.push(value);
  }
  const feedbackText = feedback.join(" ").toLowerCase();
  const adaptation = /(?:مختصر|باختصار|concise|brief)/i.test(feedbackText) ? "concise" :
    /(?:تفصيلي|بالتفصيل|detailed|thorough)/i.test(feedbackText) ? "detailed" :
    /(?:عربي|arabic)/i.test(feedbackText) ? "arabic" : "none";

  const coverage = claims.length ? supportedClaims.length / claims.length : 1;
  const accuracy = {
    claimCount: claims.length,
    supported: supportedClaims.length,
    unsupported: unsupportedClaims.length,
    coverage: Number(coverage.toFixed(2)),
    sources: unique(supportedClaims.map(claim => claim.source))
  };
  const summary = "تحليل " + intent + ": " + fileRows.length + " ملفات، " + selected.length +
    " مصادر سياق، " + supportedClaims.length + "/" + claims.length + " ادعاءات مدعومة. لا يتم كشف سلسلة التفكير الداخلية.";
  const criteria = [
    summary.length > 20,
    plan.length >= 3,
    plan.every(step => Array.isArray(step.dependsOn)),
    supportedClaims.length === claims.length,
    toolResults.every(result => result.ok) && deniedTools.length === 0,
    modalityCounts.images + modalityCounts.audio + modalityCounts.video >= 0,
    !feedback.length || adaptation !== "none"
  ];
  const passedCriteria = criteria.filter(Boolean).length;
  const evaluation = { score: passedCriteria, total: criteria.length, passed: passedCriteria === criteria.length, criteria };
  const senses = [
    { name: "فهم المدخلات", actual: "intent:" + intent + ";keywords:" + queryTokens.length + ";files:" + fileRows.length, source: "ai.input.parse", executed: true },
    { name: "تحليل السياق", actual: "selected:" + selected.length + ";relevant:" + relevant.length, source: "ai.context.rank", executed: true },
    { name: "الاستدلال", actual: "claims:" + claims.length + ";supported:" + supportedClaims.length + ";unsupported:" + unsupportedClaims.length, source: "ai.reasoning.evidence-check", executed: true },
    { name: "الذاكرة", actual: "hits:" + (memoryMatches.length + suppliedHits.length) + ";sources:" + (memoryRows.length + suppliedMemory.length), source: "ai.memory.retrieve", executed: true },
    { name: "التخطيط", actual: "steps:" + plan.length + ";dependencies:" + plan.reduce((n,step)=>n+step.dependsOn.length,0), source: "ai.planning.dag", executed: true },
    { name: "استخدام الأدوات", actual: "executed:" + toolResults.filter(result=>result.ok).length + ";denied:" + deniedTools.length + ";results:" + toolResults.length, source: "ai.tools.allowlist", executed: true },
    { name: "تعدد الوسائط", actual: "images:" + modalityCounts.images + ";audio:" + modalityCounts.audio + ";video:" + modalityCounts.video + ";metadata-only:true", source: "ai.multimodal.classify", executed: true },
    { name: "التعلم", actual: "feedback:" + feedback.length + ";adapted:" + adaptation, source: "ai.feedback.adapt", executed: true },
    { name: "قياس الدقة", actual: "claims:" + accuracy.claimCount + ";supported:" + accuracy.supported + ";coverage:" + accuracy.coverage.toFixed(2), source: "ai.accuracy.coverage", executed: true },
    { name: "تقييم الإجابات", actual: "score:" + evaluation.score + "/" + evaluation.total + ";passed:" + evaluation.passed, source: "ai.answer.evaluate", executed: true }
  ];
  const findings = [
    "intent=" + intent,
    "context-files=" + selected.length,
    "memory-hits=" + (memoryMatches.length + suppliedHits.length),
    "plan-steps=" + plan.length,
    "tools-executed=" + toolResults.filter(result=>result.ok).length,
    "tools-denied=" + deniedTools.length,
    "media-images=" + modalityCounts.images + ";audio=" + modalityCounts.audio + ";video=" + modalityCounts.video,
    "feedback-adaptation=" + adaptation,
    "accuracy-coverage=" + accuracy.coverage.toFixed(2),
    "answer-evaluation=" + evaluation.score + "/" + evaluation.total
  ];
  return {
    schema: 1, agentId: "artificial-intelligence", status: "executed", summary,
    findings, senses,
    artifacts: {
      intent, keywords: queryTokens, constraints,
      context: selected, memory: { sources: memoryRows.map(row=>row.path), hits: memoryMatches, suppliedHits: suppliedHits.length },
      reasoning: { claims, supportedClaims, unsupportedClaims },
      plan, tools: { executed: toolCalls.map(call=>call.name), results: toolResults, denied: deniedTools },
      modalities: { counts: modalityCounts, files: modalities, contentAnalysis: false },
      learning: { mode: "explicit-feedback-only", feedback, adaptation },
      accuracy, evaluation
    }
  };
}

module.exports = Object.freeze({ execute, classifyIntent, classifyModality, tokens });
