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
function save(){ /* Session results do not change canonical approvals. */ }
function line(t){log.prepend(el('p',new Date().toLocaleTimeString()+' · '+t));while(log.children.length>150)log.lastChild.remove()}
function status(x){return (accepted().some(a=>a.id===x.id)?'ناجحة':null)|| (results[x.id]?.commit===buildSha?results[x.id]?.status:null)||((x.a.id==='joker'&&x.i===0)?'جزئية':(x.a.id==='horus'&&x.i===7)?'متعطلة':'بانتظار حدث')}
function refresh(){const verified=accepted(),snapshot=window.JokerSensoryRuntime?.snapshot?.()||{verifiedCount:0,senseCount:250};count.dir='rtl';count.textContent='المثبتة: '+verified.length+' من '+all.length;progress.max=all.length;progress.value=verified.length;const total=document.getElementById('verifiedN'),planned=document.getElementById('plannedN');if(total)total.textContent=snapshot.verifiedCount;if(planned)planned.textContent=Math.max(0,snapshot.senseCount-snapshot.verifiedCount);for(const x of all){const n=document.getElementById('check-'+x.id);if(n){const proof=verified.find(a=>a.id===x.id),v=results[x.id]?.commit===buildSha?results[x.id]:null;n.textContent=proof?'مثبتة':status(x)==='ناجحة'?'نجاح فحص غير معتمد':status(x);const badge=n.closest('details')?.querySelector('.senseBadge');if(badge)badge.textContent=n.textContent;n.textContent=(proof?'مثبتة':status(x)==='ناجحة'?'نجاح فحص غير معتمد':status(x))+(proof?' — '+proof.evidence.source+' · '+proof.evidence.actual:(v?' — '+v.detail+' · '+v.at+' · '+v.commit.slice(0,7):' — لا يوجد دليل وظيفي محفوظ'));if(v)n.title=v.detail+' · '+v.at}}}
async function check(x){
const base={at:new Date().toISOString(),commit:commit()};let status='متعطلة',detail='لا يوجد موصل اختبار فعلي لهذه الوظيفة داخل التطبيق';
try{
if(x.a.id==='horus'&&x.i===7){const l=window.JokerTaskLedger;if(!l)throw Error('سجل المهام غير متاح');const rows=l.read();if(rows.length){status='جزئية';detail='السجل متاح؛ يلزم تنفيذ مهمة حقيقية ومراجعة دورة حالتها'}else{status='جزئية';detail='السجل متاح بلا مهام فعلية على هذا الجهاز'}}
else if(x.a.id==='joker'&&x.s.name==='الذاكرة'){const proof=await window.JokerSensoryRuntime?.runCheck?.('joker','الذاكرة');if(proof?.candidate&&proof.reason==='independent_evidence_review_required'){status='جزئية';detail='نجح فحص حفظ واسترجاع الذاكرة؛ الدليل مرشح ويحتاج مراجعة مستقلة قبل الاعتماد'}else if(!proof?.passed)throw Error('فشل اختبار حفظ واسترجاع ذاكرة جوكر');else{status='ناجحة';detail='نجح فحص التخزين والاسترجاع الوظيفي؛ تم حفظ الدليل في محرك الحواس'}}
else if(x.a.id==='horus'&&x.s.name==='الواجهة'){const proof=await window.JokerSensoryRuntime?.runCheck?.('horus','الواجهة');if(proof?.candidate&&proof.reason==='independent_evidence_review_required'){status='جزئية';detail='نجح فحص لوحة حورس الفعلية؛ الدليل مرشح ويحتاج مراجعة مستقلة قبل الاعتماد'}else if(!proof?.passed)throw Error('فشل فحص واجهة عين حورس الفعلية');else{status='ناجحة';detail='نجح فحص لوحة حورس الفعلية؛ تم حفظ الدليل في محرك الحواس'}}
else if(x.a.id==='joker'&&x.i===0){status='جزئية';detail='يلزم وصف صورة معلومة ومقارنة عناصرها المرئية؛ لا يوجد إثبات بصري معتمد'}
else if(x.a.id==='joker'&&x.i===1){status='جزئية';detail='يلزم إذن الميكروفون ونطق جملة ومقارنة النص؛ لا يوجد إثبات صوتي معتمد'}
else if(x.a.id==='joker'&&x.i===7){status='جزئية';detail='يلزم طلب لغوي حقيقي ومراجعة مطابقة الرد للمطلوب'}
}catch(e){status='متعطلة';detail=String(e.message||e)}
results[x.id]={...base,status,detail};save();line(x.a.name+' / '+x.s.name+' : '+status+' — '+detail+' · '+base.commit.slice(0,7));refresh();
}
async function run(items){if(!await buildReady){line('موقوف: لم يتم التحقق من Preview للفرع المطلوب');return;}if(running)return;running=true;stop=false;log.parentElement.open=true;progress.max=all.length;progress.value=accepted().length;for(const x of items){if(stop)break;await check(x);await new Promise(r=>setTimeout(r,30))}running=false;line(stop?'توقف الفحص':'انتهى الفحص')}
document.getElementById('runAllSenses').onclick=()=>run(all);document.getElementById('stopSenses').onclick=()=>{stop=true};
for(const a of scopedAgents){const section=el('section','');section.className='panel';section.append(el('h3',a.name));for(const x of all.filter(z=>z.a.id===a.id)){const d=el('details',''),s=el('summary',x.s.name);const badge=el('span','');badge.className='senseBadge';s.append(badge);d.append(s);for(const [label,v] of [['تحس',x.s.what],['المصدر',x.s.source],['تعمل',x.s.action],['الإثبات',x.s.proofTest]])d.append(el('p',label+': '+v));const state=el('p','');state.id='check-'+x.id;const b=el('button','اختبر');b.onclick=()=>run([x]);d.append(state,b);section.append(d)}host.append(section)}refresh();
buildReady.then(refresh);
});
})();