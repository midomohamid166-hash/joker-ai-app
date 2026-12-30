(()=>{"use strict";
const scene=document.getElementById("market-scene");if(!scene)return;
const W=960,H=540,canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;canvas.id="rig-canvas";canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none";scene.append(canvas);
const ctx=canvas.getContext("2d"),panel=document.createElement("div");panel.id="rig-controls";panel.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center";scene.after(panel);
const dialogSlot=document.getElementById("market-zoom-slot"),dialog=document.getElementById("market-zoom-dialog");
const style=document.createElement("style");style.textContent="#market-scene img[alt=\"hero.webp\"],#market-scene img[alt=\"wolf.webp\"]{display:none!important}";document.head.append(style);
const home=document.createComment("rig controls");panel.before(home);dialog.addEventListener("close",()=>home.after(panel));document.getElementById("market-zoom").addEventListener("click",()=>{dialogSlot.parentElement.append(panel);});
let mode="idle",dir=1,x=270,vel=0,t=0,last=0,paused=false,cam=270,dist=0,footprints=[],assets=[],manifest={version:1,license:"procedural-original",assets:[]};
function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;panel.append(b);return b;}
button("← شمال",()=>{dir=-1;mode="walk";paused=false});button("يمين →",()=>{dir=1;mode="walk";paused=false});button("وقوف",()=>{mode="idle";paused=false});button("جري",()=>{mode="run";paused=false});button("التفاف",()=>{dir*=-1;mode="walk";paused=false});button("إعادة",()=>{x=270;cam=270;vel=0;mode="idle";dir=1;dist=0;footprints=[]});
const status=document.createElement("span");status.setAttribute("aria-live","polite");panel.append(status);
const c=ctx;
function oval(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function limb(x,y,a,b,w,color){c.strokeStyle=color;c.lineWidth=w;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();}
function joint(x,y,a,b,d1,d2){return [x+Math.sin(a)*d1,y+Math.cos(a)*d1,x+Math.sin(a)*d1+Math.sin(b)*d2,y+Math.cos(a)*d1+Math.cos(b)*d2];}
function poly(points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function hero(phase,move,run){const swing=Math.sin(phase)*move, bob=Math.abs(Math.cos(phase))*move*3, hip=-42-bob;
oval(0,1,31,6,"#182b3b88");
const legs=[-1,1].map((s)=>{let a=s*swing*.65,b=a+Math.max(0,-s*Math.cos(phase))*move*.8;return joint(s*7,hip,a,b,22,20)});
for(let i=0;i<2;i++){let [kx,ky,fx,fy]=legs[i],sx=i?7:-7;limb(sx,hip,kx,ky,10,i?"#c3cbd3":"#687889");limb(kx,ky,fx,fy,8,"#8997aa");oval(fx+3,fy,8,3,"#e6b65b");}
let sway=Math.sin(phase)*move*5;poly([[-14,hip-30],[-20,hip+5],[-26+sway,hip+19],[2+sway,hip+15],[17,hip-25]],"#603a91");
poly([[-15,hip-32],[12,hip-32],[15,hip-8],[0,hip+2],[-14,hip-8]],"#aebdcc");
for(let s of [-1,1]){let a=-s*swing*.7,elx=s*13+Math.sin(a)*14,ely=hip-28+Math.cos(a)*14,handx=elx+Math.sin(a-.25)*13,handy=ely+Math.cos(a-.25)*13;limb(s*13,hip-28,elx,ely,8,"#9aa9bd");limb(elx,ely,handx,handy,7,"#d4dce4");oval(handx,handy,4,4,"#d8b47c");}
oval(0,hip-42,11,13,"#182334");oval(5,hip-43,2,2,"#55dfff");
poly([[-13,hip-53],[-12,hip-64],[-5,hip-58],[0,hip-69],[5,hip-58],[12,hip-65],[13,hip-52]],"#e8b74e");
}
function wolf(phase,move){const bob=Math.sin(phase*2)*move*2;oval(0,1,34,5,"#142a3d88");
for(let i=0;i<4;i++){let side=i%2?1:-1,front=i<2,ph=phase+(front?0:Math.PI)+(side>0?Math.PI:0),a=Math.sin(ph)*move*.65,base=front?15:-15,ky=-15-bob,fx=base+Math.sin(a)*14,fy=-Math.max(0,Math.cos(ph))*move*4;limb(base,-29-bob,fx,ky,6,side>0?"#a8b7c5":"#68798b");limb(fx,ky,fx+Math.sin(a)*6,fy,5,"#8797a8");oval(fx+2,fy,5,2,"#c4d3df");}
limb(-24,-26-bob,-42,-19+Math.sin(phase)*move*4,8,"#aab9c9");oval(0,-28-bob,26,13,"#aebdcb");oval(22,-36-bob,13,11,"#c4d0dc");poly([[14,-43-bob],[17,-55-bob],[23,-44-bob]],"#8999aa");poly([[23,-44-bob],[29,-54-bob],[32,-41-bob]],"#aabacb");oval(31,-36-bob,9,5,"#c5d2df");oval(29,-39-bob,2,2,"#61e4ff");poly([[-8,-40-bob],[-2,-53-bob],[5,-40-bob],[0,-34-bob]],"#63d9ff");
}
function sprite(name,draw){const a=document.createElement("canvas");a.width=160;a.height=160;const old=c; // render using main context then copy
c.save();c.setTransform(1,0,0,1,80,145);draw(0,0,0);c.restore();a.getContext("2d").drawImage(canvas,0,0,160,160,0,0,160,160);c.clearRect(0,0,W,H);return a;}
function exportAsset(name,draw){c.clearRect(0,0,W,H);const a=sprite(name,draw);return new Promise(resolve=>a.toBlob(async blob=>{const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");assets.push({name,blob});manifest.assets.push({name,sha256:hash,license:"procedural-original",type:"image/webp"});resolve();},"image/webp",.92));}
const originalDraw=scene.replaceChildren.bind(scene);scene.replaceChildren=(...nodes)=>{originalDraw(...nodes);scene.append(canvas);};
function tick(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;let target=mode==="idle"?0:mode==="run"?82:42;vel+=(target-vel)*Math.min(1,dt*5);let old=x;x=Math.max(75,Math.min(840,x+dir*vel*dt));if(x===75||x===840)vel=0;dist+=Math.abs(x-old);t+=dt*(mode==="run"?10:6);cam+=(x-cam)*Math.min(1,dt*2);if(dist>14){dist=0;footprints.push({x,y:420,age:0});}footprints.forEach(p=>p.age+=dt);footprints=footprints.filter(p=>p.age<8).slice(-30);
c.clearRect(0,0,W,H);let shift=Math.max(-55,Math.min(55,(270-cam)*.18));c.save();c.translate(shift,0);
for(const p of footprints){oval(p.x,p.y,6,2,"rgba(42,67,86,"+(1-p.age/8)*.5+")");}
const m=Math.min(1,vel/42),phase=t;for(const [offset,draw] of [[-55,wolf],[0,hero]]){c.save();c.translate(x+offset*dir,420);c.scale(dir,1);draw(phase,m,mode==="run");c.restore();}c.restore();const label=mode==="idle"?"وقوف":mode==="run"?"جري":"مشي";if(status.textContent!==label)status.textContent=label;requestAnimationFrame(tick);}
requestAnimationFrame(tick);
Promise.all([exportAsset("hero-rig.webp",hero),exportAsset("wolf-rig.webp",wolf)]).then(()=>{const pre=document.createElement("pre");pre.id="rig-manifest";pre.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";pre.textContent=JSON.stringify(manifest,null,2);panel.after(pre);button("تصدير الأصول",()=>{for(const a of assets){const u=URL.createObjectURL(a.blob),l=document.createElement("a");l.href=u;l.download=a.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}const u=URL.createObjectURL(new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download="rig-manifest.json";l.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});}).catch(e=>{status.textContent="تعذر إنشاء البصمات: "+e.message;});
})();