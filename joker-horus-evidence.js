/* Horus: local task monitor and honest test controls. */
(function(){'use strict';
const $=id=>document.getElementById(id);
document.addEventListener('DOMContentLoaded',()=>{
const ledger=window.JokerTaskLedger, host=$('taskLedgerList');
const liveList=$('sensoryAgentLiveList'),liveAgents=$('sensoryAgentsLive'),liveSenses=$('sensorySensesLive'),liveEvents=$('sensoryEventsLive');
function renderLiveAgentBoard(){
 const data=window.JokerSensoryRegistry?.getData?.();if(!data||!liveList)return;
 const agents=Array.isArray(data.agents)?data.agents:[];
 liveList.replaceChildren();
 for(const agent of agents){
  const card=document.createElement('a');card.className='agent';card.href='?agent='+encodeURIComponent(agent.id);
  card.dataset.agentId=agent.id;card.dataset.agentName=agent.name;
  const name=document.createElement('strong');name.textContent=agent.name;
  const count=document.createElement('small');count.textContent=agent.senses.length+' حواس';
  card.append(name,count);liveList.append(card);
 }
 if(liveAgents)liveAgents.textContent=String(agents.length);
 if(liveSenses)liveSenses.textContent=String(agents.reduce((n,a)=>n+(a.senses?.length||0),0));
 if(liveEvents)liveEvents.textContent=String(window.JokerSensoryRuntime?.snapshot?.().events||0);
}
renderLiveAgentBoard();
window.JokerSensoryRuntime?.subscribe?.(renderLiveAgentBoard);

try {
 window.JokerSensoryRuntime?.registerCheck?.("horus","الواجهة",()=>{
  const panel=$('sensoryLivePanel'),agents=$('sensoryAgentsLive')?.textContent?.trim(),senses=$('sensorySensesLive')?.textContent?.trim();
  const rows=document.querySelectorAll('#sensoryAgentLiveList .agent').length;
  const visible=!!panel&&!!panel.getClientRects().length&&rows===25&&agents==="25"&&senses==="250";
  const actual=visible?"25 agents / 250 senses / visible dashboard":"dashboard incomplete";
  return {passed:visible,source:"horus.dashboard.rendered-live-board",expected:"25 agents / 250 senses / visible dashboard",actual,details:"actual rendered Horus page DOM"};
 });
} catch (_) {}
function draw(){if(!host)return;host.replaceChildren();const rows=ledger?.read()||[];if(!rows.length){host.textContent='لا توجد مهام مسجلة على هذا الجهاز بعد.';return}for(const t of rows.slice().reverse()){const p=document.createElement('p');p.textContent=t.task+' · '+t.status+' · '+t.started+(t.ended?' · '+t.ended:'')+(t.detail?' · '+t.detail:'');host.append(p)}}
draw();ledger?.subscribe(draw);
const stamp=document.createElement('p');stamp.id='evidenceBuildStamp';stamp.textContent='بصمة النشر الحالي: جاري التحقق';const outHost=$('baselineReport');if(outHost)outHost.before(stamp);
fetch('/api/health',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!/^[a-f0-9]{7,40}$/i.test(d.commitSha||''))throw Error();stamp.textContent='بصمة النشر الحالي: '+d.commitSha+' — التقرير المرجعي أدناه تاريخي وليس إثباتًا لهذا النشر'}).catch(()=>{stamp.textContent='بصمة النشر الحالي: غير متحققة'});
const live=document.createElement('section');live.id='ownedTouchEvidence';live.setAttribute('aria-label','دليل اللمس حسب المالك');
const panel=document.getElementById('sensoryLivePanel');if(panel)panel.append(live);
function drawTouch(){
 const events=window.JokerSensoryRuntime?.recent?.()||[];
 const rows=events.filter(e=>(e.meta?.source==='mimo.visibility.toggle'&&e.meta?.agentId==='mimo'&&e.meta?.sense==='اللمس')||(e.meta?.source==='joker.chat.composer'&&e.meta?.agentId==='joker'&&e.meta?.sense==='اللمس والتفاعل'));
 live.replaceChildren();
 const title=document.createElement('h4');title.textContent='دليل التفاعل حسب المالك — غير معتمد';live.append(title);
 if(!rows.length){const p=document.createElement('p');p.textContent='أرسل رسالة أو بدّل ظهور ميمو في المحادثة ثم ارجع هنا.';live.append(p);return;}
 for(const e of rows.slice(-10).reverse()){const p=document.createElement('p'),m=e.meta;p.textContent=(m.agentId==='joker'?'joker:2':'mimo:3')+' · '+new Date(e.at).toLocaleString()+' · '+m.element+' · '+m.event+' · المتوقع: '+m.expected+' · الفعلي: '+m.actual+' · '+m.status+' · SHA: '+m.code;live.append(p);}
}
drawTouch();window.JokerSensoryRuntime?.subscribe?.(drawTouch);
const routeHost=document.createElement('section');routeHost.setAttribute('aria-label','دليل مكان جوكر');if(panel)panel.append(routeHost);
function drawRoute(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='المكان'&&e.meta?.source==='chat.route');
 routeHost.replaceChildren();
 const h=document.createElement('h4');h.textContent='مكان جوكر — غير معتمد';routeHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='افتح المحادثة أولًا ثم ارجع إلى حورس.';routeHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p'),m=e.meta;p.textContent='joker:3 · '+new Date(e.at).toLocaleString()+' · '+m.route+' · المتوقع: '+m.expected+' · الفعلي: '+m.actual+' · '+m.status;routeHost.append(p);}
}
drawRoute();window.JokerSensoryRuntime?.subscribe?.(drawRoute);
const timingHost=document.createElement('section');timingHost.setAttribute('aria-label','توقيت رد جوكر');if(panel)panel.append(timingHost);
function drawTiming(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الوقت والإيقاع'&&e.meta?.source==='joker.reply.duration');
 timingHost.replaceChildren();const h=document.createElement('h4');h.textContent='توقيت رد جوكر — غير معتمد';timingHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='أرسل رسالة لجوكر وانتظر الرد ثم ارجع إلى حورس.';timingHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p'),m=e.meta;p.textContent='joker:8 · '+new Date(e.at).toLocaleString()+' · '+m.durationMs+' ms · '+m.status;timingHost.append(p);}
}
drawTiming();window.JokerSensoryRuntime?.subscribe?.(drawTiming);
const imageHost=document.createElement('section');imageHost.setAttribute('aria-label','تجهيز صورة جوكر');if(panel)panel.append(imageHost);
function drawImageEvidence(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='العين'&&e.meta?.source==='joker.image.prepared');
 imageHost.replaceChildren();const h=document.createElement('h4');h.textContent='عين جوكر: تجهيز الصورة فقط — غير معتمد';imageHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='أرفق صورة في المحادثة ثم ارجع إلى حورس.';imageHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p'),m=e.meta;p.textContent='joker:0 · '+new Date(e.at).toLocaleString()+' · '+m.actual+' · '+m.status+' · لا يثبت وصف محتوى الصورة';imageHost.append(p);}
}
drawImageEvidence();window.JokerSensoryRuntime?.subscribe?.(drawImageEvidence);
const audioHost=document.createElement('section');audioHost.setAttribute('aria-label','إملاء جوكر');if(panel)panel.append(audioHost);
function drawAudioEvidence(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الودن'&&e.meta?.source==='joker.speech.recognition');
 audioHost.replaceChildren();const h=document.createElement('h4');h.textContent='ودن جوكر: الإملاء الصوتي — غير معتمد';audioHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='استخدم ميكروفون المحادثة بإذن ثم ارجع إلى حورس.';audioHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p'),m=e.meta;p.textContent='joker:1 · '+new Date(e.at).toLocaleString()+' · '+m.actual+' · '+m.status+' · دون حفظ النص';audioHost.append(p);}
}
drawAudioEvidence();window.JokerSensoryRuntime?.subscribe?.(drawAudioEvidence);
const motionHost=document.createElement('section');if(panel)panel.append(motionHost);
function drawMotionEvidence(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الحركة'&&e.meta?.source==='joker.composer.pointer.travel');
 motionHost.replaceChildren();const h=document.createElement('h4');h.textContent='حركة جوكر: سحب المؤشر داخل المحرر — غير معتمد';motionHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='اسحب المؤشر داخل محرر المحادثة ثم ارجع إلى حورس.';motionHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p');p.textContent='joker:4 · '+new Date(e.at).toLocaleString()+' · '+e.meta.actual+' · '+e.meta.status;motionHost.append(p);}
}
drawMotionEvidence();window.JokerSensoryRuntime?.subscribe?.(drawMotionEvidence);
const languageHost=document.createElement('section');if(panel)panel.append(languageHost);
function drawLanguage(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الكلام واللغة'&&e.meta?.source==='joker.reply.received');
 languageHost.replaceChildren();const h=document.createElement('h4');h.textContent='لغة جوكر: وصول الرد — غير معتمد';languageHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='أرسل طلبًا لجوكر وافحص الرد.';languageHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p');p.textContent='joker:7 · '+new Date(e.at).toLocaleString()+' · '+e.meta.status+' · وصول الرد لا يثبت فهمه';languageHost.append(p);}
}
drawLanguage();window.JokerSensoryRuntime?.subscribe?.(drawLanguage);
const qualityHost=document.createElement('section');if(panel)panel.append(qualityHost);
function drawQuality(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الجودة'&&e.meta?.source==='joker.reply.validation');
 qualityHost.replaceChildren();const h=document.createElement('h4');h.textContent='جودة جوكر: صلاحية نص الرد فقط — غير معتمد';qualityHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='انتظر ردًا فعليًا من جوكر.';qualityHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p');p.textContent='joker:9 · '+new Date(e.at).toLocaleString()+' · '+e.meta.actual;qualityHost.append(p);}
}
drawQuality();window.JokerSensoryRuntime?.subscribe?.(drawQuality);
const memoryHost=document.createElement('section');if(panel)panel.append(memoryHost);
function drawMemory(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense==='الذاكرة'&&['joker.memory.save','joker.memory.search'].includes(e.meta?.source));
 memoryHost.replaceChildren();const h=document.createElement('h4');h.textContent='ذاكرة جوكر المحلية — غير معتمد';memoryHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='احفظ معلومة وابحث عنها في المحادثة.';memoryHost.append(p);return;}
 for(const e of rows.slice(-5).reverse()){const p=document.createElement('p');p.textContent='joker:6 · '+new Date(e.at).toLocaleString()+' · '+e.meta.source+' · '+e.meta.actual;memoryHost.append(p);}
}
drawMemory();window.JokerSensoryRuntime?.subscribe?.(drawMemory);
const geometryHost=document.createElement('section');if(panel)panel.append(geometryHost);
function drawGeometry(){
 const rows=(window.JokerSensoryRuntime?.recent?.()||[]).filter(e=>e.meta?.agentId==='joker'&&['joker.composer.drag','joker.composer.viewport'].includes(e.meta?.source));
 geometryHost.replaceChildren();const h=document.createElement('h4');h.textContent='حركة وحدود محرر جوكر — غير معتمد';geometryHost.append(h);
 if(!rows.length){const p=document.createElement('p');p.textContent='افتح المحادثة وجرّب السحب داخل المحرر.';geometryHost.append(p);return;}
 for(const e of rows.slice(-8).reverse()){const p=document.createElement('p');p.textContent=e.meta.sense+' · '+new Date(e.at).toLocaleString()+' · '+e.meta.actual+' · '+e.meta.status;geometryHost.append(p);}
}
drawGeometry();window.JokerSensoryRuntime?.subscribe?.(drawGeometry);
// Joker-only evidence inventory. Observations are not user approvals.
const jokerInventory=document.createElement('section');jokerInventory.id='jokerSenseInventory';if(panel)panel.prepend(jokerInventory);
const jokerSources=[
 ['العين',['joker.image.prepared'],'أرفق صورة في المحادثة وراجع الوصف مقابل الصورة.','تجهيز الصورة لا يثبت فهم محتواها'],
 ['الودن',['joker.speech.recognition'],'اضغط الميكروفون وانطق جملة وقارن النص.','إملاء المتصفح يحتاج إذنًا وتجربة صوتية'],
 ['اللمس والتفاعل',['joker.chat.composer'],'أرسل رسالة من المحرر وراجع ظهورها.','رصد إضافة الرسالة فقط'],
 ['المكان',['chat.route'],'افتح المحادثة وراجع مسارها في حورس.','وجود المحرر في المسار'],
 ['الحركة',['joker.composer.pointer.travel','joker.composer.drag'],'اسحب داخل محرر المحادثة ثم راجع القياس.','مسافة حركة المؤشر فقط'],
 ['التوازن والفيزياء',['joker.composer.viewport'],'غيّر اتجاه الشاشة وراجع حدود المحرر.','حدود العرض ليست اختبار فيزياء كاملًا'],
 ['الذاكرة',['joker.memory.save','joker.memory.search'],'احفظ معلومة ثم ابحث عنها بعد إعادة التحميل.','ذاكرة محلية؛ قارن النتيجة بالمعلومة'],
 ['الكلام واللغة',['joker.reply.received'],'أرسل طلبًا محددًا وقارن الرد بالمطلوب.','وصول الرد لا يثبت فهمه'],
 ['الوقت والإيقاع',['joker.reply.duration'],'أرسل رسالة وراجع مدة الرد.','مدة الطلب بالمللي ثانية'],
 ['الجودة',['joker.reply.validation'],'راجع الرد مقابل الطلب ومعيار القبول.','فحص وجود نص فقط وليس جودة المعنى']
];
function drawJokerInventory(){
 const events=window.JokerSensoryRuntime?.recent?.()||[];
 jokerInventory.replaceChildren();const h=document.createElement('h3');h.textContent='حواس جوكر — أدلة الرصد غير معتمدة';jokerInventory.append(h);
 jokerSources.forEach(([name,sources,test,limit],i)=>{
  const rows=events.filter(e=>e.meta?.agentId==='joker'&&e.meta?.sense===name&&sources.includes(e.meta?.source));
  const row=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='joker:'+i+' · '+name+' · المالك: جوكر · '+(rows.length?'رصد جزئي':'بانتظار دليل')+' · غير معتمد';row.append(summary);
  const p=document.createElement('p');p.textContent='التجربة: '+test+' | حدود الدليل: '+limit;row.append(p);
  if(!rows.length){const empty=document.createElement('p');empty.textContent='لا يوجد رصد مطابق على هذا الجهاز.';row.append(empty);}
  for(const e of rows.slice(-5).reverse()){const d=document.createElement('p'),m=e.meta;d.textContent=new Date(e.at).toLocaleString()+' · '+m.source+' · '+(m.actual||'—')+' · '+m.status;row.append(d);}
  jokerInventory.append(row);
 });
}
drawJokerInventory();window.JokerSensoryRuntime?.subscribe?.(drawJokerInventory);
// Mimo's actual chat indicator and completed hold, not voice or animation proof.
const mimoInventory=document.createElement('section');mimoInventory.id='mimoSenseInventory';if(panel)panel.append(mimoInventory);
function drawMimoInventory(){
 const events=window.JokerSensoryRuntime?.recent?.()||[];
 mimoInventory.replaceChildren();const h=document.createElement('h3');h.textContent='حواس ميمو — رصد غير معتمد';mimoInventory.append(h);
 for(const [sense,source,experiment,limit] of [
  ['الحالة','mimo.chat.state.render','أرسل رسالة وافحص تغير مؤشر ميمو في المحادثة.','المؤشر النصي لا يثبت حركة الشخصية.'],
  ['التوقيت','mimo.chat.state.hold','انتظر انتهاء حالة الكلام أو الاعتذار ثم راجع المدة.','المدة تخص المؤشر وليست مدة صوت مسموع.']
 ]){
  const row=document.createElement('details'),title=document.createElement('summary');
  const matches=events.filter(e=>e.meta?.agentId==='mimo'&&e.meta?.sense===sense&&e.meta?.source===source);
  title.textContent='ميمو · '+sense+' · '+(matches.length?'رصد جزئي':'بانتظار دليل')+' · غير معتمد';row.append(title);
  const note=document.createElement('p');note.textContent=experiment+' '+limit;row.append(note);
  for(const e of matches.slice(-5).reverse()){const p=document.createElement('p');p.textContent=new Date(e.at).toLocaleString()+' · '+(e.meta.actual||'—')+' · '+e.meta.status;row.append(p);}
  mimoInventory.append(row);
 }
}
drawMimoInventory();window.JokerSensoryRuntime?.subscribe?.(drawMimoInventory);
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