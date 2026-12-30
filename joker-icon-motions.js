/* Independent icon motion controls for Joker AI home. */
(()=>{"use strict";
const KEY="joker.icon.motions.v1",names=["نبض","دوران","قفز","طفو","تأرجح","اهتزاز","توهج","وميض","ارتداد","انزلاق","ظهور","اختفاء","تكبير","تصغير","قلب","دوران ثلاثي","دوران مداري","تموّج","انفجار ضوئي","شرارات","موجة","مسح ضوئي","ارتعاش سحري","انفتاح","إغلاق","مسار ضوئي","تبديل","قفزة ثلاثية","مغناطيس","مخصصة"];
const selectors=[".cards .card-icon",".bottom-nav .nav-btn b",".top .icon-btn",".settings-fab",".start .robot-icon"];
let settings={items:{},speed:2.2,paused:false},targets=[];
try{settings={...settings,...JSON.parse(localStorage.getItem(KEY)||"{}")};settings.items=settings.items||{}}catch{}
const labelOf=(el,i)=>{const card=el.closest(".card");return card?.querySelector("strong")?.textContent?.trim()||el.closest(".nav-btn")?.textContent?.trim()||el.getAttribute("aria-label")||"أيقونة "+(i+1)};
function scan(){targets=[];document.querySelectorAll(selectors.join(",")).forEach((el,i)=>{if(el.closest("#jokerIconMotionSettings"))return;const id=el.dataset.jokerMotionId||"home-icon-"+i;el.dataset.jokerMotionId=id;el.classList.add("joker-motion-target");const index=targets.length;targets.push({id,el,label:labelOf(el,i),index});applyOne(id,el,index)});}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{}}
function applyOne(id,el,index=0){const n=Math.max(0,Math.min(29,Number(settings.items[id]??(index%30))));el.style.setProperty("--joker-motion-duration",Math.max(.45,Number(settings.speed)||2.2)+"s");el.style.setProperty("--joker-icon-animation",n<0?"none":"joker-m"+String(n+1).padStart(2,"0")+" var(--joker-motion-duration) ease-in-out infinite");el.classList.toggle("joker-motion-paused",!!settings.paused);}
function build(){if(document.getElementById("jokerIconMotionSettings"))return;const host=document.querySelector(".settings-card");if(!host)return;
const box=document.createElement("section");box.id="jokerIconMotionSettings";box.innerHTML='<h3>حركات الأيقونات · 30 حركة</h3><label>الأيقونة<select id="jokerMotionTarget"></select></label><label>الحركة<select id="jokerMotionType"><option value="-1">بدون حركة</option></select></label><label>سرعة الحركة <input id="jokerMotionSpeed" type="range" min=".45" max="5" step=".05" value="2.2"><span id="jokerMotionSpeedValue">2.2 ثانية</span></label><div class="motion-actions"><button type="button" id="jokerMotionPause">إيقاف الحركات</button><button type="button" id="jokerMotionReset">إعادة الضبط</button></div><p class="motion-note">اختر حركة مستقلة لكل أيقونة. الإعدادات محفوظة على هذا الجهاز، وتحترم إعداد تقليل الحركة.</p>';
host.appendChild(box);const target=box.querySelector("#jokerMotionTarget"),motion=box.querySelector("#jokerMotionType"),speed=box.querySelector("#jokerMotionSpeed");
names.forEach((name,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=(i+1)+" · "+name;motion.appendChild(o)});
function fillTargets(){const prev=target.value;target.replaceChildren();targets.forEach(t=>{const o=document.createElement("option");o.value=t.id;o.textContent=t.label;target.appendChild(o)});if(targets.some(t=>t.id===prev))target.value=prev;sync();}
function current(){return targets.find(t=>t.id===target.value)}
function sync(){const t=current();motion.value=String(settings.items[t?.id]??(t?.index??0)%30);speed.value=String(settings.speed);box.querySelector("#jokerMotionSpeedValue").textContent=Number(settings.speed).toFixed(2)+" ثانية";box.querySelector("#jokerMotionPause").textContent=settings.paused?"تشغيل الحركات":"إيقاف الحركات";}
target.addEventListener("change",sync);motion.addEventListener("change",()=>{const t=current();if(!t)return;settings.items[t.id]=Number(motion.value);applyOne(t.id,t.el);persist()});
speed.addEventListener("input",()=>{settings.speed=Number(speed.value);box.querySelector("#jokerMotionSpeedValue").textContent=settings.speed.toFixed(2)+" ثانية";targets.forEach(t=>applyOne(t.id,t.el));persist()});
box.querySelector("#jokerMotionPause").addEventListener("click",()=>{settings.paused=!settings.paused;targets.forEach(t=>applyOne(t.id,t.el,t.index));sync();persist()});
box.querySelector("#jokerMotionReset").addEventListener("click",()=>{settings.items={};settings.speed=2.2;settings.paused=false;targets.forEach(t=>applyOne(t.id,t.el));sync();persist()});
fillTargets();window.addEventListener("pageshow",()=>{scan();fillTargets()});
}
function boot(){scan();build();if(!document.getElementById("jokerIconMotionSettings"))setTimeout(()=>{scan();build()},250)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
