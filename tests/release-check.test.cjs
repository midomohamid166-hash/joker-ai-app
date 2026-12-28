const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const script=fs.readFileSync(path.join(__dirname,"../scripts/release-check.mjs"),"utf8"),workflow=fs.readFileSync(path.join(__dirname,"../.github/workflows/release-rehearsal.yml"),"utf8"),book=fs.readFileSync(path.join(__dirname,"../docs/books/178-application-deployment-cicd-production-operations.md"),"utf8"),learning=fs.readFileSync(path.join(__dirname,"../joker-learning.js"),"utf8");
test("release check is branch-scoped and refuses any other branch",()=>{assert.match(script,/expectedBranch="feature\/joker-full-upgrade"/);assert.match(script,/RELEASE_BLOCKED_WRONG_BRANCH/);assert.match(script,/GITHUB_REF_NAME/);assert.match(script,/rev-parse.*HEAD/);assert.match(script,/HEAD\^/)});
test("release workflow is read-only, feature-branch-only, and never deploys",()=>{assert.match(workflow,/branches:\s*\[feature\/joker-full-upgrade\]/);assert.match(workflow,/contents:\s*read/);assert.doesNotMatch(workflow,/vercel deploy --prod|vercel action deploy|environment:\s*production/i);assert.match(workflow,/release-preview\.tar\.gz/);assert.match(workflow,/rollback-preview\.tar\.gz/)});
test("release checks validate local assets, JSON config, and public secret exposure",()=>{assert.match(script,/MISSING_LOCAL_ASSET/);assert.match(script,/about:/);assert.match(script,/INVALID_VERCEL_JSON/);assert.match(script,/SERVER_SECRET_REFERENCE_IN_PUBLIC_FILE/);assert.match(script,/artifact-only; no deployment/)});
test("Book 178 is registered with 12 named sections and store rehearsal",()=>{assert.match(learning,/id:178,title:"Application Deployment, CI\/CD & Production Operations"/);for(const h of ["دورة حياة الإصدار","Build مقابل Test","CI/CD وصلاحيات أقل","فحص الاعتماديات والأسرار","إعدادات البيئات","Artifacts وManifest","Preview ومراجعة الإصدار","المراقبة والسجلات","الاستجابة للأعطال","Rollback والتعافي","إدارة الإصدارات والتغييرات","الاختبارات ومعايير القبول"])assert.ok(book.includes(h));assert.match(book,/release-preview\.tar\.gz/);assert.match(book,/لا تنفذ Vercel deploy/)});
test("Book 178 release rehearsal remains artifact-only and bound to the feature branch",()=>{
 assert.match(script,/expectedBranch="feature\/joker-full-upgrade"/);
 assert.match(script,/release-manifest\.json/);
 assert.match(script,/release-check\.log/);
 assert.match(workflow,/rollback-preview\.tar\.gz|rollback/);
 assert.match(workflow,/branches:\s*\[feature\/joker-full-upgrade\]/);
 assert.doesNotMatch(workflow,/vercel deploy|--prod|git push origin main/i);
 assert.match(book,/التطبيق العملي/);
});

test("release rehearsal inventories all approved Joker section screens",()=>{
 for(const page of ["program-studio.html","game-studio.html","store.html","projects.html","cyber-lab.html","video-studio.html","joker-royal.css"])assert.ok(script.includes(page),"missing "+page);
 assert.match(script,/localHtmlPages:12/);
});

test("release asset scan does not mistake embedded game bundle templates for missing static files",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../game-studio.html"),"utf8");
 assert.match(game,/h'\+'ref="style\.css"/);
 assert.match(game,/s'\+'rc="game\.js"/);
 assert.doesNotMatch(game,/href="style\.css"|src="game\.js"/);
});
