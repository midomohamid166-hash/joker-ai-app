const { chromium }=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {pathToFileURL}=require('url');
const dir=path.resolve('game-batch1/evidence');fs.mkdirSync(dir,{recursive:true});
const source=path.resolve('game-batch1/index.html');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const report={fault:'jump disabled by query parameter',attempts:[],runs:[]};
 async function run(label,fault){
  const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,recordVideo:{dir,size:{width:844,height:390}}});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(pathToFileURL(source).href+(fault?'?fault=jump':''));
  const c=await ctx.newCDPSession(page);
  const points={};let id=0;
  async function key(k,on){if(on&&!points[k]){const b=await page.locator('[data-key="'+k+'"]').boundingBox();assert.ok(b,'missing '+k);points[k]={x:b.x+b.width/2,y:b.y+b.height/2,id:({left:1,right:2,jump:3,attack:4,dash:5})[k]};await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:Object.values(points)})}else if(!on&&points[k]){delete points[k];const rest=Object.values(points);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});if(rest.length)await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:rest})}}
  const snap=()=>page.evaluate(()=>gameTest.snapshot());
  await page.screenshot({path:path.join(dir,label+'-start.png')});
  await key('right',true);await page.waitForTimeout(180);let a=await snap();
  await key('jump',true);await page.waitForTimeout(90);let b=await snap();await key('jump',false);
  const jump=b.p.jumps>a.p.jumps;await page.screenshot({path:path.join(dir,label+'-jump.png')});
  let attack=false,dash=false,stuck=false,prevX=-1,still=0;
  if(jump){
   await key('right',false);
   for(let i=0;i<1800;i++){
    let s=await snap();if(s.state!=='playing')break;
    let f=s.foes.filter(f=>f.hp>0).sort((a,b)=>Math.abs(a.x-s.p.x)-Math.abs(b.x-s.p.x))[0];
    let direction=f?Math.sign(f.x-s.p.x):1,dist=f?Math.abs(f.x-s.p.x):0;
    let move=!f||dist>75||s.p.face!==direction; if(f&&dist<30){direction=-s.p.face;move=true;}
    await key('left',move&&direction<0);await key('right',move&&direction>=0);
    if(f&&dist<100){if(s.p.attack<=0){await key('attack',false);await key('attack',true);attack=true;}}else await key('attack',false);
    if(i===5){await key('dash',true);dash=true;}if(i===8)await key('dash',false);
    if(i%20===0){still=Math.abs(s.p.x-prevX)<2?still+1:0;prevX=s.p.x;if(still>50){stuck=true;break}}
    await page.waitForTimeout(35);
   }
  }
  for(const k of Object.keys(points))await key(k,false);
  let end=await snap();await page.screenshot({path:path.join(dir,label+'-end.png')});
  const video=page.video();await ctx.close();const v=await video.path();fs.renameSync(v,path.join(dir,label+'.webm'));
  return {label,jump,attack,dash,stuck,state:end.state,remaining:end.foes.filter(f=>f.hp>0).length,player:end.p,foes:end.foes,errors};
 }
 try{
  const before=await run('before',true);report.runs.push(before);
  assert.equal(before.jump,false,'injected defect not detected');
  report.attempts.push({attempt:1,fix:'disable injected jump fault for replay',detected:true});
  const after=await run('after',false);report.runs.push(after);
  assert.ok(after.jump&&after.attack&&after.dash&&!after.stuck&&after.state==='win'&&after.errors.length===0,'replay failed');
  report.pass=true;
 }catch(e){report.pass=false;report.error=String(e);process.exitCode=1}
 finally{console.log('WORKER_REPORT',JSON.stringify(report));fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
