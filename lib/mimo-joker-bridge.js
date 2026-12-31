"use strict";
const { verifyOwner } = require("./owner-auth.js");
const status = require("./api-handlers/status.js");
function buildJokerReply(report){
 const t=report.total;
 const lines=["ميمو سألت جوكر داخليًا عن حالة الخدمات. دي نتيجة الفحص الفعلية بتاريخ "+report.checkedAt+".",
 "إجمالي الخانات: "+t.slots+"؛ المسجل: "+t.configured+"؛ غير المسجل: "+t.missing+".",
 "من نقاط الفحص: مستجيب لواجهة المزود "+t.responsive+"؛ اعتماد باطل/ملغي "+t.invalid_or_revoked+"؛ حد مؤقت/حصة "+t.temporary_limit+"؛ أخطاء أخرى "+t.other_error+".",
 "تنبيه مهم: المستجيب هنا يعني أن واجهة بيانات المزود ردّت بنجاح فقط، وليس إثباتًا لنجاح التوليد أو توفر الرصيد. فحص Gemini metadata لا يثبت التوليد أو الرصيد."];
 for(const [name,p] of Object.entries(report.providers))lines.push(name+": مستجيب "+p.responsive+"، باطل/ملغي "+p.invalid_or_revoked+"، حد مؤقت "+p.temporary_limit+"، أخطاء أخرى "+p.other_error+"، غير مسجل "+p.missing+".");
 if(report.failedKeys.length)lines.push("أسماء متغيرات البيئة المتعثرة وأسبابها: "+report.failedKeys.map(x=>x.envName+" ("+x.category+" / "+x.reason+")").join("، "));
 else lines.push("لا توجد متغيرات مسجلة متعثرة في هذا الفحص.");
 return lines.join("\n");
}
async function mimoAskJokerForStatus(accessToken,deps={}){
 const verify=deps.verifyOwner||verifyOwner,scan=deps.scanOwnerStatus||status.scanOwnerStatus;
 const identity=await verify(accessToken);
 if(!identity.ok)return {ok:false,status:identity.status||403,code:identity.code||"OWNER_ONLY"};
 const report=await scan();
 if(!report||report.ok!==true||report.owner!==true)throw new Error("OWNER_STATUS_SCAN_FAILED");
 return {ok:true,source:"mimo_to_joker_internal",conversation:{from:"mimo",to:"joker",intent:"owner_service_status",authenticatedOwner:true},report,jokerReply:buildJokerReply(report)};
}
module.exports={mimoAskJokerForStatus,buildJokerReply};
