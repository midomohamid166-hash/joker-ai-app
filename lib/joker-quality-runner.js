"use strict";
const {spawnSync}=require("node:child_process");
const path=require("node:path");
const ROOT=path.resolve(__dirname,"..");
const SUITES=Object.freeze({
 core:Object.freeze([
  "server/tests/mimo-voice.test.cjs",
  "server/tests/mimo-memory.test.cjs",
  "server/tests/project-manager.test.cjs",
  "server/tests/library-knowledge.test.cjs",
  "server/tests/backend-services-runtime.test.cjs",
  "server/tests/backend-memory.test.cjs",
  "server/tests/horus-health-functional.test.cjs",
  "server/tests/security-runner.test.cjs",
  "server/tests/backend-runner.test.cjs",
  "server/tests/data-analysis-runtime.test.cjs"
 ])
});
function runSuite(name="core",options={}){
 if(!Object.hasOwn(SUITES,name))throw new TypeError("Unknown allowlisted test suite.");
 const timeout=Math.max(1000,Math.min(120000,Number(options.timeoutMs)||90000));
 const files=SUITES[name];
 const started=Date.now();
 const env={PATH:process.env.PATH||"",HOME:process.env.HOME||"",TMPDIR:process.env.TMPDIR||"/tmp",CI:"1",NODE_ENV:"test"};
 const result=spawnSync(process.execPath,["--test","--test-timeout=30000",...files],{cwd:ROOT,env,encoding:"utf8",timeout,maxBuffer:2*1024*1024,windowsHide:true});
 const output=String(result.stdout||"")+"\n"+String(result.stderr||"");
 const number=(re)=>{const matches=[...output.matchAll(new RegExp(re.source,re.flags+"g"))];return Number(matches[matches.length-1]?.[1]||0);};
 const tests=number(/tests\s+(\d+)/),passed=number(/pass\s+(\d+)/),failed=number(/fail\s+(\d+)/);
 const durationMs=Date.now()-started;
 const ok=result.status===0&&!result.error&&tests>0&&passed===tests&&failed===0;
 return Object.freeze({suite:name,executed:true,passed:ok,tests,passedTests:passed,failedTests:failed,durationMs,exitCode:result.status,timeout:!!result.error&&result.error.code==="ETIMEDOUT",files:files.slice(),summary:ok?"كل الاختبارات المسموح بها نجحت.":"فشل اختبار واحد أو أكثر أو انتهت المهلة؛ راجع سجل CI التفصيلي."});
}
module.exports=Object.freeze({runSuite,listSuites:()=>Object.keys(SUITES)});
