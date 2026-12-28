/* Forty distinct local visual presets: unique palette, icon glyph, and control geometry. */
(function(){
"use strict";
const shapes=["circle","square","diamond","hexagon","pill","cut-corner","capsule","octagon","ticket","soft-square"];
const symbols=["●","■","◆","⬢","✦","✧","✺","✿","⬟","⬡","◈","◉","◎","◌","◍","◐","◑","◒","◓","◔","◕","◖","◗","◘","◙","◚","◛","◜","◝","◞","◟","◠","◡","◢","◣","◤","◥","◧","◨","◩"];
const palettes=[
["#8b7aff","#28bfff"],["#e7b94b","#ff8a3d"],["#d45dff","#ff70b7"],["#20d3b2","#36a8ff"],
["#ff657b","#ffb454"],["#70a7ff","#a58aff"],["#7ddc65","#29b7a4"],["#c5a3ff","#e7b94b"],
["#38bdf8","#818cf8"],["#fb7185","#f97316"],["#2dd4bf","#84cc16"],["#a78bfa","#ec4899"],
["#f59e0b","#ef4444"],["#06b6d4","#3b82f6"],["#84cc16","#14b8a6"],["#e879f9","#8b5cf6"],
["#f472b6","#c084fc"],["#facc15","#fb923c"],["#34d399","#22d3ee"],["#60a5fa","#c084fc"],
["#f87171","#fbbf24"],["#2dd4bf","#a3e635"],["#818cf8","#38bdf8"],["#e879f9","#fb7185"],
["#fbbf24","#a3e635"],["#22d3ee","#a78bfa"],["#fb923c","#f472b6"],["#4ade80","#38bdf8"],
["#c084fc","#f0abfc"],["#f97316","#facc15"],["#14b8a6","#0ea5e9"],["#a3e635","#4ade80"],
["#93c5fd","#c4b5fd"],["#fda4af","#fdba74"],["#67e8f9","#a5b4fc"],["#d8b4fe","#f9a8d4"],
["#bef264","#5eead4"],["#fcd34d","#f9a8d4"],["#7dd3fc","#c4b5fd"],["#86efac","#67e8f9"]
];
const presets=Array.from({length:40},(_,i)=>({id:i+1,shape:shapes[Math.floor(i/4)],symbol:symbols[i],colors:palettes[i],style:["glass","solid","outline","gradient"][i%4]}));
function apply(id){
 const p=presets.find(x=>x.id===Number(id))||presets[0],s=document.documentElement.style,d=document.documentElement;
 s.setProperty("--joker-accent",p.colors[0]);s.setProperty("--joker-accent2",p.colors[1]);
 const radii={"circle":"50%","square":"4px","diamond":"8px","hexagon":"14px","pill":"999px","cut-corner":"5px","capsule":"22px","octagon":"12px","ticket":"10px","soft-square":"16px"};
 s.setProperty("--joker-radius",radii[p.shape]||"12px");
 d.dataset.jokerShape=p.shape;d.dataset.jokerPreset=String(p.id);d.dataset.jokerStyle=p.style;
 return p;
}
function get(){try{return Number(localStorage.getItem("joker.visual.preset")||1)}catch{return 1}}
function save(id){try{localStorage.setItem("joker.visual.preset",String(id));apply(id);return true}catch{return false}}
window.JokerVisual={presets,apply,save,get};apply(get());
})();
