(()=>{"use strict";
const scene=document.getElementById("market-scene"),dialog=document.getElementById("market-zoom-dialog"),slot=document.getElementById("market-zoom-slot"),open=document.getElementById("market-zoom"),close=document.getElementById("market-zoom-close");
if(!scene||!dialog||document.getElementById("city-canvas"))return;
const css=document.createElement("style");css.textContent=`
#market-scene{width:100%!important;height:auto!important;aspect-ratio:16/9!important;position:relative!important;top:auto!important;left:auto!important;transform:none!important;border-radius:0!important;overflow:hidden!important}
#market-scene>img{display:none!important}
#market-zoom-dialog{width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;padding:0!important}
#market-zoom-dialog>div,#market-zoom-slot{width:100%!important;height:100%!important;gap:0!important;position:relative!important;display:block!important} #market-zoom-dialog{overflow:hidden!important;background:#142537!important;border:0!important} #market-zoom-slot{padding:0!important}
#market-zoom-dialog #market-scene{width:100%!important;height:100%!important;aspect-ratio:auto!important;max-width:100%!important;max-height:100%!important;position:relative!important;top:auto!important;left:auto!important;transform:none!important;flex:none!important}
#market-zoom-close{position:absolute!important;top:6px!important;right:6px!important;z-index:30!important;min-height:32px!important;min-width:32px!important;padding:3px 8px!important;border-radius:18px}
#city-hud{position:absolute;inset:0;z-index:12;pointer-events:none;direction:ltr;color:white;font: bold 13px system-ui}
#city-hud button{pointer-events:auto;touch-action:none;user-select:none;border:1px solid #bce8ff88;background:#10243caa;color:white;border-radius:50%;width:clamp(34px,8vw,46px);height:clamp(34px,8vw,46px);padding:0;font-size:16px}
#city-hud .pad{position:absolute;left:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,auto);gap:4px}
#city-hud .act{position:absolute;right:12px;bottom:12px;display:grid;grid-template-columns:repeat(2,auto);gap:8px}
#city-hud .act button:first-child{grid-column:1 / 3;justify-self:center} #city-hud .stats{position:absolute;top:8px;left:8px;background:#10243cee;border-radius:9px;padding:6px 9px;direction:rtl;max-width:65%}
#city-hud .mini{position:absolute;top:48px;right:8px;width:72px;height:47px;border:1px solid #a8d7ee88;border-radius:6px;background:#12253bba}
#city-hud .tools{position:absolute;top:8px;right:48px;display:flex;gap:4px}
#city-hud .tools button{width:30px;height:30px;font-size:14px}
@media(orientation:portrait){#city-hud .mini{top:50px} #city-hud .pad{left:8px;bottom:12px} #city-hud .act{right:8px;bottom:12px}}
`;document.head.append(css);
const canvas=document.createElement("canvas");canvas.id="city-canvas";canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none";scene.append(canvas);const c=canvas.getContext("2d");
const hud=document.createElement("div");hud.id="city-hud";scene.append(hud);
const stats=document.createElement("div");stats.className="stats";hud.append(stats);
const mini=document.createElement("canvas");mini.className="mini";mini.width=200;mini.height=130;hud.append(mini);const mc=mini.getContext("2d");
const pad=document.createElement("div"),act=document.createElement("div"),tools=document.createElement("div");pad.className="pad";act.className="act";tools.className="tools";hud.append(pad,act,tools);
const W=7600,H=5200, obstacles=[], crystals=[{x:700,y:610},{x:1510,y:700},{x:1900,y:1100}],coins=[{x:850,y:800},{x:1300,y:950},{x:1700,y:800}],merchant={x:1120,y:620},trap={x:1350,y:850};
for(let y=180;y<H-160;y+=330)for(let x=180;x<W-180;x+=390){if(x>700&&x<1650&&y>400&&y<1100)continue;obstacles.push({x,y,w:155+(Math.floor(x+y)%65),h:115+(Math.floor(x/390)%3)*12});}
obstacles.push({x:830,y:450,w:130,h:80},{x:1400,y:440,w:140,h:90},{x:1600,y:950,w:140,h:85});
let inventory=0,tradePanel=null;let rootDirection="down"; let altitude=0, jump=0, slide=0, action="", actionTime=0, inside=null, volume=.55, rainPower=.7;let p,w,vx,vy,face,phase,wp,found,money,quest,armed,stun,weather=true,sound=false,flash=0,thunder=0,clock=0,last=0,run=false,keys={},prints=[],cam={x:0,y:0},audio=null;
function reset(){p={x:1050,y:850};w={x:900,y:900};vx=vy=0;face=1;phase=wp=0;rootDirection="down";found=money=0;quest=false;armed=false;stun=0;weather=true;sound=false;flash=0;thunder=4;prints=[];keys={};run=false;altitude=jump=slide=actionTime=0;action="";inside=null;inventory=0;if(tradePanel){tradePanel.remove();tradePanel=null;}crystals.forEach(a=>a.got=false);coins.forEach(a=>a.got=false);}
reset();
const memoryKey="joker.city.runtime.v1";let lastMemoryWrite=0;
function saveMemory(){try{const value={version:1,savedAt:new Date().toISOString(),p:{...p},w:{...w},found,money,quest,weather,run,altitude,jump,slide};localStorage.setItem(memoryKey,JSON.stringify(value));return value;}catch{return null;}}
function restoreMemory(){try{const value=JSON.parse(localStorage.getItem(memoryKey)||"null");if(!value||value.version!==1||!value.p||!Number.isFinite(value.p.x)||!Number.isFinite(value.p.y)||value.p.x<0||value.p.x>W||value.p.y<0||value.p.y>H)return false;p={x:value.p.x,y:value.p.y};if(value.w&&Number.isFinite(value.w.x)&&Number.isFinite(value.w.y))w={x:Math.max(0,Math.min(W,value.w.x)),y:Math.max(0,Math.min(H,value.w.y))};found=Math.max(0,Number(value.found)||0);money=Math.max(0,Number(value.money)||0);quest=!!value.quest;weather=value.weather!==false;run=!!value.run;altitude=Math.max(0,Math.min(120,Number(value.altitude)||0));jump=0;slide=0;lastMemoryWrite=performance.now();return true;}catch{return false;}}
const memoryRestored=restoreMemory();window.addEventListener("pagehide",saveMemory);
function btn(parent,label,fn,aria){const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",aria||label);parent.append(b);if(fn)b.onclick=fn;return b;}
function move(label,key,grid){const b=btn(pad,label,null,key);b.style.gridArea=grid;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[key]=true;};b.onpointerup=b.onpointercancel=()=>keys[key]=false;return b;}
move("▲","up","1 / 2");move("◀","left","2 / 1");move("▼","down","2 / 2");move("▶","right","2 / 3");
const rb=btn(act,"جري",()=>{run=!run;rb.setAttribute("aria-pressed",String(run));});rb.setAttribute("aria-pressed","false");
btn(act,"قفز",()=>actMove("jump"));btn(act,"تسلق",()=>actMove("climb"));btn(act,"تفاعل",()=>actMove("use"));btn(act,"تزحلق",()=>actMove("slide"));
btn(tools,"فخ",()=>{armed=true;effect("door");});
const rain=btn(tools,"☂",()=>{weather=!weather;flash=0;rain.setAttribute("aria-pressed",String(weather));},"المطر والصواعق");rain.setAttribute("aria-pressed","true");
const snd=btn(tools,"♪",()=>{sound=!sound;snd.setAttribute("aria-pressed",String(sound));if(sound)startAudio();else if(master)master.gain.value=0;},"الصوت");snd.setAttribute("aria-pressed","false");
btn(tools,"+",()=>{volume=Math.min(1,volume+.15);if(master&&sound)master.gain.value=volume;},"رفع الصوت");
btn(tools,"−",()=>{volume=Math.max(0,volume-.15);if(master&&sound)master.gain.value=volume;},"خفض الصوت");
btn(tools,"↺",()=>{reset();rain.setAttribute("aria-pressed","true");snd.setAttribute("aria-pressed","false");},"إعادة");
let master=null, noise=null, ambience=null, wind=null, nextStep=0, nextWolf=0, nextHowl=0;
function startAudio(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();if(!master){master=audio.createGain();master.gain.value=volume;master.connect(audio.destination);let n=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=n;ambience=bed(1800,.035);wind=bed(170,.045);}master.gain.value=volume;}catch{sound=false;}}
function bed(freq,gain){let src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();src.buffer=noise;src.loop=true;f.type="lowpass";f.frequency.value=freq;g.gain.value=gain;src.connect(f);f.connect(g);g.connect(master);src.start();return g;}
function effect(kind,pan=0){if(!sound||!audio||!master)return;let now=audio.currentTime,g=audio.createGain(),panner=audio.createStereoPanner?audio.createStereoPanner():null;g.connect(panner||master);if(panner){panner.pan.value=Math.max(-1,Math.min(1,pan));panner.connect(master);}let dur={step:.13,run:.10,climb:.28,jump:.23,slide:.5,door:.38,thunder:2,howl:1.7,bark:.28,wolfstep:.15,trade:.55}[kind]||.2;g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(kind==="thunder"?.6:kind==="howl"?.18:.12,now+.025);g.gain.exponentialRampToValueAtTime(.001,now+dur);let src;if(["howl","bark","trade"].includes(kind)){src=audio.createOscillator();src.type="triangle";let f=kind==="howl"?310:kind==="bark"?180:220;src.frequency.setValueAtTime(f,now);src.frequency.linearRampToValueAtTime(kind==="howl"?490:f*.65,now+dur*.7);src.connect(g);}else{src=audio.createBufferSource();src.buffer=noise;let f=audio.createBiquadFilter();f.type="lowpass";f.frequency.value=kind==="thunder"?110:kind==="step"?750:kind==="slide"?2300:450;src.connect(f);f.connect(g);}src.start(now);src.stop(now+dur);src.onended=()=>{g.disconnect();if(panner)panner.disconnect();};}
function showTrade(){if(tradePanel){tradePanel.remove();tradePanel=null;return;}tradePanel=document.createElement("div");tradePanel.style.cssText="position:absolute;z-index:25;top:35%;left:50%;transform:translateX(-50%);background:#182a3e;color:white;padding:12px;border-radius:12px;direction:rtl;display:grid;gap:6px";hud.append(tradePanel);let label=document.createElement("div");tradePanel.append(label);const refresh=()=>label.textContent="التاجر • رصيد "+money+" • بضاعة "+inventory;refresh();function item(name,fn){let b=document.createElement("button");b.textContent=name;b.style.cssText="padding:7px;border-radius:6px;background:#34516b;color:white";b.onclick=fn;tradePanel.append(b);}item("شراء (عملة)",()=>{if(money>0){money--;inventory++;effect("trade");refresh();}});item("بيع (عملة)",()=>{if(inventory>0){inventory--;money++;effect("trade");refresh();}});item("إغلاق",()=>{tradePanel.remove();tradePanel=null;});}
function actMove(k){if(k==="jump"){if(jump<=0){jump=.8;action="jump";actionTime=.8;effect("jump");}}else if(k==="slide"){slide=.85;effect("slide");}else if(k==="climb"){let near=obstacles.find(o=>p.x>o.x-55&&p.x<o.x+o.w+55&&p.y>o.y-55&&p.y<o.y+o.h+55);if(near){altitude=altitude?0:85;effect("climb");}}else{if(tradePanel){tradePanel.remove();tradePanel=null;}else if(inside){p.x=inside.x+inside.w/2;p.y=inside.y+inside.h+25;inside=null;effect("door");}else{let near=obstacles.find(o=>Math.hypot(p.x-(o.x+o.w/2),p.y-(o.y+o.h))<85);if(near){inside=near;p.x=near.x+near.w/2;p.y=near.y+near.h/2;effect("door");}else if(Math.hypot(p.x-merchant.x,p.y-merchant.y)<100){quest=true;showTrade();effect("trade");}}}action=k;actionTime=k==="jump"?.8:.7;}

close.textContent="✕";close.setAttribute("aria-label","إغلاق المشهد");
function fitCity(){if(!dialog.open)return;scene.style.setProperty("--city-fit-w",slot.clientWidth+"px");scene.style.setProperty("--city-fit-h",slot.clientHeight+"px");} const fitObserver=new ResizeObserver(fitCity);fitObserver.observe(slot);open.addEventListener("click",()=>{fitCity();});
dialog.addEventListener("close",()=>{keys={};try{screen.orientation?.unlock?.();}catch{}});
window.addEventListener("keydown",e=>{if(!dialog.open)return;const k={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];if(k){e.preventDefault();keys[k]=true;}});
window.addEventListener("keyup",e=>{const k={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];if(k)keys[k]=false;});
function blocked(x,y){return x<40||y<60||x>W-40||y>H-35||obstacles.some(o=>x>o.x-18&&x<o.x+o.w+18&&y>o.y-12&&y<o.y+o.h+12);}
function step(dt){let dx=+!!keys.right-+!!keys.left,dy=+!!keys.down-+!!keys.up,n=Math.hypot(dx,dy)||1,speed=slide>0?300:run?235:125,acc=12;
vx+=(dx/n*speed-vx)*Math.min(1,dt*acc);vy+=(dy/n*speed-vy)*Math.min(1,dt*acc);
p.x=Math.max(40,Math.min(W-40,p.x));p.y=Math.max(60,Math.min(H-35,p.y));if(dx)face=Math.sign(dx); if(dy)rootDirection=dy>0?"down":"up"; if(dx)rootDirection=dx>0?"right":"left";let ox=p.x,oy=p.y;if((altitude>0||inside||jump>0)||!blocked(p.x+vx*dt,p.y))p.x+=vx*dt;else vx=0;if((altitude>0||inside||jump>0)||!blocked(p.x,p.y+vy*dt))p.y+=vy*dt;else vy=0;
jump=Math.max(0,jump-dt);slide=Math.max(0,slide-dt);actionTime=Math.max(0,actionTime-dt);if(!actionTime)action="";let d=Math.hypot(p.x-ox,p.y-oy); if(d&&clock>=nextStep){effect(slide?"slide":run?"run":"step");nextStep=clock+(run?.22:.34);}phase+=d*.12;if(d&&Math.floor(phase/3)!==Math.floor((phase-d*.12)/3))prints.push({x:p.x,y:p.y,age:0});
prints.forEach(a=>a.age+=dt);prints=prints.filter(a=>a.age<12).slice(-70);
for(const a of crystals)if(!a.got&&Math.hypot(p.x-a.x,p.y-a.y)<35){a.got=true;found++;}
for(const a of coins)if(!a.got&&Math.hypot(p.x-a.x,p.y-a.y)<35){a.got=true;money++;}
let wd=Math.hypot(p.x-w.x,p.y-w.y);if(armed&&Math.hypot(w.x-trap.x,w.y-trap.y)<55){stun=4;armed=false;}
if(sound&&ambience){ambience.gain.value=weather?.025+rainPower*.045:0;wind.gain.value=.025;} if(sound&&wd<650&&clock>=nextWolf){effect("wolfstep",(w.x-p.x)/400);nextWolf=clock+.5;}if(sound&&clock>=nextHowl){if(wd<800)effect(Math.random()<.7?"howl":"bark",(w.x-p.x)/400);nextHowl=clock+12+Math.random()*15;} if(stun>0)stun-=dt;else if(wd<330&&wd>95){let nx=w.x+(p.x-w.x)/wd*95*dt,ny=w.y+(p.y-w.y)/wd*95*dt;if(!blocked(nx,ny)){w.x=nx;w.y=ny;wp+=dt*9;}}
else if(wd>=330){let nx=w.x+Math.cos(clock*.4)*25*dt,ny=w.y+Math.sin(clock*.4)*25*dt;if(!blocked(nx,ny)){w.x=nx;w.y=ny;wp+=dt*2;}}
if(weather){thunder-=dt;if(thunder<=0){flash=.22;thunder=5+Math.random()*7;if(sound&&audio){effect("thunder");try{let o=audio.createOscillator(),g=audio.createGain();o.type="triangle";o.frequency.value=65;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.7);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.7);}catch{}}}}flash=Math.max(0,flash-dt);
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function poly(points,fill){c.fillStyle=fill;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function line(x,y,xx,yy,col,width=2){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();}

function softShadow(x,y,rx,ry){const g=c.createRadialGradient(x,y,1,x,y,Math.max(rx,ry));g.addColorStop(0,"#07142670");g.addColorStop(.52,"#10253c35");g.addColorStop(1,"rgba(16,37,60,0)");c.fillStyle=g;c.fillRect(x-rx,y-ry,rx*2,ry*2);}
function glow(x,y,r,color,intensity=1){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(.28,color);g.addColorStop(1,"rgba(0,0,0,0)");c.save();c.globalAlpha=Math.max(0,Math.min(1,intensity));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function drawSmoke(x,y){for(let i=0;i<4;i++){const age=(clock*.19+i*.24)%1,px=x+Math.sin(clock*.7+i)*7,py=y-age*54,r=4+age*9;c.save();c.globalAlpha=(1-age)*.24;const g=c.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,"#dce8ee");g.addColorStop(1,"rgba(220,232,238,0)");c.fillStyle=g;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();c.restore();}}
function drawGroundReflections(vw,vh){
 const left=Math.max(0,cam.x-80),right=Math.min(W,cam.x+vw+80),top=2700,bottom=2820;
 c.save();c.beginPath();for(let x=left;x<=right;x+=20){const y=top+Math.sin(x*.0018+clock*.12)*8;if(x===left)c.moveTo(x,y);else c.lineTo(x,y);}for(let x=right;x>=left;x-=20)c.lineTo(x,bottom+Math.sin(x*.0018+clock*.12)*8);c.closePath();
 const ice=c.createLinearGradient(0,top,0,bottom);ice.addColorStop(0,"#a8e4f0b8");ice.addColorStop(.42,"#689eb8a8");ice.addColorStop(1,"#294a68c0");c.fillStyle=ice;c.fill();c.strokeStyle="#d9f7ff88";c.lineWidth=2;c.stroke();
 for(let x=Math.floor(left/190)*190;x<right;x+=190){const y=top+Math.sin(x*.0018+clock*.12)*8+14;c.save();c.globalAlpha=.22;c.translate(0,2*y+55);c.scale(1,-1);glow(x+42,y-8,48,"#ffc66d",.8);c.fillStyle="#f8d89a";c.fillRect(x+37,y-9,10,22);c.restore();c.save();c.globalAlpha=.16;const rg=c.createLinearGradient(x,y+10,x,y+100);rg.addColorStop(0,"#e7fbff");rg.addColorStop(1,"rgba(231,251,255,0)");c.fillStyle=rg;c.fillRect(x+34,y+10,16,90);c.restore();}
 c.restore();
 for(let y=Math.max(180,Math.floor((cam.y-180)/330)*330+180);y<cam.y+vh+120;y+=330){const g=c.createLinearGradient(0,y+8,0,y+94);g.addColorStop(0,"rgba(113,190,220,.18)");g.addColorStop(.5,"rgba(38,83,112,.11)");g.addColorStop(1,"rgba(160,215,230,.04)");c.fillStyle=g;c.fillRect(left,y+8,right-left,86);for(let x=Math.floor(left/230)*230+100;x<right;x+=230){const rg=c.createLinearGradient(x,y+12,x,y+82);rg.addColorStop(0,"rgba(255,204,116,.22)");rg.addColorStop(1,"rgba(255,204,116,0)");c.fillStyle=rg;c.fillRect(x-12,y+12,25,70);}}
}
function drawAtmosphericFog(vw,vh){
 c.save();
 const horizon=c.createLinearGradient(0,cam.y+vh*.12,0,cam.y+vh*.78);
 horizon.addColorStop(0,"rgba(178,201,216,.02)");horizon.addColorStop(.42,"rgba(178,201,216,.17)");horizon.addColorStop(1,"rgba(178,201,216,0)");
 c.fillStyle=horizon;c.fillRect(cam.x,cam.y,vw,vh);
 for(let i=0;i<5;i++){
  const x=cam.x+((i*211+clock*(10+i*2))%(vw+220))-110;
  const y=cam.y+vh*(.48+(i%3)*.13)+Math.sin(clock*.22+i)*12;
  const r=105+i*24,g=c.createRadialGradient(x,y,4,x,y,r);
  g.addColorStop(0,"rgba(190,211,222,.13)");g.addColorStop(.55,"rgba(181,204,218,.075)");g.addColorStop(1,"rgba(181,204,218,0)");
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*.34,0,0,Math.PI*2);c.fill();
 }
 const near=c.createRadialGradient(p.x,p.y,Math.min(vw,vh)*.24,p.x,p.y,Math.max(vw,vh)*.9);
 near.addColorStop(0,"rgba(193,215,226,0)");near.addColorStop(.72,"rgba(193,215,226,.035)");near.addColorStop(1,"rgba(193,215,226,.13)");
 c.fillStyle=near;c.fillRect(cam.x,cam.y,vw,vh);c.restore();
}
function drawWeatherLayers(width,height){
 const wind=Math.sin(clock*.31)*8+Math.sin(clock*.13)*4;
 const layers=[
  {count:105,speed:.48,size:1,alpha:.2,slant:2,drift:wind*.35},
  {count:78,speed:1,size:1.7,alpha:.42,slant:5,drift:wind*.72},
  {count:46,speed:1.72,size:2.8,alpha:.68,slant:9,drift:wind*1.2}
 ];
 for(let n=0;n<layers.length;n++){
  const layer=layers[n];c.save();c.globalAlpha=layer.alpha;c.strokeStyle="#e2f7ff";c.lineWidth=layer.size*.72;
  for(let i=0;i<layer.count;i++){
   const x=((i*137-clock*(24+layer.speed*19)-layer.drift*clock+n*31)%width+width)%width;
   const y=(i*83+clock*205*layer.speed+n*17)%height;
   c.beginPath();c.moveTo(x,y);c.lineTo(x-layer.slant,y+10+layer.speed*8);c.stroke();
  }
  c.restore();c.save();c.globalAlpha=layer.alpha*.72;
  for(let i=0;i<18+n*14;i++){
   const x=(i*173+clock*13*layer.speed)%width,y=(i*97+clock*31*layer.speed)%height;
   ellipse(x,y,layer.size*1.65,layer.size*.72,"#f0fbff");
  }
  c.restore();
 }
 if(flash>0){
  c.save();c.globalCompositeOperation="screen";
  const strength=Math.min(.78,Math.pow(Math.max(0,flash/.22),1.45)*.72);
  c.globalAlpha=strength;
  const wash=c.createLinearGradient(width*.7,0,width*.25,height);
  wash.addColorStop(0,"rgba(242,250,255,.96)");wash.addColorStop(.42,"rgba(192,218,240,.62)");wash.addColorStop(1,"rgba(104,145,190,.28)");
  rect(0,0,width,height,wash);
  const boltX=width*.68;
  const bolt=c.createRadialGradient(boltX,height*.12,2,boltX,height*.18,width*.72);
  bolt.addColorStop(0,"rgba(255,255,255,.6)");bolt.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=bolt;c.fillRect(0,0,width,height);
  c.strokeStyle="#f8fdff";c.lineWidth=3;c.beginPath();c.moveTo(boltX,0);c.lineTo(width*.64,height*.13);c.lineTo(width*.71,height*.15);c.lineTo(width*.61,height*.3);c.stroke();
  c.restore();
 }
}

