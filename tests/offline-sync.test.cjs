const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../joker-offline-sync.js"),"utf8");
function harness(o={}){const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))};let online=o.online??false;let count=0;const execute=async(a,p)=>{if(a==="status")return{signedIn:true,userId:o.sessionUser||"owner-a"};if(a==="syncRecord"){count++;return o.syncRecord?o.syncRecord(p,count):{ok:true,conflict:false,data:p.data,updatedAt:"2026-12-27T01:00:00.000Z"}};throw Error("Unexpected action "+a)};const context={localStorage:storage,navigator:{onLine:online},Date,Math,JSON,Promise,Set,Map,Error};vm.runInNewContext(source,context);return{api:context.JokerOfflineSync.create({storage,execute,isOnline:()=>online}),data,setOnline:v=>online=v,get count(){return count}}}
test("offline changes persist locally and sync once after reconnect",async()=>{const h=harness();await h.api.remember({ownerId:"owner-a",appKey:"notes",recordKey:"one",data:{text:"base"},updatedAt:"2026-12-27T00:00:00.000Z"});await h.api.enqueue({ownerId:"owner-a",appKey:"notes",recordKey:"one",data:{text:"draft offline"}});assert.equal(h.count,0);assert.equal(h.api.snapshot().pending,1);assert.ok(h.data.get("joker.offline.sync.v1"));h.setOnline(true);await h.api.flush();assert.equal(h.count,1);assert.equal(h.api.snapshot().pending,0);assert.equal(h.api.getRecord("owner-a","notes","one").data.text,"draft offline")});
test("conflict is held until an explicit local resolution",async()=>{const h=harness({online:true,syncRecord:(p,n)=>n===1?{conflict:true,serverData:{text:"remote"},serverUpdatedAt:"2026-12-27T00:30:00.000Z"}:{ok:true,data:p.data,updatedAt:"2026-12-27T00:40:00.000Z"}});await h.api.remember({ownerId:"owner-a",appKey:"notes",recordKey:"one",data:{text:"base"},updatedAt:"2026-12-27T00:00:00.000Z"});const item=await h.api.enqueue({ownerId:"owner-a",appKey:"notes",recordKey:"one",data:{text:"local"}});assert.equal(h.api.snapshot().conflicts,1);await h.api.resolveConflict(item.id,"local");assert.equal(h.api.snapshot().conflicts,0);assert.equal(h.api.snapshot().pending,0);assert.equal(h.api.getRecord("owner-a","notes","one").data.text,"local")});
test("queued data is not sent under another user's session",async()=>{const h=harness({online:true,sessionUser:"owner-b"});await h.api.enqueue({ownerId:"owner-a",appKey:"notes",recordKey:"one",data:{text:"private"}});assert.equal(h.count,0);assert.equal(h.api.snapshot().queue[0].status,"blocked-owner")});
test("Book 176 is excluded from the active index",()=>{const src=fs.readFileSync(path.join(__dirname,"../joker-learning.js"),"utf8"),ctx={};vm.runInNewContext(src,ctx);assert.equal(ctx.JokerLearning.bookFor("مزامنة دون اتصال"),null);assert.equal(ctx.JokerLearning.books().some(x=>x.id===176),false)});

test("Book 176 practical lab persists locally before sync and exposes conflict choices",()=>{
 const lab=fs.readFileSync(path.join(__dirname,"../offline-sync-lab.html"),"utf8");
 assert.match(lab,/sync\.enqueue/);
 assert.match(lab,/sync\.flush/);
 assert.match(lab,/احتفظ بالنسخة المحلية/);
 assert.match(lab,/استخدم نسخة الخادم/);
 assert.match(lab,/signInAnonymously/);
 assert.match(lab,/loadVersionedRecord/);
});
