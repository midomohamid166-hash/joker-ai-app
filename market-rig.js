(()=>{"use strict";
const scene=document.getElementById("market-scene"),dialog=document.getElementById("market-zoom-dialog"),slot=document.getElementById("market-zoom-slot"),open=document.getElementById("market-zoom"),close=document.getElementById("market-zoom-close");
if(!scene||!dialog||document.getElementById("city-canvas"))return;
const css=document.createElement("style");css.textContent=`
#market-scene{width:100%!important;height:auto!important;aspect-ratio:16/9!important;position:relative!important;top:auto!important;left:auto!important;transform:none!important;border-radius:0!important;overflow:hidden!important}
#market-scene>img{display:none!important}
#market-zoom-dialog{width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;padding:0!important}
#market-zoom-dialog>div,#market-zoom-slot{width:100%!important;height:100%!important;gap:0!important;position:relative!important}
#market-zoom-dialog #market-scene{width:var(--city-fit-w,100%)!important;height:var(--city-fit-h,auto)!important;aspect-ratio:16/9!important;max-width:100%!important;max-height:100%!important;position:relative!important;top:auto!important;left:auto!important;transform:none!important;flex:none!important}
#market-zoom-close{position:absolute!important;top:6px!important;right:6px!important;z-index:30!important;min-height:32px!important;min-width:32px!important;padding:3px 8px!important;border-radius:18px}
#city-hud{position:absolute;inset:0;z-index:12;pointer-events:none;direction:ltr;color:white;font: bold 13px system-ui}
#city-hud button{pointer-events:auto;touch-action:none;user-select:none;border:1px solid #bce8ff88;background:#10243caa;color:white;border-radius:50%;width:clamp(42px,7vw,62px);height:clamp(42px,7vw,62px);padding:0;font-size:20px}
#city-hud .pad{position:absolute;left:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,auto);gap:4px}
#city-hud .act{position:absolute;right:12px;bottom:12px;display:grid;grid-template-columns:repeat(2,auto);gap:5px}
#city-hud .stats{position:absolute;top:8px;left:8px;background:#10243ccc;border-radius:9px;padding:6px 9px;direction:rtl;max-width:65%}
#city-hud .mini{position:absolute;top:48px;right:8px;width:100px;height:65px;border:1px solid #a8d7ee88;border-radius:6px;background:#12253bba}
#city-hud .tools{position:absolute;top:8px;right:48px;display:flex;gap:4px}
#city-hud .tools button{width:30px;height:30px;font-size:14px}
@media(orientation:portrait){#market-zoom-dialog:after{content:"↻ دوّر الموبايل للأفقي";position:absolute;top:36px;left:8px;color:white;background:#152238cc;padding:4px 8px;border-radius:8px;font-size:12px;pointer-events:none}#city-hud .mini{top:80px}}
`;document.head.append(css);
const canvas=document.createElement("canvas");canvas.id="city-canvas";canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none";scene.append(canvas);const c=canvas.getContext("2d");
const hud=document.createElement("div");hud.id="city-hud";scene.append(hud);
const stats=document.createElement("div");stats.className="stats";hud.append(stats);
const mini=document.createElement("canvas");mini.className="mini";mini.width=200;mini.height=130;hud.append(mini);const mc=mini.getContext("2d");
const pad=document.createElement("div"),act=document.createElement("div"),tools=document.createElement("div");pad.className="pad";act.className="act";tools.className="tools";hud.append(pad,act,tools);
const W=2400,H=1600, obstacles=[], crystals=[{x:700,y:610},{x:1510,y:700},{x:1900,y:1100}],coins=[{x:850,y:800},{x:1300,y:950},{x:1700,y:800}],merchant={x:1120,y:620},trap={x:1350,y:850};
for(let y=180;y<1450;y+=330)for(let x=180;x<2250;x+=390){if(x>700&&x<1650&&y>400&&y<1100)continue;obstacles.push({x,y,w:190,h:125});}
obstacles.push({x:830,y:450,w:130,h:80},{x:1400,y:440,w:140,h:90},{x:1600,y:950,w:140,h:85});
let p,w,vx,vy,face,phase,wp,found,money,quest,armed,stun,weather=true,sound=false,flash=0,thunder=0,clock=0,last=0,run=false,keys={},prints=[],cam={x:0,y:0},audio=null;
function reset(){p={x:1050,y:850};w={x:900,y:900};vx=vy=0;face=1;phase=wp=0;found=money=0;quest=false;armed=false;stun=0;flash=0;thunder=4;prints=[];keys={};run=false;crystals.forEach(a=>a.got=false);coins.forEach(a=>a.got=false);}
reset();
function btn(parent,label,fn,aria){const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",aria||label);parent.append(b);if(fn)b.onclick=fn;return b;}
function move(label,key,grid){const b=btn(pad,label,null,key);b.style.gridArea=grid;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[key]=true;};b.onpointerup=b.onpointercancel=()=>keys[key]=false;return b;}
move("▲","up","1 / 2");move("◀","left","2 / 1");move("▼","down","2 / 2");move("▶","right","2 / 3");
const rb=btn(act,"جري",()=>{run=!run;rb.setAttribute("aria-pressed",String(run));});rb.setAttribute("aria-pressed","false");
btn(act,"فخ",()=>{armed=true;});
btn(act,"تاجر",()=>{if(Math.hypot(p.x-merchant.x,p.y-merchant.y)<95)quest=true;});
const rain=btn(tools,"☂",()=>{weather=!weather;flash=0;rain.setAttribute("aria-pressed",String(weather));},"المطر والصواعق");rain.setAttribute("aria-pressed","true");
const snd=btn(tools,"♩",()=>{sound=!sound;snd.setAttribute("aria-pressed",String(sound));if(sound){try{audio=audio||new AudioContext();audio.resume();}catch{sound=false;}}},"الصوت");snd.setAttribute("aria-pressed","false");
btn(tools,"↺",reset,"إعادة");
close.textContent="✕";close.setAttribute("aria-label","إغلاق المشهد");
function fitCity(){if(!dialog.open)return;const w=Math.min(slot.clientWidth,slot.clientHeight*16/9);scene.style.setProperty("--city-fit-w",w+"px");scene.style.setProperty("--city-fit-h",w*9/16+"px");} const fitObserver=new ResizeObserver(fitCity);fitObserver.observe(slot);open.addEventListener("click",()=>{fitCity();try{screen.orientation?.lock?.("landscape")?.catch(()=>{});}catch{}});
dialog.addEventListener("close",()=>{keys={};try{screen.orientation?.unlock?.();}catch{}});
window.addEventListener("keydown",e=>{if(!dialog.open)return;const k={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];if(k){e.preventDefault();keys[k]=true;}});
window.addEventListener("keyup",e=>{const k={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];if(k)keys[k]=false;});
function blocked(x,y){return x<40||y<60||x>W-40||y>H-35||obstacles.some(o=>x>o.x-18&&x<o.x+o.w+18&&y>o.y-12&&y<o.y+o.h+12);}
function step(dt){let dx=+!!keys.right-+!!keys.left,dy=+!!keys.down-+!!keys.up,n=Math.hypot(dx,dy)||1,speed=run?235:125,acc=weather?2.8:5;
vx+=(dx/n*speed-vx)*Math.min(1,dt*acc);vy+=(dy/n*speed-vy)*Math.min(1,dt*acc);
if(dx)face=Math.sign(dx);let ox=p.x,oy=p.y;if(!blocked(p.x+vx*dt,p.y))p.x+=vx*dt;else vx=0;if(!blocked(p.x,p.y+vy*dt))p.y+=vy*dt;else vy=0;
let d=Math.hypot(p.x-ox,p.y-oy);phase+=d*.12;if(d&&Math.floor(phase/3)!==Math.floor((phase-d*.12)/3))prints.push({x:p.x,y:p.y,age:0});
prints.forEach(a=>a.age+=dt);prints=prints.filter(a=>a.age<12).slice(-70);
for(const a of crystals)if(!a.got&&Math.hypot(p.x-a.x,p.y-a.y)<35){a.got=true;found++;}
for(const a of coins)if(!a.got&&Math.hypot(p.x-a.x,p.y-a.y)<35){a.got=true;money++;}
let wd=Math.hypot(p.x-w.x,p.y-w.y);if(armed&&Math.hypot(w.x-trap.x,w.y-trap.y)<55){stun=4;armed=false;}
if(stun>0)stun-=dt;else if(wd<330&&wd>38){let nx=w.x+(p.x-w.x)/wd*95*dt,ny=w.y+(p.y-w.y)/wd*95*dt;if(!blocked(nx,ny)){w.x=nx;w.y=ny;wp+=dt*9;}}
else if(wd>=330){let nx=w.x+Math.cos(clock*.4)*25*dt,ny=w.y+Math.sin(clock*.4)*25*dt;if(!blocked(nx,ny)){w.x=nx;w.y=ny;wp+=dt*2;}}
if(weather){thunder-=dt;if(thunder<=0){flash=.22;thunder=5+Math.random()*7;if(sound&&audio){try{let o=audio.createOscillator(),g=audio.createGain();o.type="triangle";o.frequency.value=65;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.7);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.7);}catch{}}}}flash=Math.max(0,flash-dt);
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function building(o){rect(o.x+9,o.y+12,o.w,o.h,"#24384e66");rect(o.x,o.y,o.w,o.h,"#6b8fa7");rect(o.x+5,o.y+8,o.w-10,o.h-12,"#93b7c7");rect(o.x-8,o.y-13,o.w+16,24,"#d9eff6");for(let i=15;i<o.w-10;i+=40){rect(o.x+i,o.y+27,23,28,"#38536d");rect(o.x+i+3,o.y+30,17,20,"#ffc76e");}rect(o.x+o.w*.4,o.y+o.h-36,30,36,"#42586c");}
function actor(x,y,wolf,ph){let scale=.83+y/H*.28,walk=wolf?1:Math.min(1,Math.hypot(vx,vy)/100);c.save();c.translate(x,y);c.scale(scale*(wolf?1:face),scale);ellipse(0,1,wolf?25:18,5,"#1c344b66");let swing=Math.sin(ph)*8*walk;for(let i of [-1,1]){rect(i*8-4,-23,8,22,i<0?"#748aa4":"#c4d4e2");ellipse(i*8+i*swing,0,8,3,"#e3b34c");}if(wolf){ellipse(0,-20,23,12,"#9bb9ca");ellipse(19,-28,12,10,"#c8dbe4");rect(13,-41,6,12,"#829db0");rect(24,-40,5,12,"#829db0");ellipse(25,-29,2,2,"#4be1ff");}else{rect(-15,-49,25,31,"#7146a0");rect(-9,-45,22,24,"#b8c9d9");for(let i of [-1,1])rect(i*13-3,-42,7,20,"#aebfd1");ellipse(2,-54,11,12,"#172536");ellipse(8,-55,2,2,"#5aeaff");rect(-10,-68,22,8,"#edc45c");}if(flash>0)ellipse(0,-35,5,3,"#fff9bb");c.restore();}
function draw(){let b=scene.getBoundingClientRect();if(!b.width||!b.height)return;let dpr=Math.min(1.5,devicePixelRatio||1),cw=Math.round(b.width*dpr),ch=Math.round(b.height*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
let zoom=Math.max(.65,Math.min(1.2,b.width/800)),vw=b.width/zoom,vh=b.height/zoom;cam.x=Math.max(0,Math.min(W-vw,p.x-vw/2));cam.y=Math.max(0,Math.min(H-vh,p.y-vh/2));c.setTransform(dpr*zoom,0,0,dpr*zoom,-cam.x*dpr*zoom,-cam.y*dpr*zoom);
rect(0,0,W,H,"#b7d9e8");rect(680,380,1000,760,"#a0c9dd");for(let x=0;x<W;x+=80)rect(x,0,2,H,"#a5c9db");for(let y=0;y<H;y+=80)rect(0,y,W,2,"#a5c9db");
for(const o of obstacles)building(o);
for(let x=100;x<W;x+=230)for(let y=100;y<H;y+=240){rect(x,y-42,5,42,"#48596a");ellipse(x+2,y-43,9,11,"#ffc76c");if(weather)ellipse(x+12,y+8,28,7,"#79acc6aa");}
for(const a of prints)ellipse(a.x,a.y,5,2,"#6b98b2aa");
for(const a of crystals)if(!a.got){c.fillStyle="#44e9ff";c.beginPath();c.moveTo(a.x,a.y-24);c.lineTo(a.x+10,a.y-8);c.lineTo(a.x,a.y);c.lineTo(a.x-10,a.y-8);c.fill();}
for(const a of coins)if(!a.got)ellipse(a.x,a.y-8,8,10,"#f9c84f");
rect(merchant.x-13,merchant.y-38,26,38,"#b16b53");ellipse(merchant.x,merchant.y-43,11,11,"#e4bc93");
if(armed)ellipse(trap.x,trap.y,19,5,"#f4a94d");
if(w.y<p.y){actor(w.x,w.y,true,wp);actor(p.x,p.y,false,phase);}else{actor(p.x,p.y,false,phase);actor(w.x,w.y,true,wp);}
c.setTransform(dpr,0,0,dpr,0,0);
if(weather){c.strokeStyle="#d6f3ff88";c.lineWidth=1;for(let i=0;i<85;i++){let x=(i*137+clock*75)%b.width,y=(i*83+clock*270)%b.height;c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+13);c.stroke();}for(let i=0;i<12;i++){let x=(i*173)%b.width,y=(i*97)%b.height;ellipse(x,y,3+Math.sin(clock*5+i)*2,1,"#e6faffaa");}if(flash>0)rect(0,0,b.width,b.height,"#e7f5ff66");}
stats.textContent="💎 "+found+"  🪙 "+money+" | "+(quest?"اجمع الكريستال":"قابل التاجر");
mc.clearRect(0,0,200,130);mc.fillStyle="#728ca0";for(const o of obstacles)mc.fillRect(o.x/W*200,o.y/H*130,o.w/W*200,o.h/H*130);for(const a of crystals)if(!a.got){mc.fillStyle="#53efff";mc.fillRect(a.x/W*200,a.y/H*130,5,5);}mc.fillStyle="#ffce66";mc.fillRect(merchant.x/W*200,merchant.y/H*130,5,5);mc.fillStyle="white";mc.fillRect(p.x/W*200,p.y/H*130,5,5);
}
function frame(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;if(dialog.open){clock+=dt;step(dt);draw();}requestAnimationFrame(frame);}requestAnimationFrame(frame);
window.JokerCityTest={reset,step,blocked,state:()=>({p:{...p},w:{...w},found,money,quest,armed,stun,weather,sound,flash}),setKey:(k,v)=>keys[k]=v,place:(x,y)=>{p={x,y};vx=vy=0;},placeWolf:(x,y)=>{w={x,y};},camera:()=>({...cam}),lightning:()=>{thunder=0;},interact:()=>{if(Math.hypot(p.x-merchant.x,p.y-merchant.y)<95)quest=true;},trap:()=>{armed=true;}};
})();