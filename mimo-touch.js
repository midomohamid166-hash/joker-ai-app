/* Accessible, real click/touch and keyboard activation for Mimo's avatar. */
(function(root){
"use strict";
function install({chip,activate}={}){
 if(!chip||typeof activate!=="function")return {installed:false,reason:"missing_target_or_action"};
 if(chip.dataset?.mimoTouchInstalled==="true")return {installed:true,duplicate:true};
 if(chip.dataset)chip.dataset.mimoTouchInstalled="true";
 chip.setAttribute?.("role","button");
 chip.setAttribute?.("tabindex","0");
 chip.setAttribute?.("aria-keyshortcuts","Enter Space");
 const invoke=(eventType)=>{
  let result;
  try{result=activate();}catch(error){root.console?.error?.("Mimo touch action failed:",error);return false;}
  try{root.JokerSensoryRuntime?.observe("interaction",{agentId:"mimo",sense:"اللمس",source:"mimo.touch",expected:"Mimo activation invoked",actual:"Mimo activation invoked",event:eventType,status:"observed"});}catch(_){}
  return result!==false;
 };
 const click=()=>invoke("click");
 const keydown=e=>{
  if(e.key!=="Enter"&&e.key!==" ")return;
  e.preventDefault?.();
  if(e.repeat)return;
  invoke(e.key==="Enter"?"keyboard-enter":"keyboard-space");
 };
 chip.addEventListener("click",click);
 chip.addEventListener("keydown",keydown);
 return {installed:true,destroy(){chip.removeEventListener("click",click);chip.removeEventListener("keydown",keydown);if(chip.dataset)delete chip.dataset.mimoTouchInstalled;}};
}
root.JokerMimoTouch={install};
})(globalThis);