function building(o){
let {x,y,w,h}=o,style=Math.floor((x+y)/70)%4,wall=["#826f79","#647c91","#887d67","#587d82"][style],roof=["#47546d","#394b63","#5d5262","#40576a"][style];
softShadow(x+w/2,y+h+10,w*.72,28);rect(x,y,w,h,wall); for(let yy=5;yy<h;yy+=8)for(let xx=(yy%16?0:9);xx<w;xx+=19){rect(x+xx,y+yy,Math.min(16,w-xx),1,"#d5c8bd55");}
poly([[x+w,y],[x+w+13,y-12],[x+w+13,y+h-10],[x+w,y+h]],"#34475d");
poly([[x-5,y],[x+12,y-20],[x+w+13,y-20],[x+w+4,y]],roof);
rect(x-4,y,w+8,7,"#c5d8df");rect(x+4,y+9,w-8,3,"#3c5267");
for(let j=0;j<2;j++)for(let i=12;i<w-24;i+=34){let yy=y+17+j*32;const warm=(i+style*7)%3!==0;glow(x+i+11,yy+9,38,warm?"#ffc66d":"#76d9ff",.32+.10*Math.sin(clock*2+i));rect(x+i-2,yy-2,27,24,"#34465c");rect(x+i,yy,23,19,warm?"#f2c77c":"#6e9cb4");poly([[x+i,yy],[x+i+6,yy],[x+i+3,yy+16],[x+i,yy+19]],"#c9a890");poly([[x+i+23,yy],[x+i+17,yy],[x+i+20,yy+16],[x+i+23,yy+19]],"#c9a890");line(x+i+11,yy,x+i+11,yy+19,"#536579",2);rect(x+i-3,yy+20,29,3,"#b3c6cf");}
let sy=y+h-29;rect(x+6,sy,w-12,29,"#304557");rect(x+12,sy+5,w-24,20,"#d6a263");
for(let i=0;i<w-10;i+=12)rect(x+6+i,sy-5,11,8,i%24?"#e8d1a5":["#ad5261","#427f9a","#ae7946","#497f78"][style]);
rect(x+w*.43,sy+6,20,23,"#30475b");rect(x+w*.43+3,sy+8,14,15,"#87b5c7");
rect(x+8,y-12,18,8,"#a8bac5");rect(x+w-32,y-34,12,22,"#635765");rect(x+w-35,y-35,18,4,"#d2e1e8");glow(x+w-26,y-42,42,"#ffb85d",.42+.12*Math.sin(clock*2.3+x));drawSmoke(x+w-26,y-43);ellipse(x+w-26,y-42,8,5,"#a9b7c088");rect(x+4,y+2,w-8,3,"#e1edf2");rect(x+w-35,y-15,23,10,"#63788b");
for(let k=0;k<3;k++){let xx=x+18+k*(w-35)/3;rect(xx,y-17,12,5,"#283e52");rect(xx+2,y-19,8,3,"#95b5c2");}
rect(x+5,y+h-3,w-10,3,"#d3b78b");
for(let i=0;i<2;i++){let xx=x+8+i*(w-30);rect(xx,sy+20,12,6,"#6c493c");ellipse(xx+6,sy+18,7,5,"#497b64");}
const distance=Math.hypot(x+w/2-p.x,y+h/2-p.y),fade=Math.max(0,Math.min(.48,(distance-260)/1650*.48));
if(fade>0){c.save();c.globalAlpha=fade;c.fillStyle="#b9cbd7";c.fillRect(x-7,y-38,w+26,h+48);c.restore();}
}
function actor(x,y,wolf,ph){
let speed=Math.min(1,Math.hypot(vx,vy)/125),swing=Math.sin(ph)*speed,bob=Math.abs(Math.cos(ph))*3*speed;
c.save();c.translate(x,y);c.scale(wolf?1.25:1.8,wolf?1.25:1.8);softShadow(0,1,wolf?38:31,15);
if(wolf){c.translate(0,-Math.abs(Math.cos(ph))*2);c.scale(w.x>p.x?-1:1,1);line(-20,-20,-35,-30,"#71889e",6);for(let i of [-1,1])line(i*12,-16,i*12+Math.sin(ph+i)*5,0,"#71889e",7);ellipse(0,-20,24,13,"#8fa9bd");ellipse(20,-29,13,11,"#c6d9e4");poly([[9,-35],[12,-48],[20,-36],[25,-48],[29,-34]],"#8ca6bc");ellipse(25,-30,3,2,"#5be8ff");ellipse(32,-26,4,3,"#263b50");c.restore();return;}
let side=rootDirection==="left"||rootDirection==="right",back=rootDirection==="up",sl=slide>0,air=jump>0?Math.sin(jump/.8*Math.PI)*48:0;
c.translate(0,-bob-altitude-air);if(side)c.scale(face,1);if(sl){c.translate(0,4);c.rotate(.38);}
let stride=swing*12,lean=speed*3,cloak=back?"#593b78":"#75469a";
poly([[-13,-49],[11,-49],[20+stride*.25,-13],[-21+stride*.25,-13]],"#382b55");
poly([[-12,-48],[10,-48],[17+stride*.25,-16],[-17+stride*.25,-16]],cloak);
line(-12,-45,-17+stride*.25,-17,"#b68ad0",2);
for(let i of [-1,1]){let d=i*stride,hip=i*7,kx=hip+d*.45,fx=hip+d;line(hip,-26,kx,-13,"#394e67",10);line(kx,-13,fx,-3,"#71879d",8);ellipse(fx+3,-2,8,3,"#d8a742");line(fx-3,-4,fx+8,-4,"#ffe49a",2);}
c.save();c.translate(lean,-1);
poly([[-15,-48],[0,-54],[15,-48],[12,-25],[-11,-25]],"#536980");
poly([[-13,-48],[0,-51],[13,-48],[10,-30],[0,-26],[-10,-30]],"#b5c8d7");
poly([[-9,-45],[0,-41],[9,-45],[7,-34],[0,-30],[-7,-34]],"#718ba5");
poly([[0,-45],[5,-39],[0,-34],[-5,-39]],"#f5c75e");
for(let i of [-1,1]){let d=-i*stride*.7,ex=i*17+d*.5,hx=i*16+d;ellipse(i*13,-47,7,6,"#d0dfe7");line(i*13,-45,ex,-36,"#8198af",8);line(ex,-36,hx,-26,"#c1d4e0",7);ellipse(hx,-26,4,5,"#d5a74c");}
ellipse(0,-61,14,15,"#8198ad");ellipse(side?4:0,-61,11,12,"#111d30");
if(!back){if(side)ellipse(10,-62,3,2,"#64eaff");else{ellipse(-4,-62,3,2,"#64eaff");ellipse(4,-62,3,2,"#64eaff");}}
poly([[-14,-69],[-16,-81],[-7,-75],[0,-85],[7,-75],[16,-81],[14,-69]],"#a46b23");poly([[-13,-71],[-14,-80],[-6,-74],[0,-83],[6,-74],[14,-80],[13,-71]],"#efc45b");rect(-13,-72,26,4,"#ffe19a");ellipse(0,-75,2,2,"#57d8f4");c.restore();c.restore();}
function draw(){let b=scene.getBoundingClientRect();if(!b.width||!b.height)return;let dpr=Math.min(1.5,devicePixelRatio||1),cw=Math.round(b.width*dpr),ch=Math.round(b.height*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
let zoom=Math.max(.72,Math.min(1.35,Math.min(b.width/480,b.height/420))),vw=b.width/zoom,vh=b.height/zoom;cam.x=Math.max(0,Math.min(W-vw,p.x-vw/2));cam.y=Math.max(0,Math.min(H-vh,p.y-vh/2));c.setTransform(dpr*zoom,0,0,dpr*zoom,-cam.x*dpr*zoom,-cam.y*dpr*zoom);
rect(0,0,W,H,"#8499aa"); for(let y=Math.max(100,Math.floor(cam.y/330)*330+100);y<Math.min(H,cam.y+vh+330);y+=330){rect(0,y,W,100,"#46586b");rect(0,y+4,W,3,"#b6c9d3");rect(0,y+93,W,3,"#b6c9d3");for(let x=Math.floor(cam.x/70)*70;x<Math.min(W,cam.x+vw+70);x+=70)rect(x,y+49,35,3,"#d8c48d");} for(let x=Math.max(110,Math.floor(cam.x/390)*390+110);x<Math.min(W,cam.x+vw+390);x+=390){rect(x,0,78,H,"#506478");rect(x+4,0,3,H,"#afc4ce");rect(x+71,0,3,H,"#afc4ce");for(let y=Math.floor(cam.y/75)*75;y<Math.min(H,cam.y+vh+75);y+=75)rect(x+38,y,3,35,"#d8c48d");} for(let y=Math.floor(cam.y/55)*55;y<Math.min(H,cam.y+vh+55);y+=55)for(let x=Math.floor(cam.x/85)*85;x<Math.min(W,cam.x+vw+85);x+=85){rect(x+8,y+8,13,2,"#a7bbc777");}
if(!inside)drawGroundReflections(vw,vh);
if(!inside)for(const o of obstacles)if(o.x+o.w+50>cam.x&&o.x<cam.x+vw+50&&o.y+o.h+50>cam.y&&o.y<cam.y+vh+50)building(o);
if(!inside)for(let x=Math.max(100,Math.floor(cam.x/230)*230+100);x<Math.min(W,cam.x+vw+230);x+=230)for(let y=Math.max(100,Math.floor(cam.y/240)*240+100);y<Math.min(H,cam.y+vh+240);y+=240){
 const lx=x+2,ly=y-43,dist=Math.hypot(lx-p.x,ly-p.y),depth=1/(1+dist/760),flicker=.94+.035*Math.sin(clock*3.1+x)+.02*Math.sin(clock*7.7+x*.17),radius=18+depth*58;
 rect(x,y-42,5,42,"#48596a");glow(lx,ly,radius,"#ffc76c",depth*flicker);
 ellipse(lx,ly,5+depth*4,7+depth*4,"#ffc76c");
 if(weather){
  c.save();c.globalAlpha=.12+.2*depth*flicker;
  const reflection=c.createRadialGradient(lx,y+12,2,lx,y+12,22+depth*38);
  reflection.addColorStop(0,"rgba(255,211,135,.85)");reflection.addColorStop(.42,"rgba(255,184,93,.28)");reflection.addColorStop(1,"rgba(255,184,93,0)");
  c.fillStyle=reflection;c.beginPath();c.ellipse(lx+8,y+15,8+depth*18,3+depth*7,Math.sin(clock*.8+x)*.08,0,Math.PI*2);c.fill();
  c.restore();glow(lx,y+22,radius*1.15,"#ffb85d",depth*.2*flicker);
  ellipse(lx+10,y+8,20+depth*10,4+depth*3,"#79acc644");
 }
}
if(!inside){
for(let yy=Math.floor((cam.y-110)/330)*330+110;yy<cam.y+vh+100;yy+=330)for(let xx=Math.floor((cam.x-110)/390)*390+110;xx<cam.x+vw+100;xx+=390){
if(xx<0||yy<0)continue;
for(let j=0;j<3;j++)rect(xx+9+j*18,yy+9,10,18,"#c6d4d5");
line(xx+88,yy-14,xx+88,yy+28,"#344b5b",4);ellipse(xx+88,yy-14,8,4,"#f3cc81");
rect(xx+95,yy+18,20,9,"#765a49");ellipse(xx+105,yy+14,12,9,"#477b68");
if(Math.abs(Math.floor(xx+yy))%2===0){rect(xx+125,yy+35,22,10,"#416b80");rect(xx+128,yy+32,14,4,"#a8c7d0");ellipse(xx+129,yy+45,3,2,"#25394a");ellipse(xx+143,yy+45,3,2,"#25394a");}
}}
if(inside){rect(cam.x,cam.y,vw,vh,"#344356");let ix=p.x-140,iy=p.y-95;rect(ix,iy,280,190,"#765c4e");for(let i=0;i<280;i+=20)line(ix+i,iy,ix+i,iy+190,"#9b7c60",1);rect(ix,iy,280,22,"#4d4142");rect(ix+12,iy+25,65,32,"#b78b52");rect(ix+200,iy+25,65,32,"#b78b52");rect(ix+110,iy+8,60,15,"#d5b375");} if(!inside)for(const a of prints)ellipse(a.x,a.y,5,2,"#6b98b2aa");
if(!inside)for(const a of crystals)if(!a.got){c.fillStyle="#44e9ff";c.beginPath();c.moveTo(a.x,a.y-24);c.lineTo(a.x+10,a.y-8);c.lineTo(a.x,a.y);c.lineTo(a.x-10,a.y-8);c.fill();}
if(!inside)for(const a of coins)if(!a.got)ellipse(a.x,a.y-8,8,10,"#f9c84f");
if(!inside)rect(merchant.x-13,merchant.y-38,26,38,"#b16b53");if(!inside)ellipse(merchant.x,merchant.y-43,11,11,"#e4bc93");
if(armed)ellipse(trap.x,trap.y,19,5,"#f4a94d");
if(inside){actor(p.x,p.y,false,phase);}else if(w.y<p.y){actor(w.x,w.y,true,wp);actor(p.x,p.y,false,phase);}else{actor(p.x,p.y,false,phase);actor(w.x,w.y,true,wp);}
if(!inside&&weather){
 for(let i=0;i<28;i++){
  const sx=cam.x+((i*191+clock*31)%vw),sy=cam.y+((i*113+clock*47)%vh),age=(clock*.9+i*.173)%1;
  c.save();c.globalAlpha=(1-age)*.25;
  c.strokeStyle="#dff7ff";c.lineWidth=1;c.beginPath();c.ellipse(sx,sy,2+age*5,.8+age*1.8,0,0,Math.PI*2);c.stroke();
  c.restore();
 }
}
if(!inside)drawAtmosphericFog(vw,vh);
c.setTransform(dpr,0,0,dpr,0,0);
if(weather&&!inside)drawWeatherLayers(b.width,b.height);
stats.textContent=(inside?"داخل المبنى • تفاعل للخروج | ":action==="climb"?"تسلق | ":jump>0?"قفز | ":action==="slide"?"تزحلق | ":"") + "💎 "+found+"  🪙 "+money+" | "+(quest?"اجمع الكريستال":"قابل التاجر");
mc.clearRect(0,0,200,130);mc.fillStyle="#728ca0";for(const o of obstacles)mc.fillRect(o.x/W*200,o.y/H*130,o.w/W*200,o.h/H*130);for(const a of crystals)if(!a.got){mc.fillStyle="#53efff";mc.fillRect(a.x/W*200,a.y/H*130,5,5);}mc.fillStyle="#ffce66";mc.fillRect(merchant.x/W*200,merchant.y/H*130,5,5);mc.fillStyle="white";mc.fillRect(p.x/W*200,p.y/H*130,5,5);
}
const frameSamples=[];let priorFrame=0;function performanceReport(){const gaps=frameSamples.map(x=>x.gap).filter(x=>x>0).sort((a,b)=>a-b),costs=frameSamples.map(x=>x.draw).sort((a,b)=>a-b),p95=a=>a.length?a[Math.min(a.length-1,Math.floor((a.length-1)*.95))]:0;return {samples:frameSamples.length,averageFps:gaps.length?Number(((gaps.length*1000)/gaps.reduce((a,b)=>a+b,0)).toFixed(1)):0,p95FrameMs:Number(p95(gaps).toFixed(2)),p95DrawMs:Number(p95(costs).toFixed(2)),droppedFrames:gaps.filter(x=>x>20).length,droppedFrameRatio:gaps.length?Number((gaps.filter(x=>x>20).length/gaps.length).toFixed(3)):0};}
function frame(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;if(dialog.open){clock+=dt;step(dt);if(now-lastMemoryWrite>1000){saveMemory();lastMemoryWrite=now;}const started=performance.now();draw();const drawMs=performance.now()-started;if(priorFrame)frameSamples.push({gap:now-priorFrame,draw:drawMs});if(frameSamples.length>600)frameSamples.shift();priorFrame=now;}requestAnimationFrame(frame);}requestAnimationFrame(frame);
window.JokerCityTest={actMove,reset,step,blocked,saveMemory,restoreMemory,memory:()=>({key:memoryKey,restored:memoryRestored,value:JSON.parse(localStorage.getItem(memoryKey)||"null")}),playSound:(kind)=>{effect(kind);return {kind,...(window.JokerCityTest.audioReport())};},audioReport:()=>({supported:!!(window.AudioContext||window.webkitAudioContext),state:audio?.state||"not-started",sampleRate:audio?.sampleRate||0,noiseRms:noise?(()=>{const d=noise.getChannelData(0);let q=0;for(let i=0;i<d.length;i++)q+=d[i]*d[i];return Math.sqrt(q/d.length);})():0,masterGain:master?.gain.value??0}),performance:performanceReport,state:()=>({p:{...p},w:{...w},jump,slide,altitude,action,inside:!!inside,trade:!!tradePanel,found,money,quest,armed,stun,weather,sound,flash,performance:performanceReport()}),setKey:(k,v)=>keys[k]=v,place:(x,y)=>{p={x,y};vx=vy=0;},placeWolf:(x,y)=>{w={x,y};},camera:()=>({...cam}),lightning:()=>{thunder=0;},interact:()=>{if(Math.hypot(p.x-merchant.x,p.y-merchant.y)<95)quest=true;},trap:()=>{armed=true;}};

/* In-scene evidence runner. No remote calls; results are measurements, not visual approval. */
const labButton=btn(tools,"فحص المعمل",()=>runLab(),"اختبار حواس المعمل داخل المشهد");
labButton.style.cssText="width:auto!important;border-radius:8px!important;font-size:11px!important";
let labPanel=null,labBusy=false;
async function runLab(){
 if(labBusy)return;labBusy=true;
 if(labPanel)labPanel.remove();
 labPanel=document.createElement("section");labPanel.style.cssText="position:absolute;z-index:40;inset:8% 5%;overflow:auto;background:#10243c;color:white;padding:12px;border:1px solid #86c7e9;border-radius:12px;direction:rtl;font:13px system-ui";
 hud.append(labPanel);labPanel.style.pointerEvents="auto";
 const title=document.createElement("strong");title.textContent="إثبات المعمل داخل المشهد";labPanel.append(title);
 const closeLab=btn(labPanel,"إغلاق",()=>labPanel.remove());
 const report={version:1,at:new Date().toISOString(),scene:"market-scene",scope:"runtime measurements; visual and auditory human approval still required",results:[]};
 const record=(agent,sense,ok,evidence)=>report.results.push({agent,sense,status:ok===null?"blocked":ok?"passed":"failed",evidence,repair:ok===true?null:"راجع السبب وأعد الاختبار داخل المشهد"});
 const names=["فنان الطبيعة والجو","رسام الخرائط","محرك الشخصيات","مهندس الصوت","المراجع والمختبر","رسام الشخصيات","رسام البيوت والمحلات","رسام المدينة والعوالم","رسام الحيوانات","فنان الخامات"];
 try{
 const registry=Object.freeze({version:1,visualStandards:Object.freeze(["soft-shadows","dynamic-glow","inverted-reflections","atmospheric-depth","layered-weather"].map(id=>Object.freeze({id})))});
 const before={x:p.x,y:p.y},beforeCam={...cam},beforeClock=clock;
 const pixels=()=>{try{const a=c.getImageData(0,0,canvas.width,canvas.height).data;let n=0,sum=0;for(let i=0;i<a.length;i+=400){sum+=a[i]+a[i+1]+a[i+2];n++;}return {samples:n,mean:n?sum/n:0};}catch(e){return {error:String(e)};}};
 const a=pixels();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const b=pixels();
 const pixelOK=!!a.samples&&a.mean>0&&!!b.samples&&b.mean>0;
 const worldOK=Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H;
 const geometry=obstacles.every(o=>[o.x,o.y,o.w,o.h].every(Number.isFinite)&&o.w>0&&o.h>0);
 const mem=saveMemory();let stored=null;try{stored=JSON.parse(localStorage.getItem(memoryKey)||"null");}catch{}
 const memoryOK=!!mem&&!!stored&&stored.p.x===p.x&&stored.p.y===p.y;
 const soundInfo=window.JokerCityTest.audioReport();
 const rules=registry.version===1&&Array.isArray(registry.visualStandards)&&registry.visualStandards.length===5&&new Set(registry.visualStandards.map(rule=>rule.id)).size===5;
 const perf=performanceReport();
 const checks=[
 [null,{canvas:a,second:b,reason:"وجود بكسلات لا يثبت مطابقة المرجع"}],
 [null,soundInfo],
 [null,{scene:scene.id,controls:tools.children.length,reason:"يلزم تنفيذ تفاعل والتحقق من أثره"}],
 [null,{position:before,world:{W,H},camera:beforeCam}],
 [null,{vx,vy,phase,wp}],
 [null,{obstacles:obstacles.length,altitude,jump,slide,geometry}],
 [null,{key:memoryKey,roundTrip:memoryOK,restoredOnLoad:memoryRestored,reason:"حفظ حالة المشهد فقط؛ يلزم اختبار ذاكرة كل فرد وقراراته بعد إعادة التحميل"}],
 [null,{ruleCount:registry.visualStandards?.length,reason:"تحميل القواعد ليس اختبار فهم اللغة"}],
 [null,{clockBefore:beforeClock,clockAfter:clock,frame:perf}],
 [null,{reason:"يلزم مقارنة المرجع واعتماد جوكر",performance:perf}]
 ];
 for(let i=0;i<names.length;i++){
  const agent=names[i];
  for(let k=0;k<10;k++){
   let [ok,e]=checks[k];
   if(i>=5){ok=null;e={reason:"يلزم ربط أصل هذا الفنان وفحصه داخل المشهد؛ القياس العام لا يثبت اختصاصه",available:checks[k][1]};}
   if(i===1&&k===3){ok=worldOK&&geometry;e={position:before,world:{W,H},obstacles:obstacles.length,geometry,scope:"إحداثيات وحدود الخريطة في المشهد الحالي فقط"};}
   if(i===2&&k===4){ok=Number.isFinite(vx)&&Number.isFinite(vy);e={vx,vy,phase,wp,scope:"قياس السرعة الحالية فقط؛ لا يثبت كل الحركات"};}
   if(i===3&&k===1){ok=null;e={...soundInfo,reason:"حالة مولد الصوت لا تثبت الاستماع أو جودة الصوت؛ يلزم تشغيل وفحص فعلي"};}
   record(agent,["عين","ودن","لمس وتفاعل","المكان","الحركة","التوازن والفيزياء","ذاكرة","كلام ولغة","الوقت والإيقاع","الجودة"][k],ok,e);
  }
 }
 }catch(e){report.error=String(e);}
 const summary=document.createElement("pre");summary.style.cssText="white-space:pre-wrap;font:12px system-ui";summary.textContent=names.map(n=>{const a=report.results.filter(x=>x.agent===n);return n+" "+a.filter(x=>x.status==="passed").length+"/10";}).join("\n")+"\nالقياسات الآلية ليست اعتمادًا بصريًا.";labPanel.append(summary);
 const details=document.createElement("details"),head=document.createElement("summary");head.textContent="نتائج الحواس والأسباب";details.append(head);const pre=document.createElement("pre");pre.style.cssText="white-space:pre-wrap;font:11px system-ui";pre.textContent=JSON.stringify(report,null,2);details.append(pre);labPanel.append(details);
 try{localStorage.setItem("joker.lab.sensory.evidence.v1",JSON.stringify(report));}catch(e){summary.textContent+="\nفشل حفظ الدليل: "+e.message;}
 btn(labPanel,"تصدير دليل الاختبار",()=>{const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="joker-lab-evidence.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);});
 labBusy=false;
}
})();