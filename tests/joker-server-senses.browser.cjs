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
  report.labAgents=[
   {name:'رسام الشخصيات',status:'BLOCKED',input:'طلب رسم شخصية Raster مستقلة',action:'فحص مسار التوليد الحالي',output:null,review:'رفض/تعليق: لا يوجد موصل توليد صور Raster على السيرفر؛ مولد النص الحالي لا ينتج ملف صورة حقيقيًا.'},
   {name:'رسام البيوت والمحلات',status:'BLOCKED',input:'طلب أصل بيوت ومحلات Raster',action:'فحص مسار التوليد الحالي',output:null,review:'رفض/تعليق: لا يوجد مولد صور Raster متاح؛ لن أستبدل الأصل برسوم هندسية أو SVG.'},
   {name:'رسام المدينة والعوالم',status:'BLOCKED',input:'طلب مدينة Raster قابلة للاستكشاف',action:'فحص مسار التوليد الحالي',output:null,review:'رفض/تعليق: لا يوجد توليد أصل مدينة Raster مستقل على السيرفر.'},
   {name:'رسام الحيوانات',status:'BLOCKED',input:'طلب أصل ذئب Raster مفصل',action:'فحص مسار التوليد الحالي',output:null,review:'رفض/تعليق: لا يوجد مولد Raster متصل؛ رسمة Canvas الحالية ليست أصلًا فنيًا مقبولًا.'},
   {name:'فنان الخامات',status:'BLOCKED',input:'لوحات خامات Raster أصلية',action:'فحص مسار التوليد الحالي',output:null,review:'رفض/تعليق: لا توجد خدمة/أداة توليد خامات نقطية محلية في مسار البناء الحالي.'}
  ];

  const before=await page.evaluate(()=>JokerCityTest.state().p);
  const right=page.locator('#city-hud .pad button[aria-label="right"]');
  await right.dispatchEvent('pointerdown',{pointerId:1,button:0});
  await page.waitForTimeout(350);
  await right.dispatchEvent('pointerup',{pointerId:1,button:0});
  const after=await page.evaluate(()=>JokerCityTest.state().p);
  assert.notDeepEqual(after,before,'Playwright hand must move the player with the real control');
  report.senses.hand={status:'PASS',method:'Playwright pointerdown/pointerup on the actual right control',before,after};

  const navStart=await page.evaluate(()=>{
   const t=JokerCityTest;t.reset();const start={p:t.state().p,camera:t.camera()};
   t.setKey('right',true);for(let i=0;i<35;i++)t.step(.05);t.setKey('right',false);
   return {start,end:{p:t.state().p}};
  });
  await page.waitForTimeout(120);
  const nav={...navStart,end:{...navStart.end,camera:await page.evaluate(()=>JokerCityTest.camera())}};
  assert.ok(nav.end.p.x>nav.start.p.x+100,'player coordinates must advance');
  assert.ok(nav.end.camera.x>nav.start.camera.x,'camera must follow across the city after the next render frame');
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
  await page.evaluate(()=>{JokerCityTest.reset();JokerCityTest.place(790,490);});
  await page.waitForTimeout(80);
  const collisionBefore=await page.evaluate(()=>JokerCityTest.state().p);
  await page.locator('#market-scene').screenshot({path:'test-results/joker-collision-before.png'});
  const collisionAttempt=await page.evaluate(()=>{
   const t=JokerCityTest,trace=[];t.setKey('right',true);
   for(let i=0;i<24;i++){t.step(.05);const q=t.state().p;trace.push({frame:i+1,x:Number(q.x.toFixed(3)),y:Number(q.y.toFixed(3))});}
   return {position:t.state().p,trace,maxX:Math.max(...trace.map(q=>q.x)),edgeBlocked:t.blocked(812.01,490)};
  });
  await page.waitForTimeout(40);
  await page.locator('#market-scene').screenshot({path:'test-results/joker-collision-during.png'});
  await page.evaluate(()=>{JokerCityTest.setKey('right',false);JokerCityTest.setKey('down',true);for(let i=0;i<12;i++)JokerCityTest.step(.05);JokerCityTest.setKey('down',false);});
  const collisionAfter=await page.evaluate(()=>JokerCityTest.state().p);
  await page.waitForTimeout(40);
  await page.locator('#market-scene').screenshot({path:'test-results/joker-collision-after.png'});
  const collision={before:collisionBefore,during:collisionAttempt.position,after:collisionAfter,trace:collisionAttempt.trace,maxX:collisionAttempt.maxX,edgeBlocked:collisionAttempt.edgeBlocked,xDrift:Math.abs(collisionAfter.x-collisionAttempt.position.x),parallelYAdvance:collisionAfter.y-collisionAttempt.position.y};
  assert.ok(collision.during.x>collision.before.x,'player must approach the wall before contact');
  assert.ok(collision.maxX<=812.001&&collision.during.x<=812.001,'player must not cross the wall collision plane');
  assert.equal(collision.during.y,collision.before.y,'wall contact must not push player into the wall on the Y axis');
  assert.ok(collision.xDrift<0.01,'player must not slide deeper into the wall after releasing the blocked direction');
  assert.ok(collision.parallelYAdvance>20,'player must remain able to move parallel to the wall');
  assert.equal(collision.edgeBlocked,true,'collision plane must be recognized');
  report.senses.touchCollision={status:'PASS',method:'24 real movement simulation frames into wall, then 12 frames parallel to wall',collision,proofImages:['test-results/joker-collision-before.png','test-results/joker-collision-during.png','test-results/joker-collision-after.png'],climbAltitude:climb.altitude,slideDuration:slide.slide};
  await page.evaluate(()=>JokerCityTest.place(1120,620));
  await page.getByRole('button',{name:'تفاعل',exact:true}).click();
  const interaction=await page.evaluate(()=>JokerCityTest.state().trade);
  assert.equal(interaction,true,'interact control must open the in-game merchant panel');
  report.movement.push({action:'interact',status:'PASS',merchantPanel:interaction});
  await page.getByRole('button',{name:'المطر والصواعق'}).click();
  assert.equal(await page.evaluate(()=>JokerCityTest.state().weather),false);
  await page.getByRole('button',{name:'المطر والصواعق'}).click();
  assert.equal(await page.evaluate(()=>JokerCityTest.state().weather),true);
  await page.locator('#city-hud .mini').screenshot({path:'test-results/joker-server-map.png'});
  const map=await page.locator('#city-hud .mini').evaluate(el=>({width:el.width,height:el.height,drawn:!!el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(v=>v!==0)}));
  assert.ok(map.width===200&&map.height===130&&map.drawn);
  report.labAgents.push(
   {name:'فنان الطبيعة والجو',status:'PASS',input:'تشغيل طبقة المطر/الطقس داخل مشهد اللعبة',action:'تبديل زر الطقس الحقيقي والتحقق من الحالة داخل المحرك',output:{weatherOn:true,weatherOff:true},review:'اختبار آلي ناجح لحالة التشغيل فقط؛ لم يصدر قبول فني من مدير Joker.'},
   {name:'رسام الخرائط',status:'PASS',input:'خريطة المدينة المصغرة من بيانات العالم الحية',action:'التقاط Canvas الخريطة من المشهد',output:{file:'test-results/joker-server-map.png',...map},review:'اختبار آلي ناجح لرسم الميني ماب من بيانات العالم؛ لم يصدر قبول فني من مدير Joker.'}
  );
  report.labAgents.push({name:'محرك الشخصيات',status:'PASS',input:'اختبار المشي والجري والقفز والتسلق والتزحلق والتفاعل والتصادم',action:'Playwright تفاعل مع أزرار اللعبة وقياس إحداثيات المحرك',output:report.movement,review:'اختبار آلي ناجح لقياسات الحركة والتصادم؛ لم يصدر قبول فني من مدير Joker.'});
  report.labAgents.push({name:'المراجع والمختبر',status:'PASS',input:'فحص مشهد اللعبة وأزراره والحركة والتصادم والذاكرة والصوت',action:'تنفيذ مجموعة Playwright server-side',output:{eye:'screenshot+pixel metrics',hand:'pointer control',foot:'coordinates+camera',audio:'WebAudio',memory:'reload restore',collision},review:'اختبارات QA الآلية ناجحة؛ لا تمثل مراجعة AI مستقلة أو اعتمادًا بصريًا نهائيًا.'});
  report.managerReview={status:'NOT_IMPLEMENTED',reason:'لا يوجد حتى الآن مراجع Joker مستقل متصل بسجل مهام الأفراد لإصدار قبول/رفض فني لكل مخرج؛ لا تُفسّر نتائج CI على أنها اعتماد مدير.'};
  report.senses.weather={status:'PASS',toggle:'on/off/on',note:'تم اختبار حالة طبقة الطقس داخل محرك اللعبة؛ لم يتم اعتماد جودة المطر/الثلج/الضباب بصريًا.'};
  report.senses.map={status:'PASS',file:'test-results/joker-server-map.png',...map};

  await page.getByRole('button',{name:'الصوت',exact:true}).click();
  const audio=await page.evaluate(()=>{
   const t=JokerCityTest;const events=['step','howl','thunder','rain','climb'];
   const played=events.map(kind=>t.playSound(kind));
   return {report:t.audioReport(),played};
  });
  assert.equal(audio.report.state,'running','WebAudio context must run after real sound-button gesture');
  assert.ok(audio.report.sampleRate>=8000&&audio.report.noiseRms>0.01&&audio.report.masterGain>0);
  report.senses.ear={status:'PASS',engine:'WebAudio generated effects',...audio};
  report.labAgents.push({name:'مهندس الصوت',status:'PASS',input:'مؤثرات الخطوات والذئب والرعد والمطر والتسلق',action:'تشغيل WebAudio وفحص سياق الصوت والعينة غير الصامتة',output:{sampleRate:audio.report.sampleRate,noiseRms:audio.report.noiseRms,events:audio.played.map(x=>x.kind)},review:'اختبار آلي ناجح لتوليد مؤثرات غير صامتة؛ لم يصدر قبول فني من مدير Joker.'});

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