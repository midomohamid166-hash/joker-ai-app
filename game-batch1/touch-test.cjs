const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await page.goto('file://'+process.cwd()+'/game-batch1/index.html');const c=await page.context().newCDPSession(page);let active=new Map();let id=0;
async function touch(type){await c.send('Input.dispatchTouchEvent',{type,touchPoints:[...active.values()]})}
async function down(k){let b=await page.locator('[data-key="'+k+'"]').boundingBox();let n=++id;active.set(k,{x:b.x+b.width/2,y:b.y+b.height/2,id:n});await touch('touchStart')}
async function up(k){active.delete(k);await touch(active.size?'touchEnd':'touchEnd')}
const snap=()=>page.evaluate(()=>gameTest.snapshot());const wait=ms=>page.waitForTimeout(ms);
let s=await snap();await down('right');await wait(220);let t=await snap();assert.ok(t.p.x>s.p.x+20,'right held');await up('right');await wait(100);let u=await snap();await wait(150);assert.equal((await snap()).p.x,u.p.x,'release stops');
await down('left');await wait(150);let v=await snap();assert.ok(v.p.x<u.p.x-15,'left held');await up('left');
await down('jump');await wait(70);await up('jump');let j=await snap();assert.equal(j.p.jumps,1);await down('jump');await wait(40);await up('jump');assert.equal((await snap()).p.jumps,2);
await down('attack');await wait(30);assert.ok((await snap()).p.attack>0);await up('attack');
await down('dash');await wait(30);assert.ok((await snap()).p.cool>0);await up('dash');
await page.reload();await wait(500);await down('right');await down('jump');await wait(100);let m=await snap();assert.ok(m.p.x>80&&m.p.vy<0,'simultaneous movement and jump');await up('jump');await up('right');
await page.screenshot({path:'game-batch1/touch-mobile.png'});console.log('PASS real CDP touch: right left hold release jump double jump attack dash simultaneous movement+jump');await browser.close()})().catch(e=>{console.error(e);process.exit(1)});