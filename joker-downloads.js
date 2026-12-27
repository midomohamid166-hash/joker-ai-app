(function(global){
 "use strict";
 const KEY="joker.downloads.v1",MAX_ITEMS=30,MAX_DOWNLOAD_BYTES=100*1024*1024;
 let items=[];const activeDownloads=new Map();
 const byId=id=>document.getElementById(id);
 const safeName=value=>String(value||"joker-file").replace(/[\\\\/:*?"<>|\u0000-\u001f]/g,"_").trim().slice(0,120)||"joker-file";
 const bytes=value=>{const n=Number(value)||0;if(n<1024)return n+" B";if(n<1048576)return(n/1024).toFixed(1)+" KB";return(n/1048576).toFixed(1)+" MB";};
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(items.slice(0,MAX_ITEMS)));}catch(_){}}
 function render(){
  const box=byId("downloadItems"),count=byId("downloadCount");if(!box)return;
  if(count)count.textContent=String(items.length);
  box.replaceChildren();
  if(!items.length){const p=document.createElement("p");p.className="download-empty";p.textContent="التنزيلات التي تصدرها من استوديوهات Joker ستظهر هنا.";box.append(p);return;}
  items.forEach(item=>{const row=document.createElement("div");row.className="download-item";const name=document.createElement("strong");name.textContent=item.name;const size=document.createElement("small");size.textContent=bytes(item.size);const state=document.createElement("div");state.className="download-state";state.textContent=item.state;row.append(name,size,state);if(activeDownloads.has(item.name)){const progress=document.createElement("progress");progress.max=100;if(Number.isFinite(item.percent))progress.value=item.percent;progress.setAttribute("aria-label","تقدم تنزيل "+item.name);progress.style.cssText="grid-column:1/-1;width:100%;height:8px;accent-color:#53ddff";row.append(progress);}if(activeDownloads.has(item.name)){const stop=document.createElement("button");stop.type="button";stop.className="download-cancel";stop.textContent="إلغاء";stop.setAttribute("aria-label","إلغاء تنزيل "+item.name);stop.addEventListener("click",()=>cancel(item.name));row.append(stop);}box.append(row);});
 }
 function record(name,size,state){const filename=safeName(name),existing=items.find(x=>x.name===filename);if(existing){existing.size=Number(size)||existing.size||0;existing.state=String(state||"تم إرسال الملف إلى تنزيلات المتصفح");existing.percent=null;existing.at=Date.now();}else items.unshift({name:filename,size:Number(size)||0,state:String(state||"تم إرسال الملف إلى تنزيلات المتصفح"),at:Date.now()});items=items.slice(0,MAX_ITEMS);persist();render();}
 function trigger(blob,name){
  if(!(blob instanceof Blob))throw new TypeError("ملف التنزيل غير صالح");
  if(blob.size>MAX_DOWNLOAD_BYTES)throw new Error("حجم الملف أكبر من الحد الآمن للتنزيل (100 MB).");
  const filename=safeName(name),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=filename;a.rel="noopener";a.style.display="none";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  record(filename,blob.size,"تم إرسال الملف إلى تنزيلات المتصفح · راجع إشعار التنزيلات على هاتفك");
  return {started:true,name:filename,size:blob.size};
 }
 async function downloadBlob(blob,name){return trigger(blob,name);}
 async function downloadUrl(url,name){
  const parsed=new URL(String(url),location.href),filename=safeName(name||parsed.pathname.split("/").pop()||"joker-download");
  if(!/^https?:$/.test(parsed.protocol)||parsed.origin!==location.origin)throw new Error("مركز التنزيلات يقبل روابط Joker من نفس النطاق فقط؛ استخدم تنزيل المتصفح للرابط الخارجي.");
  if(activeDownloads.has(filename))throw new Error("يوجد تنزيل نشط بالفعل بهذا الاسم.");
  const controller=new AbortController();activeDownloads.set(filename,controller);recordProgress(filename,"جارٍ بدء التنزيل");
  let reader=null;
  try{
   const response=await fetch(parsed.href,{credentials:"same-origin",cache:"no-store",signal:controller.signal});
   if(!response.ok)throw new Error("فشل تنزيل الملف: HTTP "+response.status);
   const total=Number(response.headers.get("content-length"))||0;
   if(total>MAX_DOWNLOAD_BYTES)throw new Error("حجم الملف يتجاوز الحد الآمن (100 MB).");
   let blob;
   if(response.body&&response.body.getReader){
    reader=response.body.getReader();const chunks=[];let received=0;
    for(;;){
     const part=await reader.read();if(part.done)break;
     received+=part.value.byteLength;
     if(received>MAX_DOWNLOAD_BYTES){await reader.cancel();throw new Error("تم إيقاف التنزيل لتجاوز حد 100 MB.");}
     chunks.push(part.value);updateProgress(filename,total?Math.min(99,Math.round(received/total*100)):null,received);
    }
    blob=new Blob(chunks,{type:response.headers.get("content-type")||"application/octet-stream"});
   }else{
    blob=await response.blob();
    if(blob.size>MAX_DOWNLOAD_BYTES)throw new Error("حجم الملف يتجاوز الحد الآمن (100 MB).");
   }
   return trigger(blob,filename);
  }catch(error){
   recordProgress(filename,error&&error.name==="AbortError"?"تم إلغاء التنزيل":("فشل التنزيل · "+String(error.message||error).slice(0,120)));
   throw error;
  }finally{activeDownloads.delete(filename);render();}
 }
 function cancel(name){
  const filename=safeName(name),controller=activeDownloads.get(filename);
  if(!controller)return false;controller.abort();return true;
 }
 function updateProgress(name,percent,received){
  const label=percent===null?"جارٍ التنزيل · "+bytes(received):"جارٍ التنزيل · "+percent+"%";
  recordProgress(name,label,percent,received);
 }
 function recordProgress(name,state,percent=null,received=0){
  const filename=safeName(name),existing=items.find(x=>x.name===filename);
  if(existing){existing.state=state;existing.percent=percent;existing.size=received||existing.size;persist();render();}
  else{items.unshift({name:filename,size:received,state,percent,at:Date.now()});items=items.slice(0,MAX_ITEMS);persist();render();}
 }
 function init(){
  try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))items=saved.filter(x=>x&&typeof x.name==="string"&&typeof x.state==="string").slice(0,MAX_ITEMS).map(x=>x.state.startsWith("جارٍ")?{...x,state:"انقطع التنزيل السابق · أعد المحاولة",percent:null}:x);}catch(_){}
  render();
  const open=byId("openDownloads"),close=byId("closeDownloads"),panel=byId("downloadPanel");
  open?.addEventListener("click",()=>{panel.hidden=!panel.hidden;});
  close?.addEventListener("click",()=>{panel.hidden=true;});
  window.addEventListener("message",event=>{
   if(event.origin!==location.origin||!event.data||event.data.type!=="joker-download-request")return;
   const blob=event.data.blob,name=event.data.filename;
   if(!(blob instanceof Blob))return;
   trigger(blob,name);
  });
 }
 global.JokerDownloads={downloadBlob,downloadUrl,cancel,record};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})(window);
