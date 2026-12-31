// Temporary isolated push trigger: evidence-only local test; no live providers.
const { chromium } = require('playwright');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const out = 'evidence';
fs.mkdirSync(out,{recursive:true});
const report={results:[],blocked:[]};
(async()=>{
 const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
 let browser;
 try {
  const base='http://127.0.0.1:8765';
  for(let i=0;i<50;i++){try{await fetch(base+'/home.html');break}catch{await new Promise(r=>setTimeout(r,100))}}
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base)return r.continue();report.blocked.push(u.origin);return r.abort()});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const imageEvents=[];
  page.on('response',r=>{if(/\.(webp|png|jpg|svg)(\?|$)/i.test(r.url()))imageEvents.push({url:r.url(),status:r.status()})});
  page.on('requestfailed',r=>imageEvents.push({url:r.url(),error:r.failure()?.errorText}));
  const shot=async n=>{await page.locator('.mimo-stage img.hero-character').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode().catch(()=>{}))));
   const images=await page.locator('.mimo-stage img.hero-character').evaluateAll(imgs=>imgs.map(i=>{const r=i.getBoundingClientRect(),s=getComputedStyle(i);return {alt:i.alt,src:i.getAttribute('src'),complete:i.complete,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,visible:r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0,rect:{x:r.x,y:r.y,width:r.width,height:r.height}}}));
   const expected={'ميمو':'./wave_01.webp','جوكر':'./mimo-original-transparent.webp'};
   const pass=images.length===2&&Object.entries(expected).every(([name,src])=>images.some(i=>i.alt===name&&i.src===src&&i.complete&&i.naturalWidth>0&&i.visible));
   report.results.push({test:'characters',stage:n,images,pass,network:[...imageEvents]});
   await page.screenshot({path:out+'/'+n+'.png',fullPage:true});};
  await page.goto(base+'/home.html');
  await page.locator('#jokerThemeSwitch').waitFor({state:'attached'});
  await shot('01-before');
  const before=await page.locator('html').getAttribute('data-joker-theme');
  await page.locator('#settingsBtn').click();
  await page.locator('#homeThemeSettings').click();
  await page.locator('#settingsClose').click();
  const after=await page.locator('html').getAttribute('data-joker-theme');
  await shot('02-after');
  await page.reload();
  const reload=await page.locator('html').getAttribute('data-joker-theme');
  await shot('03-reload');
  report.results.push({test:'theme',before,after,reload,pass:before==='dark'&&after==='light'&&reload===after});
  const cards=page.locator('.cards .card[data-page]:visible');
  const count=await cards.count();
  for(let i=0;i<count;i++){
   const card=cards.nth(i),label=await card.innerText(),expected=await card.getAttribute('data-page');
   try{
    await card.click();
    await page.locator('#sectionView.show').waitFor();
    const actual=await page.locator('#sectionFrame').getAttribute('src');
    const dest=await page.frameLocator('#sectionFrame').locator('body').innerText();
    report.results.push({test:'card',label,expected,actual,pass:!!dest.trim()&&new URL(actual).pathname.endsWith('/'+expected)});
   }catch(e){report.results.push({test:'card',label,expected,pass:false,error:String(e)})}
   if(await page.locator('#sectionView.show').count())await page.locator('#backHome').click();
  }
  if(!count)throw Error('No visible cards');
 }catch(e){report.error=String(e);process.exitCode=1}
 finally{
  if(browser)await browser.close();
  server.kill();
  fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));
  if(report.results.some(x=>!x.pass))process.exitCode=1;
 }
})();
