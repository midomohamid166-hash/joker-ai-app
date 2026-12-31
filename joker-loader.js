/* Joker AI loading motifs — local, lightweight SVG, no remote assets. */
(()=>{"use strict";
const names=["العنقاء النارية","اليونيكورن","نحلة العسل","الحوت الأزرق","الثعلب الناري","بومة النجوم","التنين الناري","جوكر الصاروخ","قطار الذهب","التنين الجليدي","السمكة الذهبية","البرق البنفسجي"];
const symbols=["🔥","🦄","🐝","🐋","🦊","🦉","🐉","🚀","🚂","🐲","🐠","⚡"];
const colors=["#ff9b32","#52dfff","#ffcb37","#26bfff","#ff6329","#b46aff","#ff8b27","#d46bff","#ffbc43","#8ceaff","#39cfff","#ae63ff"];
let selected=0;try{let old=Number(localStorage.getItem("joker.loader")||0);selected=Number.isInteger(old)&&old>=0&&old<12?old:0;}catch{}
const style=document.createElement("style");style.textContent=`
.jl-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#08051be8;direction:rtl;color:#fff;font-family:system-ui}
.jl-overlay[hidden]{display:none}.jl-box{width:min(92vw,480px);text-align:center;padding:18px;border:1px solid #8057bc;border-radius:22px;background:#100b25}
.jl-track{height:44px;border:2px solid var(--jl);border-radius:28px;overflow:hidden;margin:14px 0;background:#09091d;direction:ltr;box-shadow:0 0 12px var(--jl)}
.jl-fill{height:100%;width:var(--pct,0%);border-radius:24px;background:repeating-linear-gradient(115deg,transparent 0 12px,#ffffff36 13px 15px,transparent 16px 28px),linear-gradient(90deg,#20133d,var(--jl));box-shadow:0 0 10px var(--jl)}
.jl-motif{font-size:42px;line-height:1.1;filter:drop-shadow(0 0 8px var(--jl));display:block}
.jl-preview{display:grid;justify-items:center;gap:4px}.jl-preview .jl-track{width:100%;height:22px;margin:4px 0;--pct:65%}
.jl-choice,.jl-close{background:#211537;color:#fff;border:1px solid #8254ad;border-radius:14px;padding:10px;cursor:pointer}.jl-choice[aria-pressed=true]{border-color:#ffc34b;box-shadow:0 0 8px #ffc34b88}
.jl-percent{display:block;color:#ffd36b;font-variant-numeric:tabular-nums}
`;document.head.append(style);
function motif(i){return '<span class="jl-motif" style="--jl:'+colors[i]+'" aria-hidden="true">'+symbols[i]+'</span>'}
let overlay;
function setProgress(value){if(!overlay)return;const n=Math.max(0,Math.min(100,Number(value)||0));const box=overlay.querySelector(".jl-box");box.style.setProperty("--pct",n+"%");const label=box.querySelector(".jl-percent");if(label)label.textContent=Math.round(n)+"٪";}
function show(){if(!overlay){overlay=document.createElement("div");overlay.className="jl-overlay";overlay.setAttribute("role","status");overlay.setAttribute("aria-live","polite");document.body.append(overlay)}let i=selected;overlay.innerHTML='<div class="jl-box" style="--jl:'+colors[i%colors.length]+'">'+motif(i)+'<strong>جاري التحميل...</strong><div class="jl-track"><div class="jl-fill"></div></div><span class="jl-percent">0٪</span></div>';overlay.hidden=false;setProgress(0);}
function hide(){if(overlay)overlay.hidden=true}
function picker(){let p=document.createElement("div");p.className="jl-overlay";p.innerHTML='<div class="jl-box" style="max-height:80vh;overflow:auto"><h2>أشكال التحميل</h2><div class="jl-options" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div><button class="jl-close" type="button">إغلاق</button></div>';let grid=p.querySelector(".jl-options");names.forEach((n,i)=>{let b=document.createElement("button");b.className="jl-choice";b.type="button";b.setAttribute("aria-pressed",String(i===selected));b.innerHTML='<div class="jl-preview" style="--jl:'+colors[i%colors.length]+'">'+motif(i)+'<span>'+n+'</span><div class="jl-track"><div class="jl-fill"></div></div></div>';b.onclick=()=>{selected=i;try{localStorage.setItem("joker.loader",String(i))}catch{}grid.querySelectorAll("button").forEach((x,j)=>x.setAttribute("aria-pressed",String(j===i)))};grid.append(b)});p.querySelector(".jl-close").onclick=()=>p.remove();document.body.append(p)}
window.JokerLoader={show,hide,picker,setProgress};
})();