/* Local UI state only: no chat text, identity or personal data. */
(function(){
"use strict";
const key="joker.mimo.controls.v1";
let prefs={visible:true,muted:false};try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)||"{}"));}catch{}
let speaking=false,commit="unknown";
fetch("/api/health",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(d&&/^[0-9a-f]{7,40}$/i.test(d.commitSha||""))commit=d.commitSha.slice(0,7);}).catch(()=>{});
const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}};
const stage=()=>document.querySelector(".chat-character-stage");
function visible(el){if(!el||el.hidden)return false;const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0;}
function snapshot(){
 const buttons=[...document.querySelectorAll(".topbar button")].filter(visible).map(x=>x.dataset.uiName||x.getAttribute("aria-label")||x.title||x.textContent.trim()).filter(Boolean);
 const chip=document.getElementById("mimoChip"), btn=chip?.querySelector(".mimo-top-toggle");
 const img=stage()?.querySelector('[data-mimo-portrait] img');
 return {topButtons:buttons.slice(0,12),memoVisible:visible(img),memoSpeaking:!!speaking,memoMuted:!!prefs.muted,memoButtonPressed:btn?.getAttribute("aria-pressed")==="true",memoButtonAvailable:!!btn,section:"المحادثة"};
}
function apply(){
 const s=stage();if(!s)return;
 let fig=s.querySelector('[data-mimo-portrait]');
 if(!fig){fig=[...s.querySelectorAll("figure")].find(f=>f.textContent.trim()==="ميمو");if(fig)fig.dataset.mimoPortrait="1";}
 if(fig)fig.hidden=!prefs.visible;
 const chip=document.getElementById("mimoChip"), btn=chip?.querySelector(".mimo-top-toggle");
 const headerPortrait=chip?.querySelector('figure[data-mimo-header]');
 if(headerPortrait)headerPortrait.hidden=!prefs.visible;
 if(btn){btn.setAttribute("aria-pressed",String(prefs.visible));btn.setAttribute("aria-label",prefs.visible?"إخفاء ميمو":"إظهار ميمو");btn.title=prefs.visible?"إخفاء ميمو":"إظهار ميمو";btn.textContent=prefs.visible?"إخفاء ميمو":"إظهار ميمو";}
 let controls=s.querySelector(".mimo-controls");
 if(!controls){controls=document.createElement("div");controls.className="mimo-controls";
 const v=document.createElement("button"),m=document.createElement("button");
 v.type=m.type="button";v.onclick=toggleMimo;
 m.onclick=()=>{prefs.muted=!prefs.muted;save();apply();};controls.append(v,m);s.append(controls);}
 const [v,m]=controls.querySelectorAll("button");
 v.textContent=prefs.visible?"إخفاء ميمو":"إظهار ميمو";m.textContent=prefs.muted?"تفعيل تعليق ميمو":"كتم تعليق ميمو";
 v.setAttribute("aria-pressed",String(!prefs.visible));m.setAttribute("aria-pressed",String(prefs.muted));
}
// Only this control's owner receives its observed result.
function toggleMimo(event){
 if(!event.isTrusted)return;
 const expected=!prefs.visible;
 prefs.visible=expected;save();apply();
 const fig=stage()?.querySelector('[data-mimo-portrait]');
 const actual=fig?!fig.hidden:null;
 const button=document.getElementById("mimoChip")?.querySelector(".mimo-top-toggle");
 const ok=actual===expected&&button?.getAttribute("aria-pressed")===String(expected);
 window.JokerSensoryRuntime?.observe("interaction",{agentId:"mimo",sense:"اللمس",source:"mimo.visibility.toggle",event:event.type,element:"mimo visibility",expected:String(expected),actual:String(actual),status:ok?"observed":"mismatch",code:commit});
}
function incident(code){try{const k="joker.horus.ui-incidents.v1";let a=JSON.parse(localStorage.getItem(k)||"[]");a.push({code,commit,at:new Date().toISOString()});localStorage.setItem(k,JSON.stringify(a.slice(-50)));}catch{}}
function init(){
 const chip=document.getElementById("mimoChip");
 if(chip){const btn=document.createElement("button");btn.type="button";btn.className="mimo-top-toggle";btn.textContent="ميمو";btn.dataset.uiName="ميمو";btn.setAttribute("aria-label","ميمو");btn.onclick=toggleMimo;const portrait=[...chip.querySelectorAll("figure")].find(f=>f.querySelector('img[alt="ميمو"]'));
 if(portrait)portrait.dataset.mimoHeader="1";
 chip.append(btn);}
 for(const [id,name] of [["menuBtn","القائمة"],["settingsTop","الإعدادات"],["newTop","محادثة جديدة"]]){const e=document.getElementById(id);if(e)e.dataset.uiName=name;}
 apply();const portrait=stage()?.querySelector('[data-mimo-portrait] img');if(portrait){portrait.addEventListener("error",()=>incident("MIMO_IMAGE_LOAD_FAILED"));if(portrait.complete&&!portrait.naturalWidth)incident("MIMO_IMAGE_LOAD_FAILED");}const feed=document.getElementById("feed");if(feed)new MutationObserver(()=>{const s=stage();if(s&&!s.querySelector(".mimo-controls")){apply();const img=s.querySelector("[data-mimo-portrait] img");if(img)img.addEventListener("error",()=>incident("MIMO_IMAGE_LOAD_FAILED"));}}).observe(feed,{childList:true});
}
window.JokerUIState={snapshot,incident,comment(prompt=""){if(!prefs.muted&&prefs.visible){speaking=true;const q=String(prompt);return /مين|من أنت|انت مين|تعرف/i.test(q)?"أنا معاك، وجوكر هو اللي بيرد.":/أزرار|ازرار|الشريط|ظاهر/i.test(q)?"أنا متابع حالة الواجهة معاك.":"أنا متابع معاك.";}return null;},end(){speaking=false;}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
