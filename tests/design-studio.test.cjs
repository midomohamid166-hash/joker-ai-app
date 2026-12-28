const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"../design-studio.html"),"utf8");
test("design studio requires an explicit reviewed agreement before SVG generation",()=>{
 const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes("async function analyze"));
 assert.ok(script);assert.doesNotThrow(()=>new vm.Script(script));
 assert.ok(script.indexOf("async function analyze")<script.indexOf("async function create"));
 assert.match(script,/id="approveDesign"/);assert.match(script,/\$\("approveDesign"\)\.onclick=/);
 assert.match(script,/fetch\("\/api\/chat"/);assert.match(script,/candidate\.width/);
});
test("design projects persist locally and can be reopened for editing and export",()=>{
 assert.match(html,/joker\.design\.projects\.v1/);assert.match(html,/localStorage\.setItem\(KEY/);
 assert.match(html,/location\.search\)\.get\("project"\)/);assert.match(html,/downloadSvg/);assert.match(html,/downloadPng/);
});

test("design canvas dimensions are bounded and custom sizes reload into the editor",()=>{
 assert.match(html,/Math\.max\(256,Math\.min\(4096/);
 assert.match(html,/savedSize=item\.brief\.width\+"x"\+item\.brief\.height/);
 assert.match(html,/new Option\(savedSize,savedSize\)/);
});

test("selected export format takes precedence over model-suggested dimensions",()=>{
 assert.match(html,/Math\.round\(dimensions\[0\]\|\|1024\)/);
 assert.match(html,/Math\.round\(dimensions\[1\]\|\|1024\)/);
});
