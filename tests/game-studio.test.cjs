const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "game-studio.html"), "utf8");

test("game preview remains isolated from the parent application", () => {
  assert.match(source, /<iframe[^>]*sandbox="allow-scripts"/);
  assert.doesNotMatch(source, /sandbox="[^"]*allow-same-origin/);
});

test("game generation requires real progression and mobile controls", () => {
  for (const requirement of [
    "3 مراحل أو مهام متدرجة",
    "حالة لعب واضحة",
    "أزرار لمس ظاهرة وكبيرة",
    "Pointer Events",
    "localStorage",
    "visibilitychange",
    "لوحة المفاتيح"
  ]) {
    assert.ok(source.includes(requirement), "missing game requirement: " + requirement);
  }
});

test("generated games must declare a mobile viewport and inline game logic", () => {
  assert.match(source, /const viewport=/);
  assert.match(source, /viewport-fit=cover/);
  
  assert.match(source, /لم يتم إنشاء منطق لعب JavaScript/);
});

test("game output rejects external code and embedded browsing contexts", () => {
  assert.match(source, /<script\b[^>]*\bsrc\s*=/);
  assert.match(source, /<link\b[^>]*\bhref\s*=/);
  assert.match(source, /<iframe\b|<object\b|<embed\b/);
  assert.match(source, /connect-src 'none'/);
});

test("game smoke check listens for runtime errors and checks visible interaction", () => {
  assert.match(source, /unhandledrejection/);
  assert.match(source, /errors\.length===0&&visible&&interactive/);
  assert.match(source, /لم تظهر لوحة لعب مرئية/);
  assert.match(source, /لا توجد عناصر تحكم تفاعلية/);
});

test("game projects support local save, reopen, and standalone HTML export", () => {
  assert.match(source, /joker\.game\.projects\.v2/);
  assert.match(source, /localStorage\.setItem\(KEY/);
  assert.match(source, /currentHtml=safeHtml\(p\.html\)/);
  assert.match(source, /type:"text\/html;charset=utf-8"/);
});

test("saved game projects reject malformed local records", () => {
  const start = source.indexOf("function projects(){");
  const end = source.indexOf("\nfunction refresh(", start);
  assert.ok(start >= 0 && end > start);
  const fn = source.slice(start, end);
  const sandbox = {
    KEY: "joker.game.projects.v2",
    localStorage: {
      getItem: () => JSON.stringify([
        { id: "game-good-1", name: "لعبة سليمة", html: "<html>" + "x".repeat(1200) + "</html>" },
        { id: "bad id <img>", name: "مشروع غير صالح", html: "<html>" + "x".repeat(1200) + "</html>" },
        { id: "game-no-html", name: "ناقص", html: 123 },
        null
      ])
    }
  };
  const projects = Function("KEY", "localStorage", fn + "; return projects;")(sandbox.KEY, sandbox.localStorage);
  assert.deepEqual(projects().map(p => p.id), ["game-good-1"]);
});

test("opening a saved game revalidates HTML and reapplies the sandbox policy", () => {
  assert.match(source, /currentHtml=safeHtml\(p\.html\)/);
  assert.match(source, /المشروع المحفوظ غير صالح أو لا يجتاز فحص الأمان/);
});

test("saved project names are inserted as text, not HTML", () => {
  assert.match(source, /new Option\(p\.name\.slice\(0,80\),p\.id\)/);
  assert.doesNotMatch(source, /\$\("saved"\)\.innerHTML/);
});
test("game generation stays locked until explicit approval and revisions reset approval", () => {
  assert.match(source, /let approved=false,awaiting=false/);
  assert.match(source, /function lock\(\)\{approved=false;awaiting=false;\$\("build"\)\.disabled=true/);
  assert.match(source, /\$\("approveIdea"\)\.onclick=\(\)=>\{if\(!awaiting\|\|busy\)return;approved=true;awaiting=false;\$\("build"\)\.disabled=false/);
  assert.match(source, /async function build\(\)\{if\(!approved\)\{/);
  assert.match(source, /const wasAwaiting=awaiting\|\|approved;lock\(\);revision\+\+/);
});


test("game builder requires at least three progressive stages and pauses when hidden", () => {
  assert.match(source, /3 مراحل أو مهام متدرجة/);
  assert.match(source, /if\(stages\.length<3\)/);
  assert.match(source, /document\.addEventListener\("visibilitychange"/);
  assert.match(source, /game\.loop\.sleep\(\)/);
  assert.match(source, /game\.loop\.wake\(\)/);
});


test("legacy standalone game revisions do not dereference a missing bundle", () => {
  assert.match(source, /currentHtml=next;currentFiles=bundle\?bundle\.files:null;/);
});

const vm=require('node:vm');
const marketScript=source.match(/<script id="frozen-market-engine">([\s\S]*?)<\/script>/);
assert.ok(marketScript,'market engine must run inside studio');
const marketContext={};vm.runInNewContext(marketScript[1],marketContext);
const M=marketContext.FrozenMarket;
test('market: five original WebP files match the manifest and SHA-256',()=>{
 const crypto=require('node:crypto'),dir=path.join(__dirname,'..','assets','frozen-market');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 assert.equal(manifest.length,5);
 assert.deepEqual(manifest.map(x=>x.name).sort(),['market.webp','hero.webp','wolf.webp','crystal.webp','trap.webp'].sort());
 for(const entry of manifest){
  assert.equal(entry.license,'procedural-original');assert.equal(entry.format,'webp');
  const bytes=fs.readFileSync(path.join(dir,entry.name));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 }
 assert.equal(M.assets.length,5);for(const a of M.assets)assert.equal(a.license,'procedural-original');
 assert.match(source,/id="frozen-market-review"/);assert.match(source,/id="market-scene"/);
});
test('market: trade changes stock, money and trust',()=>{const a=M.initial(),b=M.step(a);assert.equal(b.hero.coins,9);assert.equal(b.merchant.stock,3);assert.equal(b.merchant.trust,1);assert.equal(a.hero.coins,12)});
test('market: characters and world evolve deterministically',()=>{let s=M.initial();for(let i=0;i<20;i++)s=M.step(s);assert.ok(s.tick===20);assert.ok(s.history.length===20);assert.ok(s.wolf.x!==8||s.hero.x!==0);assert.ok(s.hero.coins>=0);assert.ok(s.merchant.stock>=0)});
test('market: maestro overrides trade for immediate danger',()=>{const s=M.initial();s.wolf.x=0;const b=M.step(s);assert.equal(b.decision,'retreat');assert.equal(b.hero.coins,12)});
test('market: touch disarms trap before movement',()=>{const s=M.initial();s.hero.x=6;const b=M.step(s);assert.equal(b.decision,'disarm');assert.equal(b.trap.armed,false)});
for(const name of ['sight','hearing','touch','proximity','time','memory','intent','inventory','risk','coordination']){
test('market sense '+name+' produces a live observation',()=>{const s=M.initial();s.tick=4;s.noise=2;s.history=['trade'];const b=M.step(s);assert.ok(Object.hasOwn(b.report,name));assert.deepEqual(JSON.parse(JSON.stringify(b.report[name])),JSON.parse(JSON.stringify(M.observe({...s,tick:5})[name]())));});
}
