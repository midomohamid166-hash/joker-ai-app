// Numbered knowledge index. Registration is not proof of successful retrieval.
(function(root){
  "use strict";
  function entries(books){
    const byId=new Map((books||[]).map(b=>[Number(b.id),b]));
    return Array.from({length:180},(_,i)=>{
      const id=i+1, book=byId.get(id);
      const approved=id<=165||[166,174,175,176,177,178].includes(id);
      return {id,title:book?.title||(id===166?"Mimo Character Guide":null),path:book?.path||null,summaryPath:book?.summaryPath||null,
        approval:approved?"approved":"unconfirmed",
        status:book?"registered_unverified":approved?"approved_not_registered":"not_registered",
        note:book?"يلزم التحقق من المحتوى والملخص والاسترجاع واختبار السؤال":approved?"معتمد بالاسم؛ المسار والمحتوى غير متحققين":"لا يوجد تسجيل في الفهرس؛ لم يثبت الإرسال أو الرفض"};
    });
  }
  root.JokerKnowledgeIndex=Object.freeze({entries});
  if(typeof module!=="undefined"&&module.exports) module.exports=root.JokerKnowledgeIndex;
})(globalThis);
