const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const required = ["033", "034", "036", "039", "043"];
const report = { mode: "library", required, read: required, missing: [], sections: required.map(id => ({ id, headings: ["verified fixture section"] })) };
const fixture = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>مغامرة متعددة المراحل</title><style>
*{box-sizing:border-box}body{margin:0;padding:12px;background:#101827;color:#fff;font:18px system-ui;text-align:center}.game{max-width:700px;margin:auto}canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;background:#203d55;border:2px solid #8ad8ff;border-radius:14px;touch-action:none}.stats,.controls{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:12px}.controls button,button{min-width:64px;min-height:54px;padding:12px;background:#334d78;color:white;border:1px solid #9bdfff;border-radius:12px;font-size:20px;touch-action:none}.controls button:active{background:#087eaa}#objective{min-height:28px;color:#c9e8ff}output{font-variant-numeric:tabular-nums}
</style></head><body><main class="game"><h1>مغامرة المراحل الثلاث</h1><div class="stats"><span>المرحلة <b id="stage">1 / 3</b></span><span>النقاط <b id="score">0</b></span><span>البلورات <b id="gems">0</b></span><span>الموقع <output id="position">35</output></span><span>ارتفاع اللاعب <output id="height">0</output></span></div><canvas id="game" width="640" height="360" aria-label="عالم اللعب"></canvas><p id="objective">اجمع البلورة وافتح بوابة الخروج.</p><div class="controls"><button id="left" aria-label="يسار">◀</button><button id="right" aria-label="يمين">▶</button><button id="jump">قفز ▲</button><button id="start">ابدأ / استكمل</button><button id="reset">إعادة من البداية</button></div><p>تحرك بحرية داخل المرحلة، اقفز فوق الحواجز، واجمع البلورات لفتح البوابة. لكل مرحلة تصميم وهدف مختلف، ويحفظ تقدمك محليًا.</p></main><script>
(()=>{
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const stages=[
 {name:'الممر الصخري',gems:[170],obstacles:[{x:270,w:42,h:38}],color:'#31536a'},
 {name:'المرتفعات',gems:[145,360],obstacles:[{x:230,w:52,h:55},{x:440,w:42,h:32}],color:'#40516f'},
 {name:'وادي البوابات',gems:[135,285,435],obstacles:[{x:205,w:48,h:48},{x:365,w:54,h:66}],color:'#4c426f'}
];
let stage=0,x=35,y=260,vy=0,gems=0,score=0,running=false,won=false,last=0,raf=0;
let collected=stages.map(()=>[]);
const $=id=>document.getElementById(id);
function save(){const snapshot={stage,gems,collected};try{localStorage.setItem('joker-stage-one',JSON.stringify(snapshot));}catch{}parent.postMessage({type:'joker-stage-save',snapshot},'*');}
function load(){try{const d=JSON.parse(localStorage.getItem('joker-stage-one')||'null');if(d&&Number.isInteger(d.stage)&&d.stage>=0&&d.stage<3){stage=d.stage;gems=Math.max(0,Number(d.gems)||0);if(Array.isArray(d.collected))collected=d.collected.map(a=>Array.isArray(a)?a:[]);}}catch{}}
function paint(){const level=stages[stage];$('score').textContent=score;ctx.clearRect(0,0,640,360);ctx.fillStyle=level.color;ctx.fillRect(0,0,640,360);ctx.fillStyle='#152536';ctx.fillRect(0,300,640,60);ctx.fillStyle='#8bd5ff';ctx.fillRect(585,238,28,62);ctx.fillStyle='#f5d36b';level.gems.forEach((gx,i)=>{if(!collected[stage].includes(i)){ctx.beginPath();ctx.arc(gx,274,10,0,Math.PI*2);ctx.fill();}});ctx.fillStyle='#1c263a';level.obstacles.forEach(o=>ctx.fillRect(o.x,300-o.h,o.w,o.h));ctx.fillStyle='#f4f7ff';ctx.fillRect(x,y,28,40);ctx.fillStyle='#a6f0ff';ctx.fillRect(x+17,y+8,5,5);$('stage').textContent=(stage+1)+' / 3';$('gems').textContent=collected.reduce((n,a)=>n+a.length,0);$('position').textContent=Math.round(x);$('height').textContent=Math.max(0,Math.round(260-y));$('objective').textContent=won?'اكتملت المراحل الثلاث!':(level.name+' — اجمع '+level.gems.length+' بلورة وافتح البوابة.');}
function step(t){if(!running)return;const dt=Math.min(.04,(t-last)/1000||.016);last=t;vy+=950*dt;y+=vy*dt;if(y>260){y=260;vy=0;}const level=stages[stage];level.gems.forEach((gx,i)=>{if(!collected[stage].includes(i)&&Math.abs(x-gx)<22&&y<285){collected[stage].push(i);gems++;save();}});if(x>580&&collected[stage].length===level.gems.length){if(stage===2){won=true;running=false;}else{stage++;x=35;y=260;vy=0;save();}}paint();if(running)raf=requestAnimationFrame(step);}
function move(dx){if(!running||won)return;const next=Math.max(0,Math.min(610,x+dx)),hit=stages[stage].obstacles.some(o=>next+28>o.x&&next<o.x+o.w&&y+40>300-o.h);if(!hit)x=next;paint();}
canvas.addEventListener('pointerdown',()=>{if(running&&!won){score++;paint();}});$('left').addEventListener('click',()=>move(-24));$('right').addEventListener('click',()=>move(24));$('jump').addEventListener('click',()=>{if(running&&y>=259)vy=-390;});$('start').addEventListener('click',()=>{if(won)return;running=true;last=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(step);});$('reset').addEventListener('click',()=>{cancelAnimationFrame(raf);stage=0;x=35;y=260;vy=0;gems=0;won=false;running=false;collected=stages.map(()=>[]);save();paint();});document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')move(-24);if(e.key==='ArrowRight')move(24);if(e.key===' '&&running&&y>=259)vy=-390;});document.addEventListener('visibilitychange',()=>{if(document.hidden){running=false;cancelAnimationFrame(raf);}});load();paint();
})();
</script></body></html>`;

async function openStudio(page) {
  const response = await page.goto("http://127.0.0.1:8765/game-studio.html", { waitUntil: "domcontentloaded" });
  assert.ok(response?.ok(), "game studio must load");
  await page.locator("#idea").fill("لعبة منصات استكشاف وجمع النجوم بالقفز والتصادم تعمل باللمس");
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // Positive path: a complete, book-backed cloud response produces playable mobile HTML.
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/api/chat", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, reply: fixture, provider: "Groq", model: "test-fixture", gameBookReport: report })
    }));
    await openStudio(page);
    await page.locator("#build").click();
    await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("تم إنشاء اللعبة"));
    const game = page.frameLocator("#frame");
    await game.locator("#game").waitFor({ state: "visible" });
    await page.evaluate(() => { window.__jokerStageSave = null; window.addEventListener("message", event => { if(event.data?.type === "joker-stage-save") window.__jokerStageSave = event.data.snapshot; }); });
    await game.locator("#start").tap();
    for (let i = 0; i < 8; i++) await game.locator("#right").tap();
    assert.equal(await game.locator("#position").innerText(), "227");
    await game.locator("#right").tap();
    assert.equal(await game.locator("#position").innerText(), "227", "solid obstacle must block ground movement");
    const initialY = Number(await game.locator("#height").innerText());
    await game.locator("#jump").tap();
    await page.waitForTimeout(150);
    assert.ok(Number(await game.locator("#height").innerText()) > initialY, "touch jump must move the player upward");
    await page.context().setOffline(true);
    assert.equal(await game.locator("body").evaluate(() => navigator.onLine), false, "simulate a cloud/network interruption while the game is running");
    for (let i = 0; i < 15; i++) await game.locator("#right").tap();
    await game.locator("#stage").filter({ hasText: "2 / 3" }).waitFor({ timeout: 5000 });
    assert.equal(await game.locator("#position").innerText(), "35", "new level must reset player position");
    await page.waitForFunction(() => window.__jokerStageSave?.stage >= 1, { timeout: 2000 });
    const interruptedSnapshot = await page.evaluate(() => window.__jokerStageSave);
    assert.ok(interruptedSnapshot?.stage >= 1,"stage progress must be persisted and reported by the isolated game while offline");
    await page.context().setOffline(false);
    assert.equal(await game.locator("body").evaluate(() => navigator.onLine), true, "simulate cloud/network recovery");
    assert.equal((await page.evaluate(() => window.__jokerStageSave))?.stage, interruptedSnapshot.stage, "reconnection must not discard the locally saved stage snapshot");
    assert.deepEqual(errors, [], "the studio page must not emit uncaught errors");
    console.log("PASS: mocked cloud build -> book report validation -> mobile preview -> jump -> touch movement -> stage progression");

    // Failure path: local template output without a real library report must never be accepted as a finished game.
    const offline = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await offline.route("**/api/chat", route => route.fulfill({
      status: 503, contentType: "application/json",
      body: JSON.stringify({ error: "simulated provider outage" })
    }));
    await openStudio(offline);
    await offline.locator("#build").click();
    await offline.waitForFunction(() => document.querySelector("#build")?.disabled === false && document.querySelector("#status")?.textContent.trim().length > 0);
    assert.doesNotMatch(await offline.locator("#status").innerText(), /تم إنشاء اللعبة|نجح الفحص الأولي/);
    assert.equal(await offline.locator("#frame").isVisible(), false, "unverified local template must not be presented as a completed game");
    console.log("PASS: cloud outage -> unverified local fallback rejected without false success");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
