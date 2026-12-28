// Numbered knowledge index. Registration is not proof of successful retrieval.
(function(root){
  "use strict";
  const PRESENT_RANGES = Object.freeze([[1,165],[174,210]]);
  function isPresentId(id){
    return PRESENT_RANGES.some(([first,last])=>id>=first&&id<=last);
  }
  function entries(books){
    const byId=new Map((books||[]).map(b=>[Number(b.id),b]));
    return Array.from({length:210},(_,i)=>{
      const id=i+1, book=isPresentId(id)?byId.get(id):null;
      const registered=!!book;
      return {
        id,
        title:book?.title||null,
        path:book?.path||null,
        summaryPath:book?.summaryPath||null,
        approval:registered?"registered_unverified":isPresentId(id)?"catalog_entry_missing":"not_present",
        status:registered?"registered_unverified":isPresentId(id)?"registered_content_unverified":"not_registered",
        note:registered
          ?"وجود بيانات الفهرس لا يثبت وجود النص؛ يجب فتح الملف والتحقق من الفقرات قبل الاستشهاد."
          :isPresentId(id)
            ?"رقم ضمن النطاق المعتمد لكن سجل الكتاب غير متاح في الفهرس الحالي؛ لا تستخدمه كمصدر."
            :"هذا الرقم غير موجود ضمن مجموعة الكتب الحالية؛ لا تنشئ له عنوانًا أو مصدرًا."
      };
    });
  }
  root.JokerKnowledgeIndex=Object.freeze({entries,isPresentId});
  if(typeof module!=="undefined"&&module.exports) module.exports=root.JokerKnowledgeIndex;
})(globalThis);
