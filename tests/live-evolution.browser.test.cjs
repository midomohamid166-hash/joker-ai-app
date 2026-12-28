"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const BASE = (process.env.BASE_URL || "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app").replace(/\/$/, "");
const TASK = "Invent a reusable method for coordinating a community-run network of rooftop rainwater cisterns during a multi-day citywide power outage.";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const evolutionRequests = [];
  let passwordPromptSeen = false;
  page.on("pageerror", error => console.log("BROWSER_ERROR " + error.message));
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/api/evolution") evolutionRequests.push(request.method());
  });
  page.on("dialog", async dialog => {
    if (dialog.type() === "prompt") passwordPromptSeen = true;
    await dialog.dismiss();
  });

  try {
    const loaded = await page.goto(BASE + "/chat.html?chat=1", { waitUntil: "domcontentloaded", timeout: 45000 });
    if (!loaded || !loaded.ok()) throw new Error("Chat page failed to load: " + (loaded && loaded.status()));
    await page.waitForFunction(() => !!window.JokerSupabase && !!window.JokerCloudEvolution, undefined, { timeout: 20000 });

    let status = await page.evaluate(() => window.JokerSupabase.execute("status"));
    if (!status.signedIn) {
      const login = await page.evaluate(async () => {
        try {
          await window.JokerSupabase.execute("signInAnonymously");
          return await window.JokerSupabase.execute("status");
        } catch (error) {
          return { error: error.message || String(error) };
        }
      });
      if (login.error) throw new Error("Supabase anonymous login failed: " + login.error);
      status = login;
    }
    if (!status.signedIn || !status.isAnonymous) throw new Error("This security test must run as a non-owner anonymous user.");

    const beforeRows = await page.evaluate(() => window.JokerSupabase.execute("loadRecord", {
      appKey: "joker-evolution", recordKey: "skills-v1"
    }));
    const requestCountBeforeUi = evolutionRequests.length;
    const uiResult = await page.evaluate(async task => {
      try {
        await window.JokerCloudEvolution.invent(task);
        return { resolved: true };
      } catch (error) {
        return { resolved: false, message: error.message || String(error) };
      }
    }, TASK);

    if (!passwordPromptSeen) throw new Error("Owner password confirmation prompt was not shown.");
    if (uiResult.resolved || !/إلغاء تأكيد كلمة المرور/.test(uiResult.message || "")) {
      throw new Error("Dismissing owner confirmation did not cancel skill invention: " + JSON.stringify(uiResult));
    }
    if (evolutionRequests.length !== requestCountBeforeUi) {
      throw new Error("Client sent an evolution request before owner password confirmation.");
    }

    const auth = await page.evaluate(() => window.JokerSupabase.execute("getAuthContext"));
    if (!auth || !auth.accessToken) throw new Error("Anonymous Supabase access token was unavailable for server-side authorization test.");
    const denied = await page.evaluate(async accessToken => {
      const response = await fetch("/api/evolution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invent", task: "رفض إنشاء مهارة لمستخدم غير المالك.", accessToken })
      });
      return { status: response.status, body: await response.json().catch(() => ({})) };
    }, auth.accessToken);

    if (evolutionRequests.length !== requestCountBeforeUi + 1) {
      throw new Error("Unexpected number of evolution requests after the direct anonymous authorization probe.");
    }
    if (denied.body.skill || denied.body.providers?.length) {
      throw new Error("Server attempted model generation for a non-owner request.");
    }

    const afterRows = await page.evaluate(() => window.JokerSupabase.execute("loadRecord", {
      appKey: "joker-evolution", recordKey: "skills-v1"
    }));
    if (JSON.stringify(beforeRows || []) !== JSON.stringify(afterRows || [])) {
      throw new Error("Non-owner request changed the Supabase evolution record.");
    }

    if (denied.status === 403 && denied.body.code === "OWNER_ONLY" && denied.body.ok === false) {
      console.log("LIVE_EVOLUTION_SECURITY_PROOF " + JSON.stringify({
        preview: BASE,
        uiPasswordPrompt: "shown-and-dismissed",
        clientRequestBeforeConfirmation: false,
        anonymousApiStatus: denied.status,
        anonymousApiCode: denied.body.code,
        modelGenerationForNonOwner: false,
        supabaseRecordChanged: false
      }));
      return;
    }

    if (denied.status === 503 && ["SUPABASE_SERVER_CONFIG_MISSING", "OWNER_AUTH_NOT_CONFIGURED"].includes(denied.body.code)) {
      console.log("LIVE_EVOLUTION_BLOCKED " + JSON.stringify({
        preview: BASE,
        reason: denied.body.code,
        uiPasswordPrompt: "shown-and-dismissed",
        clientRequestBeforeConfirmation: false,
        modelGenerationForNonOwner: false,
        supabaseRecordChanged: false
      }));
      return;
    }

    throw new Error("Unexpected owner gate response: HTTP " + denied.status + " " + JSON.stringify(denied.body));
  } finally {
    await context.close();
    await browser.close();
  }
})().catch(error => {
  console.error("LIVE_EVOLUTION_SECURITY_FAILED " + (error.stack || error));
  process.exit(1);
});
