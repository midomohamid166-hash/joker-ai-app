/* Local visual presets; no network or account data. */
(function(){
"use strict";
const shapes=["circle","square","diamond","hexagon","pill"];
const symbols=["●","■","◆","⬢","★","✦","✿","✺"];
const palettes=[["#8b7aff","#28bfff"],["#e7b94b","#ff8a3d"],["#d45dff","#ff70b7"],["#20d3b2","#36a8ff"],["#ff657b","#ffb454"],["#70a7ff","#a58aff"],["#7ddc65","#29b7a4"],["#c5a3ff","#e7b94b"]];
const presets=Array.from({length:40},(_,i)=>({id:i+1,shape:shapes[Math.floor(i/8)],symbol:symbols[i%8],colors:palettes[i%8]}));
function apply(id){const p=presets.find(x=>x.id===Number(id))||presets[0],s=document.documentElement.style;
s.setProperty("--joker-accent",p.colors[0]);s.setProperty("--joker-accent2",p.colors[1]);s.setProperty("--joker-radius",p.shape==="circle"?"50%":p.shape==="pill"?"999px":p.shape==="square"?"4px":"12px");
document.documentElement.dataset.jokerShape=p.shape;document.documentElement.dataset.jokerPreset=String(p.id);return p;}
function get(){try{return Number(localStorage.getItem("joker.visual.preset")||1)}catch{return 1}}
function save(id){try{localStorage.setItem("joker.visual.preset",String(id));apply(id);return true}catch{return false}}
window.JokerVisual={presets,apply,save,get};apply(get());
})();
