/* Local task ledger: only real calls recorded; no prompts or secrets. */
(function(root){"use strict";
const key="joker.lab.tasks.v1";let memory=[];const listeners=new Set();
function read(){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch{return memory.slice()}}
function write(a){memory=a.slice(-100);try{localStorage.setItem(key,JSON.stringify(memory))}catch{};listeners.forEach(f=>f());}
function start(agent,task){const id=Date.now()+"-"+Math.random().toString(36).slice(2,8);const a=read();a.push({id,agent,task,status:"running",started:new Date().toISOString()});write(a);return id}
function finish(id,status,detail){const a=read(),t=a.find(x=>x.id===id);if(!t)return;t.status=status;t.detail=String(detail||"").slice(0,160);t.ended=new Date().toISOString();write(a)}
function subscribe(f){listeners.add(f);return()=>listeners.delete(f)}
if(typeof window!=="undefined")window.addEventListener("storage",e=>{if(e.key===key)listeners.forEach(f=>f())});
root.JokerTaskLedger={start,finish,read,subscribe};
})(globalThis);