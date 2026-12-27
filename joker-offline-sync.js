(function(root){"use strict";
const DB="joker-offline-sync-v1",STORE="state",KEY="joker.offline.sync.v1",VERSION=1;
const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const uuid=()=>root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)});
const rk=(o,a,k)=>JSON.stringify([o,a,k]);
function create(options){
 options=options||{};const storage=options.storage||(()=>{try{return root.localStorage}catch(_){return null}})();
 const execute=options.execute||((a,p)=>root.JokerSupabase.execute(a,p)),online=options.isOnline||(()=>!root.navigator||root.navigator.onLine!==false),listeners=new Set();
 let state={version:VERSION,queue:[],records:{}},dbPromise=null,readyPromise=null,flushPromise=null,started=false;
 const fallbackRead=()=>{try{const v=JSON.parse(storage&&storage.getItem(KEY)||"null");return v&&v.version===VERSION&&Array.isArray(v.queue)&&v.records?v:null}catch(_){return null}};
 const fallbackWrite=v=>{try{if(!storage)return false;storage.setItem(KEY,JSON.stringify(v));return true}catch(_){return false}};
 function openDb(){if(!root.indexedDB)return Promise.resolve(null);if(dbPromise)return dbPromise;dbPromise=new Promise(resolve=>{try{const q=root.indexedDB.open(DB,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE)};q.onsuccess=()=>resolve(q.result);q.onerror=()=>resolve(null);q.onblocked=()=>resolve(null)}catch(_){resolve(null)}});return dbPromise}
 async function readState(){const db=await openDb();if(db){const v=await new Promise(resolve=>{try{const q=db.transaction(STORE,"readonly").objectStore(STORE).get("root");q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>resolve(null)}catch(_){resolve(null)}});if(v&&v.version===VERSION&&Array.isArray(v.queue)&&v.records)return v}return fallbackRead()||{version:VERSION,queue:[],records:{}}}
 async function persist(){const v=copy(state),db=await openDb();if(db){const ok=await new Promise(resolve=>{try{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(v,"root");tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false)}catch(_){resolve(false)}});if(ok)return true}return fallbackWrite(v)}
 const snapshot=()=>{const q=copy(state.queue);return{online:!!online(),pending:q.filter(x=>["pending","syncing","blocked-owner"].includes(x.status)).length,conflicts:q.filter(x=>x.status==="conflict").length,queue:q}};
 const emit=()=>{const s=snapshot();listeners.forEach(fn=>{try{fn(s)}catch(_){}})};
 async function ready(){if(!readyPromise)readyPromise=readState().then(v=>(state=v,snapshot()));return readyPromise}
 const getRecord=(o,a,k)=>state.records[rk(o,a,k)]?copy(state.records[rk(o,a,k)]):null;
 async function remember(x){await ready();if(!x||!x.ownerId||!x.appKey||!x.recordKey)throw Error("بيانات السجل المحلي غير مكتملة.");state.records[rk(x.ownerId,x.appKey,x.recordKey)]={ownerId:String(x.ownerId),data:copy(x.data||{}),updatedAt:x.updatedAt||null};if(!await persist())throw Error("تعذر حفظ النسخة المحلية.");emit();return getRecord(x.ownerId,x.appKey,x.recordKey)}
 async function enqueue(x){await ready();if(!x||!x.ownerId||!x.appKey||!x.recordKey||!x.data||typeof x.data!=="object"||Array.isArray(x.data))throw Error("بيانات المزامنة غير صالحة.");
  const prev=state.records[rk(x.ownerId,x.appKey,x.recordKey)],base=Object.prototype.hasOwnProperty.call(x,"baseUpdatedAt")?x.baseUpdatedAt:(prev&&prev.updatedAt)||null;
  const old=state.queue.find(q=>q.ownerId===String(x.ownerId)&&q.appKey===String(x.appKey)&&q.recordKey===String(x.recordKey)&&q.status!=="syncing"&&q.status!=="conflict"),item=old||{id:uuid(),createdAt:new Date().toISOString(),attempts:0};
  Object.assign(item,{mutationId:old?uuid():item.id,ownerId:String(x.ownerId),appKey:String(x.appKey),recordKey:String(x.recordKey),data:copy(x.data),baseUpdatedAt:base,status:"pending",lastError:null});delete item.serverData;delete item.serverUpdatedAt;if(!old)state.queue.push(item);
  if(!await persist()){if(!old)state.queue=state.queue.filter(q=>q.id!==item.id);throw Error("تعذر حفظ التغيير على الجهاز؛ لم تُرسل أي بيانات للسحابة.");}emit();if(online())await flush();return copy(item)
 }
 async function flush(){await ready();if(flushPromise)return flushPromise;if(!online())return snapshot();
  flushPromise=(async()=>{let s;try{s=await execute("status")}catch(_){return snapshot()}if(!s||!s.signedIn||!s.userId)return snapshot();
   for(const item of state.queue.slice()){if(item.status==="conflict")continue;if(item.ownerId!==s.userId){item.status="blocked-owner";await persist();continue}item.status="syncing";await persist();emit();
    try{const r=await execute("syncRecord",{appKey:item.appKey,recordKey:item.recordKey,data:item.data,baseUpdatedAt:item.baseUpdatedAt,mutationId:item.mutationId});
     if(r&&r.conflict){item.status="conflict";item.serverData=copy(r.serverData);item.serverUpdatedAt=r.serverUpdatedAt||null;item.serverMissing=!!r.serverMissing}
     else if(r&&r.ok===true){state.records[rk(item.ownerId,item.appKey,item.recordKey)]={ownerId:item.ownerId,data:copy(r.data||item.data),updatedAt:r.updatedAt||null};state.queue=state.queue.filter(q=>q.id!==item.id)}
     else throw Error(r&&r.error||"استجابة المزامنة غير صالحة.");await persist();emit()
    }catch(e){item.status="pending";item.attempts=(item.attempts||0)+1;item.lastError=String(e&&e.message||e);await persist();emit();break}
   }return snapshot()
  })().finally(()=>{flushPromise=null});return flushPromise
 }
 async function resolveConflict(id,choice){await ready();const item=state.queue.find(q=>q.id===id&&q.status==="conflict");if(!item)throw Error("التعارض المطلوب غير موجود.");const k=rk(item.ownerId,item.appKey,item.recordKey);
  if(choice==="server"){state.records[k]={ownerId:item.ownerId,data:copy(item.serverData||{}),updatedAt:item.serverUpdatedAt||null};state.queue=state.queue.filter(q=>q.id!==item.id)}
  else if(choice==="local"){item.baseUpdatedAt=item.serverUpdatedAt||null;item.mutationId=uuid();item.status="pending";item.attempts=0;item.lastError=null;delete item.serverData;delete item.serverUpdatedAt;delete item.serverMissing}
  else throw Error("اختر local أو server لحل التعارض.");if(!await persist())throw Error("تعذر حفظ قرار حل التعارض محليًا.");emit();if(choice==="local"&&online())await flush();return snapshot()
 }
 async function registerBackgroundSync(){try{if(!root.navigator||!root.navigator.serviceWorker)return false;const reg=await root.navigator.serviceWorker.ready;if(reg.sync&&reg.sync.register){await reg.sync.register("joker-offline-sync");return true}}catch(_){}return false}
 async function start(){await ready();if(started)return snapshot();started=true;const on=()=>flush().catch(()=>{}),vis=()=>{if(!root.document||root.document.visibilityState==="visible")flush().catch(()=>{})},msg=e=>{if(e.data&&e.data.type==="JOKER_OFFLINE_SYNC")flush().catch(()=>{})};if(root.addEventListener)root.addEventListener("online",on);if(root.document)root.document.addEventListener("visibilitychange",vis);if(root.navigator&&root.navigator.serviceWorker)root.navigator.serviceWorker.addEventListener("message",msg);registerBackgroundSync();flush().catch(()=>{});return snapshot()}
 function subscribe(fn){if(typeof fn!=="function")throw Error("Listener must be a function.");listeners.add(fn);return()=>listeners.delete(fn)}
 return Object.freeze({ready,start,enqueue,flush,remember,getRecord,snapshot,resolveConflict,subscribe,version:VERSION})
}
root.JokerOfflineSync=Object.freeze({create,version:VERSION});
})(globalThis);
