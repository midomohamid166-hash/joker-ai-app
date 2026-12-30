(()=>{"use strict";
const scene=document.getElementById("market-scene");if(!scene)return;
const W=960,H=540,canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;canvas.id="rig-canvas";canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none";scene.append(canvas);
const ctx=canvas.getContext("2d"),panel=document.createElement("div");panel.id="rig-controls";panel.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center";scene.after(panel);
const dialogSlot=document.getElementById("market-zoom-slot"),dialog=document.getElementById("market-zoom-dialog");
const style=document.createElement("style");style.textContent="#market-scene img[alt=\"hero.webp\"],#market-scene img[alt=\"wolf.webp\"]{display:none!important}";document.head.append(style);
const mobileStyle=document.createElement("style");mobileStyle.textContent=`#market-zoom-dialog{padding:0!important}#market-zoom-dialog>div{gap:0!important}#market-zoom-dialog #market-zoom-close{position:absolute;top:6px;right:6px;z-index:20;opacity:.9}#market-zoom-dialog #market-zoom-slot{width:100%;height:100%;flex:1}#market-zoom-dialog #rig-controls{position:absolute;bottom:0;left:0;right:0;z-index:20;justify-content:center;margin:0;padding:5px;background:#101824bb;gap:4px}#market-zoom-dialog #rig-controls button{min-height:38px;padding:5px 9px;font-size:14px}#market-zoom-dialog #rig-controls span{color:white}#market-zoom-dialog #rig-controls button:last-of-type{display:none}`;document.head.append(mobileStyle);const home=document.createComment("rig controls");panel.before(home);dialog.addEventListener("close",()=>home.after(panel));document.getElementById("market-zoom").addEventListener("click",()=>{dialogSlot.parentElement.append(panel);});
let mode="idle",dir=1,facing=1,wolfDir=1,wolfX=215,x=270,vel=0,t=0,wt=0,last=0,paused=false,cam=270,dist=0,footprints=[],assets=[],manifest={version:1,license:"procedural-original",assets:[]};
function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;panel.append(b);return b;}
const movement=document.createElement("div"),actions=document.createElement("div");movement.className="rig-move";actions.className="rig-actions";panel.append(movement,actions);
function hold(label,fn){const b=button(label,fn);movement.append(b);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);fn();};return b;}
hold("◀",()=>{dir=-1;mode="walk";paused=false});hold("▶",()=>{dir=1;mode="walk";paused=false});
const run=button("جري",()=>{mode=mode==="run"?"walk":"run";paused=false});actions.append(run);
const turn=button("↻",()=>{dir*=-1;mode="walk";paused=false});actions.append(turn);
const reset=button("إعادة",()=>{x=270;wolfX=215;wolfDir=1;cam=270;vel=0;t=0;wt=0;mode="idle";dir=1;facing=1;dist=0;footprints=[]});actions.append(reset);
const status=document.createElement("span");status.setAttribute("aria-live","polite");panel.append(status);
const hud=document.createElement("style");hud.textContent=`
#rig-controls{direction:ltr;justify-content:space-between}
#rig-controls .rig-move,#rig-controls .rig-actions{display:flex;gap:10px;align-items:center}
#rig-controls button{touch-action:manipulation;user-select:none}
#rig-controls .rig-move button{touch-action:none}
#market-zoom-dialog #rig-controls{position:absolute;inset:auto 0 max(12px,env(safe-area-inset-bottom)) 0;display:flex;justify-content:space-between;align-items:end;background:transparent;padding:0 max(14px,env(safe-area-inset-right)) 0 max(14px,env(safe-area-inset-left));pointer-events:none}
#market-zoom-dialog #rig-controls .rig-move,#market-zoom-dialog #rig-controls .rig-actions{pointer-events:auto;gap:8px}
#market-zoom-dialog #rig-controls button{display:grid;place-items:center;width:clamp(44px,8vw,64px);height:clamp(44px,8vw,64px);padding:0;border-radius:50%;border:1px solid #ffffff80;background:#17263b99;color:white;font-size:20px;box-shadow:0 2px 8px #0005;opacity:1}
#market-zoom-dialog #rig-controls span{display:none}
#market-zoom-dialog #market-zoom-close{position:absolute;top:max(6px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right));z-index:30;min-height:32px;min-width:32px;padding:3px 8px;border-radius:18px;background:#142033bb;color:white}
#market-zoom-dialog #market-zoom-slot{height:100%;width:100%;flex:1}
#market-zoom-dialog>div{height:100%;width:100%}
#market-zoom-dialog #rig-controls button:last-of-type{display:grid}
@media(orientation:portrait){#market-zoom-dialog:after{content:"↻ دوّر الموبايل للوضع الأفقي للعب";position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:25;background:#152238dd;color:white;padding:5px 10px;border-radius:12px;font-size:12px;pointer-events:none;white-space:nowrap}}
`;document.head.append(hud);
document.getElementById("market-zoom-close").textContent="✕";
document.getElementById("market-zoom-close").setAttribute("aria-label","إغلاق المشهد");
document.getElementById("market-zoom").addEventListener("click",()=>{try{const p=screen.orientation?.lock?.("landscape");if(p?.catch)p.catch(()=>{});}catch{}});
dialog.addEventListener("close",()=>{try{screen.orientation?.unlock?.();}catch{}});
const c=ctx;
function oval(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function limb(x,y,a,b,w,color){c.strokeStyle=color;c.lineWidth=w;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();}
function joint(x,y,a,b,d1,d2){return [x+Math.sin(a)*d1,y+Math.cos(a)*d1,x+Math.sin(a)*d1+Math.sin(b)*d2,y+Math.cos(a)*d1+Math.cos(b)*d2];}
function poly(points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
// Side-view articulated limbs. Foot targets remain planted during stance.
function legIK(hx,hy,fx,fy,L1,L2,bend){
 const dx=fx-hx,dy=fy-hy,d=Math.max(.01,Math.min(L1+L2-.01,Math.hypot(dx,dy)));
 const base=Math.atan2(dy,dx),off=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
 return [hx+Math.cos(base+bend*off)*L1,hy+Math.sin(base+bend*off)*L1];
}
function foot(p,move,stride){p=((p%1)+1)%1;const stance=.62;
 if(p<stance)return [stride*(.5-p/stance),0];
 const q=(p-stance)/(1-stance),e=q*q*(3-2*q);
 return [stride*(-.5+e),-Math.sin(Math.PI*q)*9*move];
}
function hero(phase,move,run){
 const p=phase/(Math.PI*2),stride=23,bob=move*(run?3:1.8)*Math.cos(p*Math.PI*4),hip=-39+bob;
 oval(0,1,25,4,"#13283c77");
 for(const side of [-1,1]){
  const f=foot(p+(side>0?.5:0),move,stride),hx=side*3,fx=hx+f[0],fy=f[1]-2;
  const k=legIK(hx,hip,fx,fy,21,20,1);
  limb(hx,hip,k[0],k[1],10,side<0?"#68778b":"#aab9ca");
  oval(k[0],k[1],5,5,"#c9d5e1");limb(k[0],k[1],fx,fy,8,"#8999af");
  oval(fx+3,fy,8,3,"#e7b755");
 }
 const sway=Math.sin(p*Math.PI*2)*move*4;
 poly([[-10,hip-29],[-18,hip-17],[-24+sway,hip+13],[-8+sway,hip+17],[5,hip-9]],"#593187");
 poly([[-11,hip-31],[10,hip-31],[14,hip-12],[6,hip+1],[-9,hip-2]],"#acbacb");
 poly([[-9,hip-29],[6,hip-28],[9,hip-15],[-3,hip-11]],"#d3dce5");
 for(const side of [-1,1]){
  const ang=Math.sin(p*Math.PI*2+(side>0?Math.PI:0))*move*.65;
  const sx=side*5,sy=hip-27,ex=sx+Math.sin(ang)*14,ey=sy+Math.cos(ang)*14;
  const hx=ex+Math.sin(ang+.35)*12,hy=ey+Math.cos(ang+.35)*12;
  limb(sx,sy,ex,ey,8,side<0?"#77869b":"#b6c6d5");oval(ex,ey,4,4,"#d2dce7");limb(ex,ey,hx,hy,6,"#b9c7d5");oval(hx,hy,4,4,"#d4ad77");
 }
 oval(1,hip-41,11,12,"#172132");oval(7,hip-42,2,2,"#55dfff");
 poly([[-11,hip-50],[-12,hip-62],[-5,hip-56],[0,hip-66],[5,hip-56],[12,hip-62],[12,hip-50]],"#e7b84f");
}
function wolf(phase,move,run){
 const p=phase/(Math.PI*2),bob=move*Math.sin(p*Math.PI*4)*1.8;
 oval(0,1,33,5,"#152a3e77");
 // Four-beat walk: hind foot, same-side forefoot, opposite hind, opposite fore.
 for(const i of [0,1,2,3]){
  const front=i%2===1,near=i>=2,base=front?16:-17;
  const offset=[0,.25,.5,.75][i],f=foot(p+offset,move,23);
  const hx=base+(near?2:-2),hy=-27+bob,fx=hx+f[0],fy=f[1]-2;
  const k=legIK(hx,hy,fx,fy,15,14,front?-1:1);
  limb(hx,hy,k[0],k[1],7,near?"#a7b8c9":"#65788d");limb(k[0],k[1],fx,fy,5,"#91a4b7");oval(fx+2,fy,5,2,"#c5d3df");
 }
 const tail=Math.sin(p*Math.PI*2)*move*5;
 limb(-23,-27+bob,-39,-20+bob+tail,9,"#a9bacb");oval(-39,-20+bob+tail,6,4,"#d0dce5");
 oval(0,-29+bob,25,12,"#a9bacb");poly([[-19,-34+bob],[-7,-41+bob],[10,-39+bob],[20,-33+bob]],"#d0dbe5");
 oval(21,-36+bob,12,10,"#bdccd9");poly([[14,-42+bob],[17,-54+bob],[23,-43+bob]],"#8c9eb0");poly([[23,-43+bob],[29,-53+bob],[32,-41+bob]],"#aabacb");
 oval(30,-34+bob,9,5,"#d0dce5");oval(28,-39+bob,2,2,"#61e4ff");
 poly([[-8,-40+bob],[-2,-53+bob],[5,-40+bob],[0,-34+bob]],"#63d9ff");
}
function sprite(name,draw){const a=document.createElement("canvas");a.width=160;a.height=160;const old=c; // render using main context then copy
c.save();c.setTransform(1,0,0,1,80,145);draw(0,0,0);c.restore();a.getContext("2d").drawImage(canvas,0,0,160,160,0,0,160,160);c.clearRect(0,0,W,H);return a;}
function exportAsset(name,draw){c.clearRect(0,0,W,H);const a=sprite(name,draw);return new Promise(resolve=>a.toBlob(async blob=>{const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");assets.push({name,blob});manifest.assets.push({name,sha256:hash,license:"procedural-original",type:"image/webp"});resolve();},"image/webp",.92));}
const originalDraw=scene.replaceChildren.bind(scene);scene.replaceChildren=(...nodes)=>{originalDraw(...nodes);scene.append(canvas);};
function tick(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;let target=mode==="idle"?0:dir!==facing?0:mode==="run"?82:42;if(dir!==facing&&vel<0.5){facing=dir;vel=0;}vel+=Math.max(-110*dt,Math.min(110*dt,target-vel));let old=x;x=Math.max(75,Math.min(840,x+facing*vel*dt));if(x===75||x===840)vel=0;dist+=Math.abs(x-old);t+=Math.abs(x-old)/23*Math.PI*2;const targetWolf=x-facing*55,wd=targetWolf-wolfX,ws=Math.min(Math.abs(wd),Math.max(0,vel+24)*dt),oldWolf=wolfX;if(Math.abs(wd)>2){wolfDir=Math.sign(wd);wolfX+=wolfDir*ws;}wt+=Math.abs(wolfX-oldWolf)/23*Math.PI*2;cam+=(x-cam)*Math.min(1,dt*2);if(dist>10){dist=0;footprints.push({x,y:420,age:0});}footprints.forEach(p=>p.age+=dt);footprints=footprints.filter(p=>p.age<8).slice(-30);
c.clearRect(0,0,W,H);let shift=0;c.save();c.translate(shift,0);
for(const p of footprints){oval(p.x,p.y,5,2,"rgba(42,67,86,"+(1-p.age/8)*.5+")");}
const m=Math.min(1,vel/42),wm=Math.min(1,Math.abs(wolfX-oldWolf)/Math.max(dt,0.001)/42);c.save();c.translate(wolfX,420);c.scale(wolfDir,1);wolf(wt,wm,mode==="run");c.restore();c.save();c.translate(x,420);c.scale(facing,1);hero(t,m,mode==="run");c.restore();c.restore();const label=mode==="idle"?"وقوف":mode==="run"?"جري":"مشي";if(status.textContent!==label)status.textContent=label;requestAnimationFrame(tick);}
requestAnimationFrame(tick);
Promise.all([exportAsset("hero-rig.webp",hero),exportAsset("wolf-rig.webp",wolf)]).then(()=>{const pre=document.createElement("pre");pre.id="rig-manifest";pre.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";pre.textContent=JSON.stringify(manifest,null,2);document.getElementById("market-technical").append(pre);button("تصدير الأصول",()=>{for(const a of assets){const u=URL.createObjectURL(a.blob),l=document.createElement("a");l.href=u;l.download=a.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}const u=URL.createObjectURL(new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download="rig-manifest.json";l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});}).catch(e=>{status.textContent="تعذر إنشاء البصمات: "+e.message;});
})();