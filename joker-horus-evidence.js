/* Horus: local task monitor and honest test controls. */
(function(){'use strict';
const $=id=>document.getElementById(id);
document.addEventListener('DOMContentLoaded',()=>{
const ledger=window.JokerTaskLedger, host=$('taskLedgerList');
function draw(){if(!host)return;host.replaceChildren();const rows=ledger?.read()||[];if(!rows.length){host.textContent='لا توجد مهام مسجلة على هذا الجهاز بعد.';return}for(const t of rows.slice().reverse()){const p=document.createElement('p');p.textContent=t.task+' · '+t.status+' · '+t.started+(t.ended?' · '+t.ended:'')+(t.detail?' · '+t.detail:'');host.append(p)}}
draw();ledger?.subscribe(draw);
const stamp=document.createElement('p');stamp.id='evidenceBuildStamp';stamp.textContent='بصمة النشر الحالي: جاري التحقق';const outHost=$('baselineReport');if(outHost)outHost.before(stamp);
fetch('/api/health',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!/^[a-f0-9]{7,40}$/i.test(d.commitSha||''))throw Error();stamp.textContent='بصمة النشر الحالي: '+d.commitSha+' — التقرير المرجعي أدناه تاريخي وليس إثباتًا لهذا النشر'}).catch(()=>{stamp.textContent='بصمة النشر الحالي: غير متحققة'});
const report=[
['القراءة','PASS','قراءة home.html وchat.html من نسخة الاختبار'],
['الإيد','PASS','ملء محرر المحادثة والتحقق من القيمة'],
['الرجل','PASS','فتح الرئيسية عبر التنقل'],
['الذاكرة','PASS','استرجاع localStorage بعد إعادة التحميل؛ ليس ذاكرة سحابية'],
['الأخطاء','PASS','اكتشاف أخطاء التطبيق؛ ليس إصلاحها'],
['التجربة','PASS','عرض الصفحة بأبعاد الهاتف والكمبيوتر'],
['العين','PARTIAL','لقطة ونص DOM؛ لا وصف دلالي للصورة'],
['الودن','PARTIAL','توفر API فقط؛ لم يُختبر ميكروفون حي'],
['الكلام','PARTIAL','توفر API فقط؛ لم يُسمع الصوت فعليًا'],
['المراقبة','BLOCKED','دليل تاريخي للنسخة المرجعية fa0ad122: لم يوجد سجل مهام حي في النسخة المختبرة؛ ليس حكمًا على النشر الحالي ولا يُحتسب نجاحًا']
];
const out=$('baselineReport');if(out){for(const [name,status,evidence] of report){const p=document.createElement('p');p.textContent=name+' · '+status+' · '+evidence;out.append(p)}}
});
})();