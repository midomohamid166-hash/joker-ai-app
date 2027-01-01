const test=require("node:test");
const assert=require("node:assert/strict");
let chromium=null;try{({chromium}=require("playwright"));}catch{}
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../..");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8"};
test("mobile chat refuses local placeholder replies after a real cloud provider rate limit",{skip:!chromium&&"Playwright is not installed"},async t=>{
 const server=http.createServer((req,res)=>{
  if(req.url.startsWith("/api/chat")){res.writeHead(429,{"content-type":"application/json","retry-after":"0"});return res.end(JSON.stringify({ok:false,error:"AI provider rate limit reached.",code:"GROQ_DAILY_QUOTA_EXHAUSTED"}));}
  if(req.url.startsWith("/api/health")){res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({ok:true,providers:{groq:true}}));}
  const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname),relative=pathname.startsWith("/")?pathname.slice(1):pathname,file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end("Forbidden");}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404);return res.end("Not found");}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({serviceWorkers:"block",viewport:{width:360,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const pageErrors=[];let chatRequests=0;page.on("pageerror",e=>pageErrors.push(e.message));page.on("request",r=>{if(new URL(r.url()).pathname==="/api/chat")chatRequests++;});
 await page.goto("http://127.0.0.1:"+server.address().port+"/chat.html?chat=1",{waitUntil:"load"});
 const layout=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
 assert.ok(layout.document<=layout.viewport+1,"chat document must not overflow mobile width: "+JSON.stringify(layout));
 assert.ok(layout.body<=layout.viewport+1,"chat body must not overflow mobile width: "+JSON.stringify(layout));
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");assert.match(html,/local:null/);assert.ok(html.includes('<script src="./joker-local-brain.js"></script>'));assert.doesNotMatch(html,/async function localGenerate/);
 await page.locator("#prompt").fill("احسب ٧٥ ÷ ٣");await page.locator("#sendBtn").click();await page.locator("#chatRetry").waitFor({timeout:10000});
 const feed=await page.locator("#feed").innerText();assert.doesNotMatch(feed,/الناتج:\\s*25|الناتج:\\s*60/);
 assert.match(await page.locator("#chatRetry").innerText(),/تعذر الحصول على رد/);assert.equal(chatRequests,1);assert.deepEqual(pageErrors,[]);
});
