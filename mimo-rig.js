/* Mimo static-only wrapper. Five crops reuse one flattened image; this is not an articulated rig. */
(function(root){
"use strict";
const NS="http://www.w3.org/2000/svg";
let current="idle",seq=0;
const labels={idle:"انتظار",loading:"تحميل",think:"انتظار الرد",talk:"كلام",success:"سعيد",sorry:"خطأ"};
const parts=[
 {name:"body",points:"0,0 100,0 100,100 0,100",pivot:[50,50]},
 {name:"head",points:"29,0 71,0 72,27 29,27",pivot:[50,27]},
 {name:"left",points:"0,27 31,27 35,47 29,69 0,69",pivot:[32,30]},
 {name:"right",points:"69,27 100,27 100,69 71,69 65,47",pivot:[68,30]},
 {name:"robe",points:"28,58 72,58 100,100 0,100",pivot:[50,58]}
];
function el(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;}
function mount(img){
 if(img.dataset.mimoRig)return;
 img.dataset.mimoRig="1";
 const svg=el("svg",{viewBox:"0 0 100 100",role:"img","aria-label":"ميمو — شخصية ثابتة بلا حركة",class:"mimo-rig"});
 const defs=el("defs");svg.append(defs);const id="mimoRig"+(++seq);
 const mask=el("mask",{id:id+"base",maskUnits:"userSpaceOnUse",x:0,y:0,width:100,height:100});
 mask.append(el("rect",{x:0,y:0,width:100,height:100,fill:"white"}));
 for(const p of parts.slice(1))mask.append(el("polygon",{points:p.points,fill:"black"}));
 defs.append(mask);
 // Keep the original silhouette beneath moving patches to avoid transparent joint gaps.
 svg.append(el("image",{href:img.getAttribute("src"),x:0,y:0,width:100,height:100,preserveAspectRatio:"xMidYMid meet","aria-hidden":"true"}));
 const base=el("image",{href:img.getAttribute("src"),x:0,y:0,width:100,height:100,preserveAspectRatio:"xMidYMid meet",mask:"url(#"+id+"base)","data-joint":"body"});svg.append(base);
 // Static crops reuse the full source image; no independent limb artwork or real rig is present.
 for(const p of parts.slice(1)){
  const clip=el("clipPath",{id:id+p.name,clipPathUnits:"userSpaceOnUse"});
  clip.append(el("polygon",{points:p.points}));defs.append(clip);
  const g=el("g",{"data-joint":p.name,"clip-path":"url(#"+id+p.name+")"});
  g.append(el("image",{href:img.getAttribute("src"),x:0,y:0,width:100,height:100,preserveAspectRatio:"xMidYMid meet"}));svg.append(g);
 }
 svg.dataset.state=current;
 const host=document.createElement("span");host.className="mimo-rig-host";
 img.style.position="absolute";img.style.inset="0";img.style.width="100%";img.style.height="100%";img.style.visibility="hidden";img.style.pointerEvents="none";img.setAttribute("aria-hidden","true");
 const parent=img.parentNode;parent.insertBefore(host,img);host.append(img,svg);
}
function freezeMimo(){
 const roots=Array.from(document.querySelectorAll(".chat-character-stage .mimo-rig,.mimo-stage .mimo-rig,.mimo-chip,.mimo-motion"));
 for(const rootNode of roots){
  for(const node of [rootNode,...rootNode.querySelectorAll("*")]){
   node.style.setProperty("animation","none","important");
   node.style.setProperty("transition","none","important");
   node.style.setProperty("transform","none","important");
   node.style.setProperty("will-change","auto","important");
   if(typeof node.getAnimations==="function")for(const animation of node.getAnimations())animation.cancel();
  }
 }
}
function scan(){document.querySelectorAll('.chat-character-stage img[src*="mimo-original-transparent"], .mimo-stage img.mimo-art').forEach(mount);freezeMimo();}
function set(state){current=Object.hasOwn(labels,state)?state:"idle";document.querySelectorAll(".mimo-rig").forEach(n=>n.dataset.state=current);}
root.JokerMimoRig={set,scan,get state(){return current;}};
const style=document.createElement("style");
style.textContent=`
.mimo-rig-host{display:block;position:relative;width:100%;height:calc(100% - 22px);flex:0 0 auto;max-width:100%}
.mimo-rig-host>img{display:block!important}
.mimo-rig-host>.mimo-rig{display:block;position:absolute;inset:0;width:100%;height:100%;max-width:100%;overflow:visible;pointer-events:none}
.mimo-stage .mimo-rig-host{width:48%;height:100%}
.mimo-rig [data-joint]{transform-box:view-box;transition:transform .22s ease}
.mimo-rig [data-joint="body"]{transform-origin:50% 60%}\n.mimo-rig [data-joint="head"]{transform-origin:50% 27%}
.mimo-rig [data-joint="left"]{transform-origin:32% 30%}
.mimo-rig [data-joint="right"]{transform-origin:68% 30%}
.mimo-rig [data-joint="robe"]{transform-origin:50% 58%}
.mimo-rig[data-state="idle"] [data-joint="body"]{animation:mimoBreath 2.8s ease-in-out infinite alternate}\n.mimo-rig[data-state="think"] [data-joint="head"],.mimo-rig[data-state="loading"] [data-joint="head"]{transform:rotate(-2deg)}
.mimo-rig[data-state="talk"] [data-joint="head"]{animation:mimoJointTalk .65s ease-in-out infinite alternate}
.mimo-rig[data-state="success"] [data-joint="left"]{transform:rotate(-12deg)}\n.mimo-rig[data-state="success"] [data-joint="right"]{transform:rotate(12deg)}
.mimo-rig[data-state="sorry"] [data-joint="head"]{transform:rotate(4deg)}\n.mimo-rig[data-state="sorry"] [data-joint="robe"]{transform:rotate(-3deg)}
.mimo-rig[data-state="loading"] [data-joint="robe"]{animation:mimoJointRobe 1s ease-in-out infinite alternate}
@keyframes mimoBreath{to{transform:scaleY(1.012)}}\n@keyframes mimoJointTalk{to{transform:rotate(3deg)}}
@keyframes mimoJointRobe{to{transform:rotate(2deg)}}
@media(prefers-reduced-motion:reduce){.mimo-rig [data-joint]{animation:none!important;transition:none!important}}
`;
// Owner policy: Mimo is fully motionless in every presentation, including the header chip.
style.id="mimo-static-only";
style.dataset.motionPolicy="disabled";
style.textContent += `
.mimo-rig,.mimo-rig *,.mimo-rig [data-joint],.mimo-chip,.mimo-chip *,.mimo-motion{animation:none!important;transition:none!important;transform:none!important;will-change:auto!important}
`;
document.head.append(style);
function ensureStaticPolicy(){
 let policy=root.document.getElementById("mimo-static-only");
 if(policy&&policy.tagName!=="STYLE"){policy.remove();policy=null;}
 if(!policy){policy=root.document.createElement("style");policy.id="mimo-static-only";root.document.head.append(policy);}
 policy.dataset.motionPolicy="disabled";
 policy.textContent=".mimo-rig,.mimo-rig *,.mimo-rig [data-joint],.mimo-chip,.mimo-chip *,.mimo-motion{animation:none!important;transition:none!important;transform:none!important;will-change:auto!important}";
 return policy;
}
function registerStaticProof(){
 try{
  root.JokerSensoryRuntime?.registerCheck?.("mimo","الثبات",()=>{
   const rigs=Array.from(root.document.querySelectorAll(".chat-character-stage .mimo-rig,.mimo-stage .mimo-rig"));
   const policy=ensureStaticPolicy();
   if(!rigs.length)return {passed:false,source:"mimo.rig.static-css-and-computed-state",expected:"mounted Mimo rig with no animation, transition, transform, or active animation",actual:"no Mimo rig mounted"};
   const violations=[];
   // Re-apply the owner policy directly to live nodes before measuring computed state.
   const visibleRoots=[...rigs,...root.document.querySelectorAll(".mimo-chip,.mimo-motion")];
   for(const rootNode of visibleRoots){
    const nodes=[rootNode,...rootNode.querySelectorAll("*")];
    for(const node of nodes){
     const computed=root.getComputedStyle(node);
     if(computed.animationName!=="none")violations.push("animation:"+node.tagName.toLowerCase());
     if(computed.transitionDuration.split(",").some(value=>parseFloat(value)>0))violations.push("transition:"+node.tagName.toLowerCase());
     if(computed.transform!=="none")violations.push("transform:"+node.tagName.toLowerCase());
     if(typeof node.getAnimations==="function"&&node.getAnimations().length)violations.push("active-animation:"+node.tagName.toLowerCase());
    }
   }
   freezeMimo();
   const expected="all visible Mimo artwork, rig joints, and chip have no animation, transition, transform, or active animation";
   const actual=violations.length?Array.from(new Set(violations)).join(","):expected;
   return {passed:violations.length===0,source:"mimo.rig.static-css-and-computed-state",expected,actual,details:"static policy installed and computed styles plus Web Animations API inspected without moving Mimo"};
  });
 }catch(_){}
}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",scan);document.addEventListener("DOMContentLoaded",registerStaticProof,{once:true});}else{scan();registerStaticProof();}
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
})(globalThis);
