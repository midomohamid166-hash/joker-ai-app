const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const report={profile:"GitHub Actions Chromium, 844x390 landscape emulation; not a physical handset",senses:{},movement:[],timestamp:new Date().toISOString()};
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});
  page.on('pageerror',e=>{throw e;});
  const response=await page.goto('http://127.0.0.1:8765/game-studio.html');
  assert.ok(response&&response.ok(),'game studio must load');
  await page.locator('#market-zoom').click();
  await page.waitForFunction(()=>!!window.JokerCityTest);
  fs.mkdirSync('test-results',{recursive:true});
  const shot=await page.locator('#market-scene').screenshot({path:'test-results/joker-server-eye.png'});
  const eye=await page.evaluate(async encoded=>{
   const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();
   const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
   const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
   const p=x.getImageData(0,0,c.width,c.height).data,colors=new Set();let sum=0;
   for(let i=0;i<p.length;i+=4){colors.add((p[i]>>4)+':'+(p[i+1]>>4)+':'+(p[i+2]>>4));sum+=(p[i]+p[i+1]+p[i+2])/3;}
   const mean=sum/(p.length/4);let v=0;for(let i=0;i<p.length;i+=4){const q=(p[i]+p[i+1]+p[i+2])/3;v+=(q-mean)**2;}
   return {width:c.width,height:c.height,colorBuckets:colors.size,luminanceStdDev:Math.sqrt(v/(p.length/4))};
  },shot.toString('base64'));
  assert.ok(eye.width>=844&&eye.height>=390&&eye.colorBuckets>20&&eye.luminanceStdDev>5);
  report.senses.eye={status:'PASS',result:'Server Playwright screenshot captured and pixel-content metrics computed; semantic visual approval remains a separate model review.',...eye};
  report.screenshot='test-results/joker-server-eye.png';

  const before=await page.evaluate(()=>JokerCityTest.state().p);
  const right=page.locator('#city-hud .pad button[aria-label="right"]');
  await right.dispatchEvent('pointerdown',{pointerId:1,button:0});
  await page.waitForTimeout(350);
  await right.dispatchEvent('pointerup',{pointerId:1,button:0});
  const after=await page.evaluate(()=>JokerCityTest.state().p);
  assert.notDeepEqual(after,before,'Playwright hand must move the player with the real control');
  report.senses.hand={status:'PASS',method:'Playwright pointerdown/pointerup on the actual right control',before,after};

  const nav=await page.evaluate(()=>{
   const t=JokerCityTest;t.reset();const start={p:t.state().p,camera:t.camera()};
   t.setKey('right',true);for(let i=0;i<35;i++)t.step(.05);t.setKey('right',false);
   return {start,end:{p:t.state().p,camera:t.camera()}};
  });
  assert.ok(nav.end.p.x>nav.start.p.x+100,'player coordinates must advance');
  assert.ok(nav.end.camera.x>nav.start.camera.x,'camera must follow across the city');
  report.senses.foot={status:'PASS',route:'35 server-browser simulation steps east across the city',...nav};
  report.movement.push({action:'walk',before:nav.start.p,after:nav.end.p});
  report.movement.push({action:'camera-follow',before:nav.start.camera,after:nav.end.camera});

  await page.getByRole('button',{name:'جري',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'جري',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'قفز',exact:true}).click();
  const jump=await page.evaluate(()=>JokerCityTest.state());
  assert.ok(jump.jump>0,'jump state must be active');
  report.movement.push({action:'run',status:'PASS'});
  report.movement.push({action:'jump',after:{p:jump.p,jump:jump.jump}});
  await page.evaluate(()=>{JokerCityTest.place(830,450);});
  await page.getByRole('button',{name:'تسلق',exact:true}).click();
  const climb=await page.evaluate(()=>JokerCityTest.state());
  assert.ok(climb.altitude>0,'climb must raise player altitude near a wall');
  report.movement.push({action:'climb',after:{p:climb.p,altitude:climb.altitude}});
  await page.getByRole('button',{name:'تزحلق',exact:true}).click();
  const slide=await page.evaluate(()=>JokerCityTest.state());
  assert.ok(slide.slide>0,'slide state must be active');
  report.movement.push({action:'slide',after:{p:slide.p,slide:slide.slide}});
  const collision=await page.evaluate(()=>({wall:JokerCityTest.blocked(830,450),boundary:JokerCityTest.blocked(-1,0)}));
  assert.deepEqual(collision,{wall:true,boundary:true});
  report.senses.touchCollision={status:'PASS',wallCollision:collision.wall,boundaryCollision:collision.boundary,climbAltitude:climb.altitude,slideDuration:slide.slide};
  await page.evaluate(()=>JokerCityTest.place(1120,620));
  await page.getByRole('button',{name:'تفاعل',exact:true}).click();
  const interaction=await page.evaluate(()=>JokerCityTest.state().trade);
  assert.equal(interaction,true,'interact control must open the in-game merchant panel');
  report.movement.push({action:'interact',status:'PASS',merchantPanel:interaction});

  await page.getByRole('button',{name:'الصوت',exact:true}).click();
  const audio=await page.evaluate(()=>{
   const t=JokerCityTest;const events=['step','howl','thunder','rain','climb'];
   const played=events.map(kind=>t.playSound(kind));
   return {report:t.audioReport(),played};
  });
  assert.equal(audio.report.state,'running','WebAudio context must run after real sound-button gesture');
  assert.ok(audio.report.sampleRate>=8000&&audio.report.noiseRms>0.01&&audio.report.masterGain>0);
  report.senses.ear={status:'PASS',engine:'WebAudio generated effects',...audio};

  await page.evaluate(()=>{JokerCityTest.place(2300,1700);JokerCityTest.saveMemory();});
  const saved=await page.evaluate(()=>JokerCityTest.memory().value);
  assert.ok(saved&&saved.p.x===2300&&saved.p.y===1700,'game state must be saved');
  await page.reload();
  await page.locator('#market-zoom').click();
  await page.waitForFunction(()=>!!window.JokerCityTest);
  const restored=await page.evaluate(()=>({state:JokerCityTest.state().p,memory:JokerCityTest.memory()}));
  assert.deepEqual(restored.state,{x:2300,y:1700});
  assert.equal(restored.memory.restored,true);
  report.senses.memory={status:'PASS',saved:{p:saved.p,found:saved.found,money:saved.money,quest:saved.quest},restored:restored.state,key:restored.memory.key};
  report.senses.speech={status:'PARTIAL',reason:'Server TTS is verified separately by tests/joker-tts-server.test.cjs; in-game spoken decision/reason is not yet wired to the manager review log.'};
  report.senses.eye.semanticDecision={status:'NOT_PROVEN',reason:'Pixel metrics detect a nonblank frame but do not establish realistic art, absence of black outlines, or correct reflection placement.'};
  fs.writeFileSync('test-results/joker-server-senses.json',JSON.stringify(report,null,2));
  console.log('PASS Joker server-side browser senses: '+JSON.stringify(report));
 }catch(error){
  report.failure=error.stack||String(error);
  fs.mkdirSync('test-results',{recursive:true});
  fs.writeFileSync('test-results/joker-server-senses.json',JSON.stringify(report,null,2));
  console.error(error);process.exitCode=1;
 }finally{await browser.close();}
})();