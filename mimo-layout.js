(function(root){"use strict";
const observed=new WeakSet();
function classify(width){return width<=600?"compact":width<=900?"tablet":"wide";}
function apply(stage){const viewport=Number(root.innerWidth)||stage.getBoundingClientRect?.().width||0;const measured=Number(stage.getBoundingClientRect?.().width)||viewport;const width=Math.min(viewport||measured,measured||viewport);const mode=classify(width);stage.dataset.mimoLayout=mode;stage.style?.setProperty("--mimo-layout-gap",mode==="compact"?"6px":mode==="tablet"?"16px":"clamp(12px,5vw,38px)");stage.style?.setProperty("--mimo-avatar-width",mode==="compact"?"48%":mode==="tablet"?"46%":"46%");return mode;}
function scan(){for(const stage of root.document.querySelectorAll(".chat-character-stage")){apply(stage);if(!observed.has(stage)&&typeof root.ResizeObserver==="function"){const observer=new root.ResizeObserver(()=>apply(stage));observer.observe(stage);observed.add(stage);}}}
root.JokerMimoLayout={scan,apply,classify};
root.addEventListener?.("resize",scan);
root.visualViewport?.addEventListener?.("resize",scan);
if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",scan);else scan();
new root.MutationObserver(scan).observe(root.document.documentElement,{childList:true,subtree:true});
})(globalThis);