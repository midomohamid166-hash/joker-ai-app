// Approved numbered knowledge index. Registration alone is never approval.
(function(root){
  "use strict";
  const APPROVED_RANGE = Object.freeze([1,165]);
  function isPresentId(id){
    const value=Number(id);
    return Number.isInteger(value)&&value>=APPROVED_RANGE[0]&&value<=APPROVED_RANGE[1];
  }
  function entries(books){
    const byId=new Map((books||[]).filter(book=>book&&book.approved===true&&isPresentId(book.id)).map(book=>[Number(book.id),book]));
    return Array.from({length:210},(_,i)=>{
      const id=i+1,book=byId.get(id)||null,registered=!!book,blocked=id>165;
      return {id,title:book?.title||null,path:book?.path||null,summaryPath:book?.summaryPath||null,
        approval:registered?"approved":blocked?"unapproved":"not_approved_or_missing",
        status:registered?"approved":blocked?"unapproved":"not_approved_or_missing",
        note:registered?"كتاب معتمد صراحةً ومتاح للفهرسة؛ يجب التحقق من الملف قبل الاستشهاد."
          :blocked?"غير معتمد وموقوف؛ لا تُرسل بياناته أو محتواه إلى Joker."
          :"لا يوجد اعتماد صريح لهذا الرقم؛ الرفض هو الوضع الافتراضي."};
    });
  }
  root.JokerKnowledgeIndex=Object.freeze({entries,isPresentId});
  if(typeof module!=="undefined"&&module.exports) module.exports=root.JokerKnowledgeIndex;
})(globalThis);
