// Temporary isolated push trigger: evidence-only local test; no live providers.
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.cwd();fs.mkdirSync('evidence',{recursive:true});
let calls=[], serverLog=[];
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');serverLog.push({method:req.method,path:u.pathname});
 if(u.pathname==='/api/health'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,providers:{groq:true}}));}
 if(u.pathname==='/api/chat'){let b='';req.on('data',x=>b+=x);req.on('end',()=>{calls.push(JSON.parse(b));serverLog.push({response:'رد محلي تجريبي 7319',status:200});res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,reply:'رد محلي تجريبي 7319'}));});return;}
 if(u.pathname.startsWith('/api/')){res.writeHead(503);return res.end('{}');}
 const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 const ext=path.extname(f);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'})[ext]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>server.listen(8765,'127.0.0.1',r));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});// Simulate an online browser only for the loopback fixture; network namespace remains isolated.
await ctx.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>true,configurable:true}));
const page=await ctx.newPage();let errors=[],network=[],consoleLog=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>consoleLog.push({type:m.type(),text:m.text()}));page.on('request',q=>{if(q.url().includes('/api/'))network.push({method:q.method(),url:q.url(),body:q.postData()})});page.on('response',q=>{if(q.url().includes('/api/'))network.push({url:q.url(),status:q.status()})});page.on('requestfailed',q=>network.push({url:q.url(),error:q.failure()?.errorText}));let results={};
const storage=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!/token|auth|session|key/i.test(k))));try{
 await page.goto('http://127.0.0.1:8765/chat.html');await page.locator('#prompt').waitFor();
 results.online=await page.evaluate(()=>navigator.onLine);results.storageBefore=await storage();await page.screenshot({path:'evidence/chat-before.png'});
 await page.locator('#prompt').fill('اختبار الشات المحلي 7319');await page.locator('#sendBtn').click();
 try{await page.getByText('رد محلي تجريبي 7319',{exact:true}).waitFor({timeout:20000});}catch(e){console.log('CHAT DEBUG',await page.locator('body').innerText(),JSON.stringify({calls,errors}));throw e;}
 results.send=await page.getByText('اختبار الشات المحلي 7319',{exact:true}).count()>0;
 results.payload=calls.some(c=>c.messages?.some(m=>m.role==='user'&&m.content.includes('اختبار الشات المحلي 7319')));
 await page.screenshot({path:'evidence/chat-reply.png'});
 results.storageAfter=await storage();await page.reload();results.storageReload=await storage();await page.getByText('رد محلي تجريبي 7319',{exact:true}).waitFor();
 results.reload=true;
 results.noPageErrors=errors.length===0;results.errors=errors;
 if(!results.send||!results.payload||!results.noPageErrors)throw Error('Chat proof failed');
 }finally{fs.writeFileSync('evidence/results.json',JSON.stringify({...results,calls,serverLog,network,consoleLog,errors},null,2));await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});