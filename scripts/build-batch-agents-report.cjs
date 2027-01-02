"use strict";
const fs=require("node:fs"),tap=fs.readFileSync("test-results/sensory-batch/results.tap","utf8"),registryPath="joker-sensory-registry.js",source=fs.readFileSync(registryPath,"utf8");
const match=source.match(/const DATA=(\{[\s\S]*?\});/);if(!match)throw Error("Could not locate sensory DATA object");
const data=JSON.parse(match[1]),commitSha=process.env.GITHUB_SHA,timestamp=new Date().toISOString(),lines=tap.split(/\r?\n/);
if(!/^[a-f0-9]{40}$/i.test(commitSha||""))throw Error("Missing tested commit SHA");
const expected=[["joker",0,"العين"],["joker",1,"الودن"],["joker",2,"اللمس والتفاعل"],["joker",3,"المكان"],["joker",4,"الحركة"],["joker",5,"التوازن والفيزياء"],["joker",6,"الذاكرة"],["joker",7,"الكلام واللغة"],["joker",8,"الوقت والإيقاع"],["joker",9,"الجودة"],["mimo",0,"التعبير"],["mimo",1,"الصوت"],["mimo",2,"الثبات"],["mimo",3,"اللمس"],["mimo",4,"المشهد"],["mimo",5,"المكان"],["mimo",6,"الحالة"],["mimo",7,"الذاكرة"],["mimo",8,"التوقيت"],["mimo",9,"السلامة"],["horus",0,"الأخطاء"],["horus",1,"الشبكة والمزود"],["horus",2,"الهوية"],["horus",3,"التوجيه"],["horus",4,"الواجهة"],["horus",5,"الخصوصية"],["horus",6,"المفاتيح"]];
const functional=new Set(["joker:6","joker:7","mimo:0","mimo:6","mimo:7","mimo:8","mimo:9"]),simulated=new Set(["mimo:1"]);
const browserSet=new Set(Array.from({length:7},(_,index)=>"horus:"+index));
function result(name){const ok=lines.some(x=>x.startsWith("ok ")&&x.endsWith(" - "+name)),bad=lines.some(x=>x.startsWith("not ok ")&&x.endsWith(" - "+name));return bad?"failed":ok?"passed":"not_run";}
function browserResult(name){const full="Browser / "+name;const ok=lines.some(x=>x.startsWith("ok ")&&x.endsWith(" - "+full)),bad=lines.some(x=>x.startsWith("not ok ")&&x.endsWith(" - "+full));return bad?"failed":ok?"passed":"not_run";}
const records=expected.map(([agentId,index,name])=>{
 const senseId=agentId+":"+index,testName=(agentId==="horus"?"Horus":agentId==="mimo"?"Mimo":"Joker")+" / "+name,r=result(testName);
 const browserOutcome=browserSet.has(senseId)?browserResult(testName):"not_run";const outcome=browserSet.has(senseId)?browserOutcome:r;const classification=functional.has(senseId)?"behavioral_module_test":simulated.has(senseId)?"simulated_api_only":browserSet.has(senseId)&&browserOutcome==="passed"?"browser_integration_test":"static_or_missing_behavioral_proof";
 const sense=data.agents.find(x=>x.id===agentId)?.senses[index];if(!sense||sense.name!==name)throw Error("Registry mismatch "+senseId);
 let status="planned_not_tested";
 if((classification==="behavioral_module_test"||classification==="browser_integration_test")&&outcome==="passed")status="partial";
 else if(classification==="simulated_api_only"&&outcome==="passed")status="partial";
 else if(outcome==="failed")status="failed";
 sense.status=status;
 sense.evidence={ref:"evidence/batch-agents-report.json#"+senseId,commitSha,timestamp,testName,testOutcome:r,classification,approvalEligible:false,reason:classification==="behavioral_module_test"?"isolated module behavior passed; independent review and integration/device proof still required":classification==="browser_integration_test"?"real browser integration behavior passed; independent review and target-device evidence still required":classification==="simulated_api_only"?"speech API invocation was simulated; audible device output was not tested":"static checks or missing capability cannot establish functional sensory behavior"};
 return {senseId,agentId,senseName:name,status,commitSha,timestamp,testName,testOutcome:outcome,classification,evidenceRef:"evidence/batch-agents-report.json#"+senseId,approvalEligible:false};
});
const rechecks=[];
for(const [agentId,names,prefix] of [["software-engineering",["قراءة الكود","فهم البنية","تحليل المتطلبات","تتبع الاعتماديات","اكتشاف الأخطاء","تصميم الحلول","إدارة الملفات","مراجعة الكود","الذاكرة التقنية","جودة التنفيذ"],"Recheck software-engineering / "],["android-apps",["فهم الواجهة","اللمس","التنقل","توافق الأجهزة","دورة حياة التطبيق","التخزين","الشبكة","الأذونات","الأداء","اختبار التطبيق"],"Recheck android-apps / "]]) {
 const agent=data.agents.find(x=>x.id===agentId);
 names.forEach((name,index)=>{const testName=prefix+name,r=result(testName),sense=agent?.senses[index];if(!sense||sense.name!==name)throw Error("Recheck registry mismatch "+agentId+":"+index);
 sense.lastReverificationAttemptSha=commitSha;sense.lastReverificationAttemptAt=timestamp;sense.lastReverificationAttemptStatus=r;sense.lastReverificationEvidenceRef="evidence/batch-agents-report.json#recheck-"+agentId+":"+index;
 rechecks.push({senseId:agentId+":"+index,agentId,senseName:name,attemptedCommitSha:commitSha,timestamp,testName,testOutcome:r,classification:"deterministic_static_analysis_only",evidenceRef:"evidence/batch-agents-report.json#recheck-"+agentId+":"+index,countedAsNewApproval:false,eligibleForLastReverifiedSha:false});
 });
}
const functionalPassed=records.filter(x=>x.classification==="behavioral_module_test"&&x.testOutcome==="passed").length;
const browserPassed=records.filter(x=>x.classification==="browser_integration_test"&&x.testOutcome==="passed").length;
const simulatedPassed=records.filter(x=>x.classification==="simulated_api_only"&&x.testOutcome==="passed").length;
const weakRejected=records.filter(x=>x.classification==="static_or_missing_behavioral_proof").length;
const failed=records.filter(x=>x.testOutcome==="failed").length,notRun=records.filter(x=>x.testOutcome==="not_run").length;
const rechecksPassed=rechecks.filter(x=>x.testOutcome==="passed").length,rechecksFailed=rechecks.filter(x=>x.testOutcome==="failed").length,rechecksNotRun=rechecks.filter(x=>x.testOutcome==="not_run").length;
const report={schemaVersion:2,branch:process.env.GITHUB_REF_NAME||"batch/joker-five-agents-chat",testedCommitSha:commitSha,timestamp,summary:{newSenses:27,functionalBehaviorPassed:functionalPassed,browserIntegrationPassed:browserPassed,simulatedOnlyPassed:simulatedPassed,weakOrMissingProof:weakRejected,failedAssertions:failed,notRun,formallyApproved:0,rechecks:20,rechecksPassed,rechecksFailed,rechecksNotRun,rechecksClassification:"deterministic static analysis only; not sensory verification",officialVerifiedSenseCount:data.approvalAudit.verifiedSenses},senses:records,rechecks};
fs.mkdirSync("evidence",{recursive:true});fs.writeFileSync("evidence/batch-agents-report.json",JSON.stringify(report,null,2)+"\n");fs.writeFileSync(registryPath,"const DATA="+JSON.stringify(data)+";"+source.slice(match[0].length));console.log(JSON.stringify(report.summary));
