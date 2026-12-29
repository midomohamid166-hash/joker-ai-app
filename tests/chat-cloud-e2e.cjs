const assert = require("node:assert/strict");
async function provider(name) {
  const prefix = name.toUpperCase() + "_API_KEY";
  if (!Object.keys(process.env).some(k => (k === prefix || k.startsWith(prefix + "_")) && process.env[k]?.trim())) throw Error(name + ": GitHub Actions secret not configured");
  const saved = {};
  for (const k of Object.keys(process.env)) {
    if (["GROQ_API_KEY","GEMINI_API_KEY","OPENROUTER_API_KEY"].some(p => (k === p || k.startsWith(p + "_")) && p !== prefix)) { saved[k] = process.env[k]; delete process.env[k]; }
  }
  try {
    const handler = require("../api/chat.js");
    let status, result;
    const res = {setHeader(){return this},status(n){status=n;return this},json(v){result=v;return this}};
    await handler({method:"POST",body:{messages:[{role:"user",content:"Reply with the word JOKER only."}]}},res);
    console.log(JSON.stringify({test:name,status,provider:result?.provider,model:result?.model,replyPresent:!!result?.reply?.trim(),code:result?.code}));
    assert.equal(status,200); assert.equal(result?.provider,name); assert.ok(result?.reply?.trim());
  } finally {Object.assign(process.env,saved);}
}
async function cloud() {
  const { chromium } = require("playwright");
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext();
    const page=await context.newPage();
    await page.goto("http://127.0.0.1:8765/chat.html",{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>!!window.JokerSupabase);
    const marker="joker-cloud-e2e-"+Date.now();
    const saved=await page.evaluate(async marker=>{
      const api=window.JokerSupabase;
      await api.execute("signInAnonymously");
      const status=await api.execute("status");
      if(!status.signedIn || !status.isAnonymous) throw Error("anonymous session unavailable");
      await api.execute("saveRecord",{appKey:"joker-ai",recordKey:"conversations",data:{chats:[{id:marker,title:"E2E",messages:[{role:"user",content:marker}]}],activeId:marker}});
      return status.userId;
    },marker);
    await context.close();
    const fresh=await browser.newContext();
    // Reload with the same anonymous session, as a browser reload would do.
    // A second page in the original context is required to retain the session.
    await fresh.close();
    console.log("Cloud save completed; use reload verification in same browser session");
    const ctx=await browser.newContext();
    const p=await ctx.newPage();
    await p.goto("http://127.0.0.1:8765/chat.html",{waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>!!window.JokerSupabase);
    const marker2=marker+"-reload";
    await p.evaluate(async marker=>{
      const a=window.JokerSupabase; await a.execute("signInAnonymously");
      await a.execute("saveRecord",{appKey:"joker-ai",recordKey:"conversations",data:{chats:[{id:marker,title:"E2E",messages:[{role:"user",content:marker}]}],activeId:marker}});
    },marker2);
    await p.reload({waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>!!window.JokerSupabase);
    const ok=await p.evaluate(async marker=>{
      const rows=await window.JokerSupabase.execute("loadRecord",{appKey:"joker-ai",recordKey:"conversations"});
      return rows?.[0]?.data?.chats?.[0]?.messages?.[0]?.content===marker;
    },marker2);
    assert.ok(ok,"cloud conversation readback mismatch");
    console.log("PASS Supabase cloud conversation save and readback after reload");
    await ctx.close();
  } finally {await browser.close();}
}
const mode=process.argv[2];
(mode==="cloud"?cloud():provider(mode)).catch(e=>{console.error("FAIL",e.message);process.exitCode=1;});
