/* Joker AI loading motifs — local, lightweight SVG, no remote assets. */
(()=>{"use strict";
const names=["تاج ملكي","عقل نابض","شخص يمشي","قلب نابض","صاروخ","مجرة","شريحة ذكية","كوكب","ساعة رملية","كتاب","جرعة","درع","جوهرة","بوابة","كنز","سيف","روبوت","بطارية","سيارة","قبعة الجوكر"];
const icons=[
'<path d="M5 13l5 5 6-11 6 11 5-5-3 15H8z"/><circle cx="16" cy="23" r="2"/>',
'<path d="M16 6C8 2 4 9 6 14c-5 4-2 12 5 12 2 4 5 2 5-1V6zm0 0c8-4 12 3 10 8 5 4 2 12-5 12-2 4-5 2-5-1"/><path d="M8 13l5 3-3 5m14-8-5 3 3 5"/>',
'<circle cx="16" cy="7" r="5"/><path d="M10 16l6-3 5 4 6 1M16 14l-2 8-7 7m7-7 7 7M7 16l5 1"/><path d="M12 7h8"/>',
'<path d="M16 28C-7 13 8 1 16 11 24 1 39 13 16 28z"/>',
'<path d="M10 22C9 11 19 4 29 3c-1 10-8 20-19 19zm0 0-5 6 1-10 6-5m4 9-2 7 9-5 2-7"/><circle cx="21" cy="11" r="3"/>',
'<path d="M3 17c5-15 27-15 26-2-1 11-23 17-23 4 0-7 16-12 18-5 2 5-8 9-11 4"/>',
'<rect x="7" y="7" width="18" height="18" rx="3"/><path d="M12 2v5m8-5v5m-8 18v5m8-5v5M2 12h5m-5 8h5m18-8h5m-5 8h5"/><text x="16" y="20" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">AI</text>',
'<circle cx="16" cy="16" r="9"/><ellipse cx="16" cy="16" rx="16" ry="5" transform="rotate(-25 16 16)"/>',
'<path d="M7 3h18M7 29h18M9 3c0 8 2 10 7 13-5 3-7 5-7 13m14-26c0 8-2 10-7 13 5 3 7 5 7 13"/>',
'<path d="M16 9C10 4 5 5 2 6v19c6-2 10-1 14 3 4-4 8-5 14-3V6c-3-1-8-2-14 3zm0 0v19"/>',
'<path d="M12 3h8v8l7 12c3 7-25 7-22 0l7-12zm-3 17h14"/>',
'<path d="M16 2l12 5v10c0 6-7 11-12 14C11 28 4 23 4 17V7z"/><path d="M10 16l4 4 8-9"/>',
'<path d="M3 11l6-8h14l6 8-13 18zM3 11h26M9 3l7 26 7-26"/>',
'<ellipse cx="16" cy="16" rx="11" ry="14"/><ellipse cx="16" cy="16" rx="6" ry="10"/>',
'<path d="M3 14h26v14H3zM3 14c0-15 26-15 26 0M3 19h26"/><rect x="13" y="16" width="6" height="7" rx="1"/>',
'<path d="M8 25l17-22 4-1-1 5-17 21m-8-8 12 9m-9 1 5-6"/>',
'<rect x="4" y="6" width="24" height="19" rx="8"/><path d="M16 2v4M8 28h16"/><circle cx="11" cy="15" r="2"/><circle cx="21" cy="15" r="2"/>',
'<rect x="2" y="7" width="25" height="18" rx="4"/><path d="M27 12h3v8h-3M17 9l-7 9h6l-2 5 8-10h-6z"/>',
'<path d="M3 19l4-9h16l6 9v6H3z"/><circle cx="9" cy="25" r="3"/><circle cx="23" cy="25" r="3"/><path d="M7 16h17"/>',
'<path d="M3 25c7-3 10-8 13-21l10 16 3 5c-8 6-19 6-26 0z"/><path d="M9 21l16 2"/>'
];
const colors=["#ffc34b","#42dfff","#c16bff","#ff498a","#ff9a42","#bb68ff","#44e5a0","#59caff"];
let selected=0;try{selected=Math.max(0,Math.min(19,Number(localStorage.getItem("joker.loader")||0)||0))}catch{}
const style=document.createElement("style");style.textContent=`
.jl-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#100923e8;direction:rtl;color:#fff;font-family:system-ui;backdrop-filter:blur(4px)}
.jl-overlay[hidden]{display:none}.jl-box{width:min(86vw,360px);text-align:center;padding:22px;border:1px solid #a876e9;border-radius:24px;background:linear-gradient(150deg,#30204f,#100b25);box-shadow:0 0 28px #8546ff66}
.jl-motif{width:86px;height:86px;margin:auto;display:grid;place-items:center;color:var(--jl);filter:drop-shadow(0 0 9px var(--jl));animation:jl-pulse 1.1s ease-in-out infinite}
.jl-motif svg{width:100%;height:100%;fill:#ffffff16;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.jl-motif.walk{animation:jl-walk .45s ease-in-out infinite alternate}.jl-motif.spin{animation:jl-spin 2s linear infinite}
.jl-track{height:12px;border:1px solid var(--jl);border-radius:20px;overflow:hidden;margin:14px 0;background:#100b25;direction:ltr}.jl-fill{height:100%;width:var(--pct,0%);border-radius:20px;background:linear-gradient(90deg,#6a37c9,var(--jl));box-shadow:0 0 10px var(--jl)}
.jl-preview .jl-fill{animation:jl-fill 2s ease-in-out infinite alternate}
.jl-percent{display:block;font-size:14px;color:#ffd36b;font-variant-numeric:tabular-nums}
.jl-motif.walk svg{animation:jl-step .35s ease-in-out infinite alternate;transform-origin:center}
.jl-motif.brain svg{animation:jl-brain .85s ease-in-out infinite}
@keyframes jl-step{from{transform:rotate(-9deg) translateY(0)}to{transform:rotate(9deg) translateY(-3px)}}
@keyframes jl-brain{0%,100%{transform:scale(1)}25%{transform:scale(1.14)}45%{transform:scale(1.03)}65%{transform:scale(1.1)}}
@media(prefers-reduced-motion:reduce){.jl-motif svg{animation:none!important}}.jl-preview .jl-track{margin:8px 0}.jl-preview{display:grid;justify-items:center;gap:4px}.jl-preview .jl-motif{width:48px;height:48px}.jl-choice{background:#211537;color:#fff;border:1px solid #8254ad;border-radius:14px;padding:10px;cursor:pointer}.jl-choice[aria-pressed=true]{border-color:#ffc34b;box-shadow:0 0 8px #ffc34b88}
@keyframes jl-pulse{50%{transform:scale(1.12);filter:drop-shadow(0 0 16px var(--jl))}}@keyframes jl-walk{to{transform:translateX(8px) rotate(5deg)}}@keyframes jl-spin{to{transform:rotate(360deg)}}@keyframes jl-fill{from{width:15%}to{width:100%}}
@media(prefers-reduced-motion:reduce){.jl-motif,.jl-preview .jl-fill{animation:none!important}}
`;document.head.append(style);
function motif(i){return '<div class="jl-motif '+(i===2||i===16?'walk':i===1?'brain':[5,7,13].includes(i)?'spin':'')+'" style="--jl:'+colors[i%colors.length]+'"><svg viewBox="0 0 32 32" aria-hidden="true">'+icons[i]+'</svg></div>'}
let overlay;
function setProgress(value){if(!overlay)return;const n=Math.max(0,Math.min(100,Number(value)||0));const box=overlay.querySelector(".jl-box");box.style.setProperty("--pct",n+"%");const label=box.querySelector(".jl-percent");if(label)label.textContent=Math.round(n)+"٪";}
function show(){if(!overlay){overlay=document.createElement("div");overlay.className="jl-overlay";overlay.setAttribute("role","status");overlay.setAttribute("aria-live","polite");document.body.append(overlay)}let i=selected;overlay.innerHTML='<div class="jl-box" style="--jl:'+colors[i%colors.length]+'">'+motif(i)+'<strong>جاري التحميل...</strong><div class="jl-track"><div class="jl-fill"></div></div><span class="jl-percent">0٪</span></div>';overlay.hidden=false;setProgress(0);}
function hide(){if(overlay)overlay.hidden=true}
function picker(){let p=document.createElement("div");p.className="jl-overlay";p.innerHTML='<div class="jl-box" style="max-height:80vh;overflow:auto"><h2>أشكال التحميل</h2><div class="jl-options" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div><button class="jl-close" type="button">إغلاق</button></div>';let grid=p.querySelector(".jl-options");names.forEach((n,i)=>{let b=document.createElement("button");b.className="jl-choice";b.type="button";b.setAttribute("aria-pressed",String(i===selected));b.innerHTML='<div class="jl-preview" style="--jl:'+colors[i%colors.length]+'">'+motif(i)+'<span>'+n+'</span><div class="jl-track"><div class="jl-fill"></div></div></div>';b.onclick=()=>{selected=i;try{localStorage.setItem("joker.loader",String(i))}catch{}grid.querySelectorAll("button").forEach((x,j)=>x.setAttribute("aria-pressed",String(j===i)))};grid.append(b)});p.querySelector(".jl-close").onclick=()=>p.remove();document.body.append(p)}
window.JokerLoader={show,hide,picker,setProgress};
})();