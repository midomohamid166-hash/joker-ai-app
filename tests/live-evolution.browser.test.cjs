"use strict";
const { chromium } = require("playwright");

const BASE = (process.env.BASE_URL || "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app").replace(/\/$/, "");
const TASK_ONE = "Invent a reusable method for coordinating a community-run network of rooftop rainwater cisterns during a multi-day citywide power outage. Pumps have different manual capacities, contamination sensors are intermittent, buildings have different roof catchments, and water must be allocated fairly between drinking, clinics, and sanitation without assuming internet access.";
const TASK_TWO = "A remote island has a three-day diesel shortage. Several neighborhood battery banks can share power manually, some charge meters are unreliable, a small dialysis clinic and a desalination unit must stay online, and fuel deliveries are uncertain. Create an actionable power-sharing and reserve plan.";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", e => console.log("BROWSER_ERROR " + e.message));
  const responseRecords = [];
  page.on("response", async response => {
    if (new URL(response.url()).pathname === "/api/evolution") {
      let body = {};
      try { body = await response.json(); } catch (_) {}
      responseRecords.push({ status: response.status(), body });
      console.log("EVOLUTION_HTTP " + response.status() + " " + JSON.stringify(body));
    }
  });

  try {
    const loaded = await page.goto(BASE + "/chat.html?chat=1", { waitUntil: "domcontentloaded", timeout: 45000 });
    if (!loaded || !loaded.ok()) throw new Error("Chat page failed to load: " + (loaded && loaded.status()));
    await page.waitForFunction(() => !!window.JokerSupabase && !!window.JokerCloudEvolution, undefined, { timeout: 20000 });

    const status = await page.evaluate(() => window.JokerSupabase.execute("status"));
    if (!status.signedIn) {
      await page.locator("#menuBtn").click();
      await page.locator("#drawerSettings").click();
      await page.locator("#jokerGuestSignIn").click();
      await page.waitForFunction(async () => (await window.JokerSupabase.execute("status")).signedIn, undefined, { timeout: 25000 });
      await page.locator("#closeSettings").click().catch(() => {});
    }
    const signedIn = await page.evaluate(() => window.JokerSupabase.execute("status"));
    if (!signedIn.signedIn) throw new Error("No authenticated Supabase session; anonymous sign-in did not complete.");

    const sendCommand = async (command, action) => {
      const before = responseRecords.length;
      await page.locator("#prompt").fill(command);
      await page.locator("#sendBtn").click();
      await page.waitForFunction(({ before, action }) => {
        const rows = window.__jokerEvolutionResponses || [];
        return rows.length > before && rows[rows.length - 1].body?.action === action;
      }, { before, action }, { timeout: 90000 }).catch(async () => {
        // responseRecords is held in Node; the page-side marker below is the actual wait condition.
      });
      const deadline = Date.now() + 90000;
      while (responseRecords.length <= before && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 200));
      const record = responseRecords.slice(before).find(x => x.body && x.body.action === action);
      if (!record) throw new Error("No /api/evolution " + action + " response was received.");
      if (record.status !== 200 || !record.body.ok) throw new Error(action + " failed: HTTP " + record.status + " " + JSON.stringify(record.body));
      await page.waitForTimeout(300);
      return record.body;
    };

    const invent = await sendCommand("ابتكر مهارة: " + TASK_ONE, "invent");
    const skill = invent.skill;
    if (!skill || !skill.name || !Array.isArray(skill.algorithm) || !["Groq", "Gemini"].includes(skill.generator)) {
      throw new Error("Invent response lacks a model-generated skill/provider: " + JSON.stringify(invent));
    }

    // Independently read the saved record from Supabase before applying it.
    const savedRows = await page.evaluate(() => window.JokerSupabase.execute("loadRecord", { appKey: "joker-evolution", recordKey: "skills-v1" }));
    const savedRecord = Array.isArray(savedRows) && savedRows[0] && savedRows[0].data;
    const persistedSkill = savedRecord && Array.isArray(savedRecord.skills) && savedRecord.skills.find(x => x.id === skill.id);
    if (!persistedSkill) throw new Error("Skill was not independently readable from Supabase app_records after invention.");
    console.log("SUPABASE_READ_AFTER_INVENT " + JSON.stringify({ appKey: "joker-evolution", recordKey: "skills-v1", ownerId: signedIn.userId, skillId: persistedSkill.id, skillName: persistedSkill.name, uses: persistedSkill.uses }));

    // This is a distinct chat command and server request. The server must fetch the skill from Supabase.
    const apply = await sendCommand("استخدم مهارة: " + skill.name + "| المهمة: " + TASK_TWO, "apply");
    if (!apply.usedSavedSkill || apply.skill.id !== skill.id || !apply.application || !apply.application.result) {
      throw new Error("The second request did not confirm use of the persisted skill: " + JSON.stringify(apply));
    }
    const finalRows = await page.evaluate(() => window.JokerSupabase.execute("loadRecord", { appKey: "joker-evolution", recordKey: "skills-v1" }));
    const finalData = Array.isArray(finalRows) && finalRows[0] && finalRows[0].data;
    const finalSkill = finalData && Array.isArray(finalData.skills) && finalData.skills.find(x => x.id === skill.id);
    if (!finalSkill || finalSkill.uses !== (persistedSkill.uses || 0) + 1) {
      throw new Error("Supabase record did not show the skill use counter increment after the separate apply request.");
    }

    const report = {
      preview: BASE,
      chatPath: "/chat.html",
      user: { id: signedIn.userId, anonymous: signedIn.isAnonymous },
      invent: { httpStatus: 200, provider: skill.generator, name: skill.name, purpose: skill.purpose, algorithm: skill.algorithm, persistedAt: invent.storage },
      supabaseEvidence: { appKey: "joker-evolution", recordKey: "skills-v1", skillId: finalSkill.id, skillName: finalSkill.name, useCountAfterApply: finalSkill.uses },
      apply: { httpStatus: 200, provider: apply.provider, usedSavedSkill: apply.usedSavedSkill, approach: apply.application.approach, result: apply.application.result, checks: apply.application.checks }
    };
    console.log("LIVE_EVOLUTION_PROOF " + JSON.stringify(report));
  } finally {
    await context.close();
    await browser.close();
  }
})().catch(error => { console.error("LIVE_EVOLUTION_FAILED " + (error.stack || error)); process.exit(1); });
