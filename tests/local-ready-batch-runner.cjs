"use strict";
const fs=require("node:fs"),path=require("node:path"),{spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,".."),manifest=JSON.parse(fs.readFileSync(path.join(root,"evidence/local-ready-118-batches.json"),"utf8"));
const index=Number(process.env.BATCH_INDEX);
if(!Number.isInteger(index)||index<0||index>=manifest.batchGroups.length)throw new Error("BATCH_INDEX must be 0..4");
const batch=manifest.batchGroups[index],testFiles=[...new Set(batch.testFiles)],missing=testFiles.filter(p=>!fs.existsSync(path.join(root,p)));
const startedAt=new Date().toISOString();let status=missing.length?"blocked_missing_test_files":"not_run",result=null,output="";
if(!missing.length){
 const env={PATH:process.env.PATH||"",HOME:process.env.HOME||"",TMPDIR:process.env.TMPDIR||"/tmp",CI:"1",NODE_ENV:"test"};
 result=spawnSync(process.execPath,["--test","--test-reporter=tap",...testFiles],{cwd:root,env,encoding:"utf8",timeout:180000,maxBuffer:8*1024*1024,windowsHide:true});
 output=String(result.stdout||"")+"\n"+String(result.stderr||"");
 status=result.status===0&&!result.error?"passed":"failed";
}
const number=re=>Number(output.match(re)?.[1]||0);
const evidence={
 schemaVersion:1,batch:batch.batch,batchId:batch.batchId,branch:manifest.branch,sourceCommit:manifest.sourceCommit,
 testedCommit:process.env.GITHUB_SHA||null,startedAt,completedAt:new Date().toISOString(),
 senseCount:batch.senses.length,senseIds:batch.senseIds,agents:batch.agents,testFiles,status,
 exitCode:result?.status??null,timeout:!!result?.error&&result.error.code==="ETIMEDOUT",
 counts:{tests:number(/# tests\s+(\d+)/),passed:number(/# pass\s+(\d+)/),failed:number(/# fail\s+(\d+)/),skipped:number(/# skipped\s+(\d+)/)},
 missingTestFiles:missing,
 evidenceScope:"Mapped agent-level test suites ran for the agents represented in this batch. This is not an independent functional assertion for each listed sense and does not approve or increase the official sensory count.",
 output:output.slice(-24000)
};
const outDir=path.join(root,"test-results");fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,batch.batchId+".json"),JSON.stringify(evidence,null,2)+"\n");
console.log(JSON.stringify({batch:batch.batch,batchId:batch.batchId,status,senseCount:evidence.senseCount,testFiles,counts:evidence.counts,missingTestFiles:missing}));
if(status!=="passed")process.exitCode=1;
