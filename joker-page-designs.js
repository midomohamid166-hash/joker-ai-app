(function(){
"use strict";
const pageMap={
 "home.html":{id:"home",name:"الرئيسية",preset:1,layout:"hero",icon:"M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-5v-6h-5v6h-5A1.5 1.5 0 0 1 3 19.5z"},
 "chat.html":{id:"chat",name:"المحادثة",preset:2,layout:"conversation",icon:"M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.5A2.5 2.5 0 0 1 4 13z M8 8h8 M8 11h5"},
 "program-studio.html":{id:"program-studio",name:"صانع البرامج",preset:3,layout:"workspace",icon:"M8 5 3 12l5 7 M16 5l5 7-5 7 M14 3l-4 18"},
 "game-studio.html":{id:"game-studio",name:"صانع الألعاب",preset:4,layout:"arcade",icon:"M7 8h10a4 4 0 0 1 3.8 5.2l-1 3.3a2 2 0 0 1-3.3 1l-2-2.1h-5l-2 2.1a2 2 0 0 1-3.3-1l-1-3.3A4 4 0 0 1 7 8z M8 10v4 M6 12h4 M16 11h.01 M18 13h.01"},
 "media-studio.html":{id:"media-studio",name:"استوديو الوسائط",preset:5,layout:"gallery",icon:"M4 5h16v14H4z M4 15l5-5 4 4 3-3 4 4 M9 9h.01"},
 "video-studio.html":{id:"video-studio",name:"محرر الفيديو",preset:6,layout:"timeline",icon:"M4 5h12v14H4z M16 10l5-3v10l-5-3z M7 8h6 M7 11h3"},
 "store.html":{id:"store",name:"المتجر",preset:7,layout:"catalog",icon:"M3 8h18l-2 13H5z M3 8l2-5h14l2 5 M9 8a3 3 0 0 0 6 0"},
 "projects.html":{id:"projects",name:"مشاريعي",preset:8,layout:"board",icon:"M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3z M7 12h10 M7 15h7"},
 "admin-dashboard.html":{id:"admin-dashboard",name:"لوحة الإدارة",preset:9,layout:"dashboard",icon:"M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z"},
 "cyber-lab.html":{id:"cyber-lab",name:"الأمان والاختبار",preset:10,layout:"lab",icon:"M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z M8.5 12l2.2 2.2 4.8-5"},
 "account.html":{id:"account",name:"الحسابات",preset:11,layout:"profile",icon:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0"},
 "library.html":{id:"library",name:"المكتبة",preset:12,layout:"library",icon:"M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21z M4 4.5V21 M8 6h8 M8 10h8"}
};
const file=(location.pathname.split("/").pop()||"home.html").toLowerCase();
const page=pageMap[file]||pageMap["home.html"];
const root=document.documentElement;
const shapes=["circle","square","diamond","hexagon","pill","cut-corner","capsule","octagon","ticket","soft-square"];
const colors=[
["#8b7aff","#28bfff"],["#e7b94b","#ff8a3d"],["#d45dff","#ff70b7"],["#20d3b2","#36a8ff"],["#ff657b","#ffb454"],["#70a7ff","#a58aff"],["#7ddc65","#29b7a4"],["#c5a3ff","#e7b94b"],["#38bdf8","#818cf8"],["#fb7185","#f97316"],
["#2dd4bf","#84cc16"],["#a78bfa","#ec4899"],["#f59e0b","#ef4444"],["#06b6d4","#3b82f6"],["#84cc16","#14b8a6"],["#e879f9","#8b5cf6"],["#f472b6","#c084fc"],["#facc15","#fb923c"],["#34d399","#22d3ee"],["#60a5fa","#c084fc"],
["#f87171","#fbbf24"],["#2dd4bf","#a3e635"],["#818cf8","#38bdf8"],["#e879f9","#fb7185"],["#fbbf24","#a3e635"],["#22d3ee","#a78bfa"],["#fb923c","#f472b6"],["#4ade80","#38bdf8"],["#c084fc","#f0abfc"],["#f97316","#facc15"],
["#14b8a6","#0ea5e9"],["#a3e635","#4ade80"],["#93c5fd","#c4b5fd"],["#fda4af","#fdba74"],["#67e8f9","#a5b4fc"],["#d8b4fe","#f9a8d4"],["#bef264","#5eead4"],["#fcd34d","#f9a8d4"],["#7dd3fc","#c4b5fd"],["#86efac","#67e8f9"]
];
const layouts=["hero","conversation","workspace","arcade","gallery","timeline","catalog","board","dashboard","lab"];
const radii={circle:"50%",square:"3px",diamond:"7px",hexagon:"13px",pill:"999px","cut-corner":"5px",capsule:"22px",octagon:"11px",ticket:"9px","soft-square":"16px"};
function apply(n){
 const i=Math.max(1,Math.min(40,Number(n)||page.preset))-1;
 const shape=shapes[Math.floor(i/4)%shapes.length],style=["glass","solid","outline","gradient"][i%4];
 root.dataset.jokerPage=page.id;root.dataset.jokerLayout=layouts[i%10];root.dataset.jokerStyle=style;root.dataset.jokerShape=shape;root.dataset.jokerPreset=String(i+1);
 root.style.setProperty("--joker-accent",colors[i][0]);root.style.setProperty("--joker-accent2",colors[i][1]);root.style.setProperty("--joker-radius",radii[shape]);
 const key="joker.page.design."+page.id;try{localStorage.setItem(key,String(i+1))}catch(_){}
 document.querySelectorAll("[data-joker-preset-choice]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.jokerPresetChoice)===i+1)));
 return i+1;
}
function svg(d,cls){return '<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
function addPageMark(){
 const h=document.querySelector("h1");
 if(!h||h.querySelector(".joker-page-mark"))return;
 const mark=document.createElement("span");mark.className="joker-page-mark";mark.innerHTML=svg(page.icon,"joker-page-svg");h.prepend(mark);
}
function addPicker(){
 if(document.getElementById("jokerPageDesignPicker"))return;
 const wrap=document.createElement("details");wrap.id="jokerPageDesignPicker";wrap.className="joker-design-picker";
 const summary=document.createElement("summary");summary.setAttribute("aria-label","إعدادات تصميم الصفحة");summary.innerHTML=svg("M12 3v3M12 18v3M3 12h3M18 12h3","joker-picker-svg")+'<span>تصميم الصفحة</span>';
 const panel=document.createElement("div");panel.className="joker-design-panel";panel.innerHTML='<strong>إعدادات التصميم · '+page.name+'</strong><p>40 تصميمًا مستقلًا لهذه الصفحة — الحفظ على هذا الجهاز.</p>';
 const grid=document.createElement("div");grid.className="joker-design-options";
 for(let i=1;i<=40;i++){
  const b=document.createElement("button");b.type="button";b.className="joker-design-option";b.dataset.jokerPresetChoice=String(i);b.setAttribute("aria-label","التصميم "+i);b.innerHTML='<span class="joker-option-symbol" style="--a:'+colors[i-1][0]+';--b:'+colors[i-1][1]+'">'+svg("M12 2 22 12 12 22 2 12z","joker-option-svg")+'</span><small>'+String(i).padStart(2,"0")+'</small>';
  b.addEventListener("click",()=>apply(i));grid.appendChild(b);
 }
 panel.appendChild(grid);wrap.append(summary,panel);const settings=document.querySelector(".settings-card");if(settings){settings.appendChild(wrap);}else{const settingsButton=document.querySelector("#settingsBtn,[aria-label*=إعدادات],[title*=إعدادات]");if(settingsButton){const host=settingsButton.closest("header,.top,.topbar")||settingsButton.parentElement;host?.appendChild(wrap);}else{document.body.appendChild(wrap);}}
}
function boot(){
 const key="joker.page.design."+page.id;let chosen=page.preset;
 try{const n=Number(localStorage.getItem(key));if(n>=1&&n<=40)chosen=n}catch(_){}
 apply(chosen);addPageMark();addPicker();
 try {
  const choices=JSON.parse(localStorage.getItem("joker-design-page-choices-v1")||"{}");
  const index=choices[page.id];if(!Number.isInteger(index))return;
  const req=indexedDB.open("joker-design-gallery-db",1);
  req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains("gallery")){db.close();return;}
   const tx=db.transaction("gallery","readonly"),get=tx.objectStore("gallery").get("all");
   get.onsuccess=()=>{const item=get.result?.items?.[index];if(!item||item.kind!=="page"||!/^data:image\/(png|jpeg|webp);base64,/i.test(item.data||""))return;
    document.body.style.backgroundImage='linear-gradient(rgba(16,9,29,.76),rgba(16,9,29,.76)),url("'+item.data+'")';document.body.style.backgroundSize="cover";document.body.style.backgroundPosition="center";document.body.style.backgroundAttachment="fixed";};
   tx.oncomplete=()=>db.close();};
 }catch(_){} 
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();