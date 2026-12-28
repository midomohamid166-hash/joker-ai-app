// Concept previews use the server-side Runway bridge, never web image search.
(function(){
"use strict";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function request(body){
 const auth=await window.JokerSupabase?.execute("getAuthContext");
 if(!auth)throw Error("سجل الدخول إلى جوكر أولاً.");
 const r=await fetch("/api/runway",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,auth})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||!d.ok)throw Error(d.error||"تعذر الاتصال بمولد الصور.");
 return d;
}
function mount(row,brief){
 const area=document.createElement("div"),btn=document.createElement("button"),status=document.createElement("p");
 btn.type="button";btn.textContent="توليد تصور بصري عبر Runway";
 status.setAttribute("role","status");area.append(btn,status);row.append(area);
 btn.onclick=async()=>{
  btn.disabled=true;
  try{
   const health=await fetch("/api/runway",{cache:"no-store"}).then(r=>r.json());
   if(!health.configured)throw Error("مفتاح Runway غير متصل على السيرفر.");
   status.textContent="المفتاح موجود؛ لم يتم التحقق من الرصيد.";
   if(!window.confirm("التوليد قد يستهلك رصيد Runway. هل توافق على توليد صورة واحدة؟"))return;
   const prompt=("Create a polished realistic UI design concept for this app or game. Show the agreed interface, no stock photos. "+brief).slice(0,1000);
   const task=await request({action:"image",prompt,ratio:"1024:1024"});
   status.textContent="جارٍ توليد التصور...";
   for(let i=0;i<120;i++){
    await delay(5000);const d=await request({action:"status",taskId:task.taskId});
    if(d.status==="FAILED"||d.status==="CANCELED")throw Error("فشل التوليد لدى Runway.");
    if(d.status==="SUCCEEDED"&&d.output?.length){
     const img=document.createElement("img");img.src=d.output[0];img.alt="تصور مولّد بواسطة Runway";img.style.cssText="display:block;max-width:100%;max-height:480px;object-fit:contain;border-radius:12px";
     area.append(img);status.textContent="تم توليد التصور. احفظ الصورة قبل انتهاء صلاحية الرابط.";return;
    }
   }
   throw Error("انتهت مهلة الانتظار؛ لم نعد إرسال طلب التوليد.");
  }catch(e){status.textContent=e.message||"تعذر التوليد.";}
  finally{btn.disabled=false;}
 };
}
window.JokerConceptPreview={mount};
})();
