import { promises as fs } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const root=process.cwd(),expectedBranch="feature/joker-full-upgrade";
const run=(args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
const branch=run(["branch","--show-current"])||process.env.GITHUB_REF_NAME||"";
// Only an explicitly marked pull-request rehearsal may use its merge ref.
// A push, dispatch, or any other event cannot use this exception.
const offlinePrRehearsal=process.env.JOKER_OFFLINE_PR_REHEARSAL==="1"
  && process.env.GITHUB_EVENT_NAME==="pull_request"
  && /^refs\/pull\/[1-9]\d*\/merge$/.test(process.env.GITHUB_REF||"")
  && branch===process.env.GITHUB_REF_NAME
  && /^[1-9]\d*\/merge$/.test(branch);
if(branch!==expectedBranch&&!offlinePrRehearsal)throw new Error("RELEASE_BLOCKED_WRONG_BRANCH:"+branch);
const commit=run(["rev-parse","HEAD"]);
const previous=run(["rev-parse","HEAD^"]);
const required=["index.html","home.html","chat.html","program-studio.html","game-studio.html","store.html","projects.html","cyber-lab.html","video-studio.html","admin-dashboard.html","notifications.html","offline-sync-lab.html","joker-royal.css","joker-learning.js","joker-notification-delivery.js","joker-offline-sync.js","service-worker.js","supabase/client.js","supabase/notification-delivery-migration.sql","supabase/offline-sync-migration.sql","supabase/admin-rbac-workflow-migration.sql","docs/books/178-application-deployment-cicd-production-operations.md","vercel.json"];
const errors=[],checked=[];
for(const file of required){try{await fs.access(path.join(root,file));checked.push(file)}catch{errors.push("MISSING_REQUIRED_FILE:"+file)}}
for(const file of ["index.html","home.html","chat.html","program-studio.html","game-studio.html","store.html","projects.html","cyber-lab.html","video-studio.html","admin-dashboard.html","notifications.html","offline-sync-lab.html"]){
 try{const html=await fs.readFile(path.join(root,file),"utf8");for(const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){const ref=match[1];if(!ref||/^(https?:|data:|mailto:|tel:|about:|#|javascript:|\/\/)/i.test(ref))continue;const clean=decodeURIComponent(ref.split(/[?#]/)[0]);if(!clean)continue;const target=path.resolve(path.dirname(path.join(root,file)),clean.replace(/^\//,""));if(!target.startsWith(root+path.sep)&&target!==root){errors.push("PATH_ESCAPE:"+file+":"+ref);continue}try{await fs.access(target)}catch{errors.push("MISSING_LOCAL_ASSET:"+file+":"+ref)}}}catch(e){errors.push("HTML_READ_FAILED:"+file+":"+e.message)}
}
let vercel;try{vercel=JSON.parse(await fs.readFile(path.join(root,"vercel.json"),"utf8"))}catch(e){errors.push("INVALID_VERCEL_JSON:"+e.message)}
const publicFiles=["index.html","home.html","chat.html","program-studio.html","game-studio.html","store.html","projects.html","cyber-lab.html","video-studio.html","admin-dashboard.html","notifications.html","joker-royal.css","joker-notification-delivery.js","joker-offline-sync.js","supabase/client.js"];
for(const file of publicFiles){try{const body=await fs.readFile(path.join(root,file),"utf8");if(/SUPABASE_SERVICE_ROLE_KEY|PUSH_PROVIDER_TOKEN|GROQ_API_KEY\s*[:=]\s*["']/i.test(body))errors.push("SERVER_SECRET_REFERENCE_IN_PUBLIC_FILE:"+file)}catch{}}
const workflow=await fs.readFile(path.join(root,".github/workflows/release-rehearsal.yml"),"utf8").catch(()=> "");
if(!workflow.includes("feature/joker-full-upgrade")||/vercel\s+deploy\s+--prod|production\s+deploy/i.test(workflow))errors.push("UNSAFE_RELEASE_WORKFLOW");
const result={ok:errors.length===0,branch,commit,previousCommit:previous,checkedFiles:checked,localHtmlPages:12,vercelConfigValid:!!vercel,errors,mode:"artifact-only; no deployment"};
const out=path.join(root,"test-results","release-rehearsal");await fs.mkdir(out,{recursive:true});
await fs.writeFile(path.join(out,"release-manifest.json"),JSON.stringify(result,null,2));
await fs.writeFile(path.join(out,"release-check.log"),["Joker release rehearsal",...checked.map(x=>"CHECKED "+x),...errors.map(x=>"ERROR "+x),"MODE artifact-only; no deployment"].join("\n")+"\n");
if(errors.length){process.stderr.write(JSON.stringify(result,null,2)+"\n");process.exitCode=1}else process.stdout.write(JSON.stringify(result,null,2)+"\n");
