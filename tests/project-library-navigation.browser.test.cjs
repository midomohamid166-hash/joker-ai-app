const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto('http://127.0.0.1:8765/projects.html');
  await page.evaluate(()=>{
   localStorage.setItem('joker.studio.v2',JSON.stringify([{id:'p-one',spec:{name:'برنامج أول',pages:['الرئيسية','المخزون'],fields:[{name:'الاسم',type:'text'}],login:false}},{id:'p-two',spec:{name:'برنامج ثان',pages:['الرئيسية','الطلبات'],fields:[{name:'الاسم',type:'text'}],login:false}}]));
   localStorage.setItem('joker.game.projects.v2',JSON.stringify([{id:'g-one',name:'لعبة أولى',html:'<!doctype html><html><body><h1>لعبة أولى</h1></body></html>'},{id:'g-two',name:'لعبة ثانية',html:'<!doctype html><html><body><h1>لعبة ثانية</h1></body></html>'}]));
  });
  await page.reload();
  await page.locator('#programs article').filter({hasText:'برنامج ثان'}).getByRole('button',{name:'فتح استوديو البرامج'}).click();
  await page.waitForURL('**/program-studio.html?project=p-two');
  assert.equal(await page.locator('#saved').inputValue(),'p-two');
  await page.locator('#preview').waitFor({state:'visible'});
  await page.goto('http://127.0.0.1:8765/projects.html');
  await page.locator('#games article').filter({hasText:'لعبة ثانية'}).getByRole('button',{name:'فتح استوديو الألعاب'}).click();
  await page.waitForURL('**/game-studio.html?project=g-two*');
  assert.equal(await page.locator('#saved').inputValue(),'g-two');
  await page.frameLocator('#frame').getByRole('heading',{name:'لعبة ثانية'}).waitFor();
  console.log('PASS selected program and game open directly from project library');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
