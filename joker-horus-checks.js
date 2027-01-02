/* Local, non-billable Horus checks. Unavailable integrations never pass. */
(function(){'use strict';
document.addEventListener('DOMContentLoaded',()=>{
const data=window.JokerSensoryRegistry?.getData(),host=document.getElementById('senseTests');if(!data||!host)return;
const key='joker.horus.checks.v1';
const scopedAgents=data.agents.filter(a=>['joker','mimo','horus'].includes(a.id));
let results={},stop=false,running=false;
// Canonical accepted evidence is versioned in the repository; session probes are not approvals.
const accepted=()=>scopedAgents.flatMap(a=>{const row=window.JokerSensoryRuntime?.forAgent?.(a.id);return (row?.senses||[]).map((s,i)=>s.status==='verified'&&s.evidence?[{id:a.id+':'+i,evidence:s.evidence}]:[])});
let buildSha='غير معروف';
const commit=()=>buildSha;
const warning=document.getElementById('horusWarning');
const runButton=document.getElementById('runAllSenses');
if(warning)warning.textContent='جاري التحقق';
if(runButton)runButton.disabled=true;
const buildReady=(async()=>{let ready=false;try{
 const r=await fetch('/api/health',{cache:'no-store'});const d=await r.json();
 if(!r.ok||!d.ok||!/^[a-f0-9]{7,40}$/i.test(d.commitSha||'')||d.branch!=='feature/joker-full-upgrade'||d.deployment?.environment!=='preview')throw Error('بيانات نشر غير مطابقة');
 buildSha=d.commitSha;
 if(warning){warning.replaceChildren();warning.classList.remove('health-error');
 const summary=document.createElement('div');summary.textContent='preview · '+d.branch+' · Commit: '+buildSha.slice(0,7);warning.append(summary);
 const note=document.createElement('span');note.className='health-note';note.textContent='تم التحقق من بصمة Preview عبر API؛ آلية النشر التلقائي لم تُفحص';warning.append(note);}
 ready=true;
}catch(e){if(warning){warning.classList.add('health-error');warning.textContent='تعذر التحقق من بيانات النشر؛ الاختبارات مقفولة خارج Preview مطابق';}}
if(runButton)runButton.disabled=!ready;
return ready;
})();
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const log=document.getElementById('senseLog'),progress=document.getElementById('senseProgress'),count=document.getElementById('senseCount');
const all=scopedAgents.flatMap(a=>a.senses.map((s,i)=>({a,s,i,id:a.id+':'+i})));
const rt=window.JokerSensoryRuntime;
const stopButton=document.getElementById('stopSenses');
if(stopButton){stopButton.hidden=true;stopButton.disabled=true;}
const registerHorus=(sense,check)=>{try{rt?.registerCheck?.('horus',sense,check)}catch(_){}};
async function horusHealth(){
 const response=await fetch('/api/health',{cache:'no-store'});
 const data=await response.json();
 return {response,data};
}
registerHorus('الأخطاء',async()=>{
 const before=(rt?.recent?.()||[]).length,marker='horus-controlled-error-'+Date.now();
 let captured=false;
 const previous=window.onerror;
 window.onerror=(message,source,line,column,error)=>{if(String(message).includes(marker)){captured=true;return true;}if(typeof previous==='function')return previous(message,source,line,column,error);return false;};
 setTimeout(()=>{throw new Error(marker)},0);
 await new Promise(resolve=>setTimeout(resolve,100));
 window.onerror=previous;
 const passed=captured;
 const expected='runtime_error_captured';return {passed,source:'horus.window.error-observer',expected,actual:passed?expected:'no_error_event',details:'التقط مستمع نافذة التطبيق استثناءً غير معالجًا تم إطلاقه أثناء الفحص؛ لم يتم إثبات تجميع الحدث في لوحة telemetry'};
});
registerHorus('الشبكة والمزود',async()=>{
 const before=(rt?.recent?.()||[]).length,{response,data}=await horusHealth();
 const event=(rt?.recent?.()||[]).slice(before).find(e=>e.meta?.source==='fetch'&&e.meta?.route==='/api/health');
 const passed=response.status===200&&data.ok===true&&!!event;
 const expected='HTTP 200; telemetry=seen';const actual=passed?expected:'HTTP '+response.status+'; telemetry='+(event?'seen':'missing');
 return {passed,source:'horus.health.fetch-telemetry',expected,actual,details:'طلب health فعلي من الصفحة إلى api/health.js؛ provider='+(data.provider||'unknown')};
});
registerHorus('التوجيه',async()=>{
 const panel=document.getElementById('sensoryLivePanel'),path=location.pathname;
 const passed=path.endsWith('/horus-eye.html')&&!!panel;
 const actual=path.split('/').pop()+'; panel='+(panel?'mounted':'missing');
 const expected='horus-eye.html; panel=mounted';return {passed,source:'horus.route-and-panel',expected,actual:passed?expected:actual,details:'الصفحة الحالية ومسار لوحة حورس الفعليان'};
});
registerHorus('الخصوصية',async()=>{
 const visible=document.body.innerText;
 const incidents=localStorage.getItem('joker.horus.incidents.v1')||'';
 const telemetry=JSON.stringify(rt?.recent?.()||[]);
 const secrets=/(?:gsk_[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|service_role|Bearer\s+[A-Za-z0-9._~-]{16,})/i.test(visible+'\n'+incidents+'\n'+telemetry);
 const expected='no_secret_values_in_visible_dom_incident_storage_or_telemetry';return {passed:!secrets,source:'horus.privacy.dom-storage-telemetry',expected,actual:secrets?'secret_pattern_found':expected,details:'فحص DOM وسجل الحوادث وبيانات القياس المحلية بعد التنقيح؛ لا يدعي فحص الخادم أو قاعدة البيانات'};
});
registerHorus('المفاتيح',async()=>{
 const {response,data}=await horusHealth(),raw=JSON.stringify(data);
 const safe=!!data.keyCounts&&!!data.providers&&!/(?:gsk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|service_role)/i.test(raw);
 const actual='HTTP '+response.status+'; counts='+(data.keyCounts?.total?.configured??'missing')+'; secret_values='+(safe?'none':'present');
 const expected='HTTP 200; counts=available; secret_values=none';return {passed:response.ok&&safe,source:'horus.provider-key-counts',expected,actual:response.ok&&safe?expected:actual,details:'تُقرأ أعداد الإعداد فقط ولا تُقرأ قيم المفاتيح'};
});
registerHorus('الهوية',async()=>{
 const agent=data.agents.find(item=>item.id==='horus');
 const card=document.querySelector('#agentBoard a[href="?agent=horus"]');
 const name=card?.querySelector('strong')?.textContent?.trim()||'';
 const count=card?.querySelector('small')?.textContent?.trim()||'';
 const passed=!!agent&&name===agent.name&&count.includes(String(agent.senses.length)+' حواس');
 const expected='horus identity card matches registry name and 10 senses';
 const actual=passed?expected:('name='+name+'; count='+count);
 return {passed,source:'horus.rendered-agent-identity-card',expected,actual,details:'تحقق من بطاقة حورس المعروضة ومطابقة اسمها وعدد حواسها للسجل؛ لا يفحص حساب مستخدم أو جلسة Supabase'};
});
registerHorus('الموظفين',async()=>{
 const ledger=window.JokerTaskLedger;if(!ledger)return {passed:false,source:'horus.task-ledger',expected:'running -> completed',actual:'ledger_missing'};
 const id=ledger.start('horus-probe','اختبار دورة سجل مهمة محلية');ledger.finish(id,'completed','controlled local ledger probe');
 const row=ledger.read().find(item=>item.id===id);
 const passed=row?.status==='completed'&&!!row.started&&!!row.ended;
 const expected='running -> completed';return {passed,source:'horus.task-ledger.lifecycle',expected,actual:passed?expected:(row?.status||'missing'),details:'دورة سجل محلي حقيقية؛ لا تثبت وجود عشرة موظفين أو تشغيل وكلاء حيّين'};
});
registerHorus('النشر',async()=>{
 const {response,data}=await horusHealth();
 const passed=response.ok&&data.branch==='feature/joker-full-upgrade'&&data.deployment?.environment==='preview'&&/^[a-f0-9]{7,40}$/i.test(data.commitSha||'');
 const actual=(data.deployment?.environment||'unknown')+'; '+(data.branch||'unknown')+'; '+(data.commitSha||'no-sha');
 const expected='preview; feature/joker-full-upgrade; exact commit SHA';return {passed,source:'horus.preview-deployment-health',expected,actual:passed?expected:actual,details:'بصمة بيئة الاختبار من API الفعلي؛ لا يثبت آلية النشر التلقائي'};
});
registerHorus('الحماية',async()=>{
 const {response,data}=await horusHealth(),cache=response.headers.get('cache-control')||'';
 const raw=JSON.stringify(data),safe=!/(?:gsk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|service_role)/i.test(raw);
 const passed=response.status===200&&/no-store/i.test(cache)&&safe;
 const expected='HTTP 200; cache-control=no-store; no secret values';const actual='HTTP '+response.status+'; cache-control='+cache+'; secrets='+(safe?'none':'found');return {passed,source:'horus.health-response-protection',expected,actual:passed?expected:actual,details:'تحقق من منع تخزين استجابة health وعدم كشف قيم المفاتيح'};
});

function save(){ /* Session results do not change canonical approvals. */ }
function line(t){log.prepend(el('p',new Date().toLocaleTimeString()+' · '+t));while(log.children.length>150)log.lastChild.remove()}
function status(x){return (accepted().some(a=>a.id===x.id)?'ناجحة':null)|| (results[x.id]?.commit===buildSha?results[x.id]?.status:null)||((x.a.id==='joker'&&x.i===0)?'جزئية':(x.a.id==='horus'&&x.i===7)?'متعطلة':'بانتظار حدث')}
function refresh(){const verified=accepted(),snapshot=window.JokerSensoryRuntime?.snapshot?.()||{verifiedCount:0,senseCount:250};count.dir='rtl';count.textContent='المثبتة: '+verified.length+' من '+all.length;progress.max=all.length;progress.value=verified.length;const total=document.getElementById('verifiedN'),planned=document.getElementById('plannedN');if(total)total.textContent=snapshot.verifiedCount;if(planned)planned.textContent=Math.max(0,snapshot.senseCount-snapshot.verifiedCount);for(const x of all){const n=document.getElementById('check-'+x.id);if(n){const proof=verified.find(a=>a.id===x.id),v=results[x.id]?.commit===buildSha?results[x.id]:null;n.textContent=proof?'مثبتة':status(x)==='ناجحة'?'نجاح فحص غير معتمد':status(x);const badge=n.closest('details')?.querySelector('.senseBadge');if(badge)badge.textContent=n.textContent;n.textContent=(proof?'مثبتة':status(x)==='ناجحة'?'نجاح فحص غير معتمد':status(x))+(proof?' — '+proof.evidence.source+' · '+proof.evidence.actual:(v?' — '+v.detail+' · '+v.at+' · '+v.commit.slice(0,7):' — لا يوجد دليل وظيفي محفوظ'));if(v)n.title=v.detail+' · '+v.at}}}
async function check(x){
const base={at:new Date().toISOString(),commit:commit()};let status='متعطلة',detail='لا يوجد موصل اختبار فعلي لهذه الوظيفة داخل التطبيق';
try{
if(x.a.id==='horus'&&x.s.name==='الموظفين'){const proof=await window.JokerSensoryRuntime?.runCheck?.('horus','الموظفين');if(proof?.candidate){status='جزئية';detail=proof.details+'؛ مرشح لمراجعة مستقلة'}else throw Error('فشل فحص دورة سجل المهام')}
else if(x.a.id==='joker'&&x.s.name==='الذاكرة'){const proof=await window.JokerSensoryRuntime?.runCheck?.('joker','الذاكرة');if(proof?.candidate&&proof.reason==='independent_evidence_review_required'){status='جزئية';detail='نجح فحص حفظ واسترجاع الذاكرة؛ الدليل مرشح ويحتاج مراجعة مستقلة قبل الاعتماد'}else if(!proof?.passed)throw Error('فشل اختبار حفظ واسترجاع ذاكرة جوكر');else{status='ناجحة';detail='نجح فحص التخزين والاسترجاع الوظيفي؛ تم حفظ الدليل في محرك الحواس'}}
else if(x.a.id==='horus'&&x.s.name==='الواجهة'){const proof=await window.JokerSensoryRuntime?.runCheck?.('horus','الواجهة');if(proof?.candidate&&proof.reason==='independent_evidence_review_required'){status='جزئية';detail='نجح فحص لوحة حورس الفعلية؛ الدليل مرشح ويحتاج مراجعة مستقلة قبل الاعتماد'}else if(!proof?.passed)throw Error('فشل فحص واجهة عين حورس الفعلية');else{status='ناجحة';detail='نجح فحص لوحة حورس الفعلية؛ تم حفظ الدليل في محرك الحواس'}}
else if(x.a.id==='horus'&&x.s.name==='الهوية'){const proof=await window.JokerSensoryRuntime?.runCheck?.('horus','الهوية');if(proof?.candidate){status='جزئية';detail=(proof.details||proof.actual)+'؛ مرشح لمراجعة مستقلة'}else throw Error('فشل فحص بطاقة هوية حورس المعروضة')}
else if(x.a.id==='horus'&&x.s.name!=='الواجهة'&&x.s.name!=='الموظفين'){const proof=await window.JokerSensoryRuntime?.runCheck?.('horus',x.s.name);if(proof?.candidate){status='جزئية';detail=(proof.details||proof.actual)+'؛ مرشح لمراجعة مستقلة'}else throw Error('لم ينجح فحص '+x.s.name+': '+(proof?.reason||'unknown'))}
else if(x.a.id==='joker'&&x.i===0){status='جزئية';detail='يلزم وصف صورة معلومة ومقارنة عناصرها المرئية؛ لا يوجد إثبات بصري معتمد'}
else if(x.a.id==='joker'&&x.i===1){status='جزئية';detail='يلزم إذن الميكروفون ونطق جملة ومقارنة النص؛ لا يوجد إثبات صوتي معتمد'}
else if(x.a.id==='joker'&&x.i===7){status='جزئية';detail='يلزم طلب لغوي حقيقي ومراجعة مطابقة الرد للمطلوب'}
}catch(e){status='متعطلة';detail=String(e.message||e)}
results[x.id]={...base,status,detail};save();line(x.a.name+' / '+x.s.name+' : '+status+' — '+detail+' · '+base.commit.slice(0,7));refresh();
}
async function run(items){if(!await buildReady){line('موقوف: لم يتم التحقق من Preview للفرع المطلوب');return;}if(running)return;running=true;stop=false;if(stopButton){stopButton.hidden=false;stopButton.disabled=false;}log.parentElement.open=true;progress.max=all.length;progress.value=accepted().length;for(const x of items){if(stop)break;await check(x);await new Promise(r=>setTimeout(r,30))}running=false;if(stopButton){stopButton.hidden=true;stopButton.disabled=true;}line(stop?'توقف الفحص':'انتهى الفحص')}
document.getElementById('runAllSenses').onclick=()=>run(all);document.getElementById('runHorusSenses').onclick=()=>run(all.filter(x=>x.a.id==='horus'));if(stopButton)stopButton.onclick=()=>{stop=true};
for(const a of scopedAgents){const section=el('section','');section.className='panel';section.append(el('h3',a.name));for(const x of all.filter(z=>z.a.id===a.id)){const d=el('details',''),s=el('summary',x.s.name);const badge=el('span','');badge.className='senseBadge';s.append(badge);d.append(s);for(const [label,v] of [['تحس',x.s.what],['المصدر',x.s.source],['تعمل',x.s.action],['الإثبات',x.s.proofTest]])d.append(el('p',label+': '+v));const state=el('p','');state.id='check-'+x.id;const b=el('button','اختبر');b.onclick=()=>run([x]);d.append(state,b);section.append(d)}host.append(section)}refresh();
buildReady.then(refresh);
});
})();