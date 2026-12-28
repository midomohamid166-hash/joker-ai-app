"use strict";
const router=require("../lib/joker-agent-router.js");
const learning=require("../joker-learning.js");
const retrieval=require("../lib/joker-book-retrieval.js");
const MEDIA_TOOLS=new Set(["image","video"]);
const SAMPLE={
 understanding:"افهم الطلب",
 memory:"استرجع الذاكرة",
 planning:"اعمل خطة تنفيذ",
 program:"ابني تطبيق",
 game:"صمم لعبة مراحل",
 image:"صمم صورة جديدة",
 video:"اعمل فيديو قصير",
 research:"ابحث عن مصادر",
 security:"اختبر أمان المشروع",
 quality:"اختبر الأداء والسرعة",
 store:"طور المتجر والسلة",
 knowledge:"راجع الكتب والمراجع"
};
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({ok:false,error:"Method not allowed"});}
 const manager={id:"joker-manager",name:"Joker المدير",routeReady:router.route("اشرح لي الفكرة").id==="joker-manager",knowledgeReady:true,mode:"manager",status:"ready",note:"المدير الرئيسي يستقبل الطلبات العامة ويراجع التوجيه؛ لا يعني ذلك تشغيل وكيل فرعي بالتوازي."};
 const agents=[manager,...Object.values(router.AGENTS).map(agent=>{
  const routeReady=typeof router.route==="function"&&router.route(SAMPLE[agent.id]||agent.name).id===agent.id;
  const knowledgeReady=agent.id!=="knowledge"||typeof retrieval.retrieveForAgent==="function";
  const mode=MEDIA_TOOLS.has(agent.id)?"routing_only_tool_not_connected":(agent.id==="knowledge"?"verified_file_retrieval":"single_agent_routing");
  return {id:agent.id,name:agent.name,routeReady,knowledgeReady,mode,status:!routeReady?"unavailable":!knowledgeReady?"partial":MEDIA_TOOLS.has(agent.id)?"routing_only_tool_not_connected":"ready",
   note:MEDIA_TOOLS.has(agent.id)?"التوجيه متاح؛ أداة إنشاء الوسائط الخارجية غير مثبتة في مسار التنفيذ الحالي.":agent.id==="knowledge"?"بحث ملفات الكتب متاح؛ كل اقتباس يتطلب فتح الملف الأصلي.":"التوجيه إلى هذا الدور متاح؛ التنفيذ يعتمد على مزود النموذج والخدمة المرتبطة بالمهمة."};
 })];
 const ready=agents.filter(a=>a.status==="ready").length;
 const partial=agents.filter(a=>a.status==="partial"||a.status==="routing_only_tool_not_connected").length;
 const unavailable=agents.filter(a=>a.status==="unavailable").length;
 const books=learning.books();
 return res.status(200).json({ok:true,checkedAt:new Date().toISOString(),mode:"availability_not_live_activity",
  summary:{total:agents.length,ready,partial,unavailable,registeredBooks:books.filter(b=>retrieval.PRESENT(Number(b.id))).length,excludedBookIds:[166,167,168,169,170,171,172,173]},
  activityNote:"لا يوجد سجل مهام دائم في هذا الإصدار؛ الحالة هنا تقيس جاهزية التوجيه والوحدات، ولا تدّعي أن الوكيل ينفذ مهمة الآن.",
  agents});
};
