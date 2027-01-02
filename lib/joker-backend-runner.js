"use strict";
const {spawnSync}=require("node:child_process"),path=require("node:path");
const ROOT=path.resolve(__dirname,"..");
const SUITES=Object.freeze({core:Object.freeze(["server/tests/backend-services-runtime.test.cjs","server/tests/backend-memory.test.cjs","server/tests/horus-health-functional.test.cjs","server/tests/project-security-runtime.test.cjs"])});
function runSuite(name="core",options={}){
 if(!Object.hasOwn(SUITES,name))throw new TypeError("Unknown allowlisted backend suite.");
 const timeout=Math.max(1000,Math.min(120000,Number(options.timeoutMs)||90000)),files=SUITES[name],started=Date.now();
 const env={PATH:process.env.PATH||"",HOME:process.env.HOME||"",TMPDIR:process.env.TMPDIR||"/tmp",CI:"1",NODE_ENV:"test"};
 const result=spawnSync(process.execPath,["--test","--test-timeout=30000",...files],{cwd:ROOT,env,encoding:"utf8",timeout,maxBuffer:2*1024*1024,windowsHide:true});
 const output=String(result.stdout||"")+"\n"+String(result.stderr||""),number=re=>{const matches=[...output.matchAll(new RegExp(re.source,re.flags+"g"))];return Number(matches[matches.length-1]?.[1]||0)};
 const tests=number(/tests\s+(\d+)/),passed=number(/pass\s+(\d+)/),failed=number(/fail\s+(\d+)/),ok=result.status===0&&!result.error&&tests>0&&passed===tests&&failed===0;
 return Object.freeze({suite:name,executed:true,passed:ok,tests,passedTests:passed,failedTests:failed,durationMs:Date.now()-started,exitCode:result.status,timeout:!!result.error&&result.error.code==="ETIMEDOUT",files:files.slice(),summary:ok?"نجحت اختبارات الخدمات الخلفية وHTTP الفعلية.":"فشلت اختبارات الخدمات الخلفية؛ راجع سجل CI."});
}
module.exports=Object.freeze({runSuite,listSuites:()=>Object.keys(SUITES)});
