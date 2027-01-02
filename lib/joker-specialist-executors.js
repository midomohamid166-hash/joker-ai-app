"use strict";
const JokerAISpecialist = require("./joker-ai-specialist.js");
const MAX_FILES=80, MAX_FILE=120000, MAX_TOTAL=800000;
const rxCount=(s,r)=>(s.match(r)||[]).length;
const unique=a=>[...new Set(a)];
function normalizeWorkspacePath(path){const parts=[];for(const part of path.replace(/\\\\/g,"/").split("/")){if(!part||part===".")continue;if(part===".."){if(parts.length)parts.pop();else return null;}else parts.push(part);}return parts.join("/");}
function resolveWorkspaceImport(fromPath,specifier,files){const base=normalizeWorkspacePath(fromPath.split("/").slice(0,-1).concat(specifier).join("/"));if(!base)return null;const candidates=[base,base+".js",base+".cjs",base+".mjs",base+".json",base+"/index.js",base+"/index.cjs"];return candidates.find(candidate=>files.some(file=>file.path===candidate))||null;}
function filesOf(input){const raw=input&&input.files;if(!raw||typeof raw!=="object"||Array.isArray(raw))return[];let total=0;return Object.entries(raw).slice(0,MAX_FILES).flatMap(([path,value])=>{if(typeof path!=="string"||path.startsWith("/")||path.split(/[\\/]/).includes("..")||typeof value!=="string")return[];const content=value.slice(0,MAX_FILE);total+=content.length;return total<=MAX_TOTAL?[{path,content}]:[];});}
const join=fs=>fs.map(f=>f.content).join("\n"), count=(s,r)=>rxCount(s,r), paths=(fs,r)=>fs.filter(f=>r.test(f.path)).map(f=>f.path);
const metric=(name,actual,source,executed=true)=>({name,actual,executed,source});
function make(id,summary,findings,senses,artifacts={}){return{schema:1,agentId:id,status:"executed",summary,findings:findings.slice(0,30),senses,artifacts};}
const handlers={
"software-engineering"(task,fs){
const fileIndex=fs.map(file=>({path:file.path,bytes:Buffer.byteLength(file.content,"utf8"),lines:file.content.split(/\r?\n/).length,extension:(file.path.match(/\.[^.]+$/)||[""])[0]}));
const declarations=fs.flatMap(file=>[...file.content.matchAll(/^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)|^\s*(?:const|let|class)\s+(\w+)/gm)].map(match=>({name:match[1]||match[2],file:file.path})));
const imports=fs.flatMap(file=>[...file.content.matchAll(/(?:from\s+|require\s*\()\s*["'](\.{1,2}\/[^"']+)/g)].map(match=>({from:file.path,specifier:match[1],resolved:resolveWorkspaceImport(file.path,match[1],fs)})));
const missing=imports.filter(item=>!item.resolved);
const requirements=[task,...fs.map(file=>file.content)].flatMap(source=>source.split(/\r?\n|[؛;]+/)).map(line=>line.trim()).filter(line=>/(?:\bmust\b|\brequired?\b|\bacceptance\b|المطلوب|لازم|يجب|يشترط)/iu.test(line));
const todos=fs.flatMap(file=>(file.content.match(/(?:TODO|FIXME|XXX)\b[^\r\n]*/g)||[]).map(text=>({file:file.path,text})));
const testFiles=fs.filter(file=>/(?:^|\/)(?:test|tests|__tests__)\//i.test(file.path)||/\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(file.path));
const assertions=fs.reduce((total,file)=>total+(file.content.match(/\b(?:assert\.|expect\(|toEqual\(|toBe\(|test\(|it\()/g)||[]).length,0);
const modules=[...new Set(fs.map(file=>file.path.includes("/")?file.path.split("/")[0]:"(root)"))].sort();
const recommendations=[];
if(missing.length)recommendations.push({priority:"high",reason:"unresolved-relative-imports",items:missing.map(item=>({file:item.from,specifier:item.specifier}))});
if(todos.length)recommendations.push({priority:"medium",reason:"unfinished-code-markers",items:todos});
if(!testFiles.length)recommendations.push({priority:"high",reason:"no-test-files",items:[]});
const contextSnapshot={files:fileIndex.map(file=>({path:file.path,bytes:file.bytes})),modules,declarationNames:declarations.map(item=>item.name).sort(),requirements};
const quality={fileCount:fs.length,missingImports:missing.length,todoCount:todos.length,testFileCount:testFiles.length,assertionCount:assertions,passed:fs.length>0&&missing.length===0&&todos.length===0&&testFiles.length>0&&assertions>0};
return make("software-engineering","تحليل فعلي لمحتوى ملفات مساحة العمل: الفهرسة والبنية والمتطلبات والاعتماديات والمراجعة وبوابة الجودة.",["files="+fs.length,"declarations="+declarations.length,"imports="+imports.length,"missing-relative-imports="+missing.length,"requirements="+requirements.length,"test-files="+testFiles.length,"assertions="+assertions],[
metric("قراءة الكود","declarations:"+declarations.length,"workspace.declarations"),
metric("فهم البنية","modules:"+modules.length,"workspace.modules"),
metric("تحليل المتطلبات","requirements:"+requirements.length,"task.requirements"),
metric("تتبع الاعتماديات","resolved:"+imports.filter(item=>item.resolved).length+"/"+imports.length,"workspace.import-resolution"),
metric("اكتشاف الأخطاء","diagnostics:"+(missing.length+todos.length),"workspace.diagnostics"),
metric("تصميم الحلول","recommendations:"+recommendations.length,"workspace.recommendations"),
metric("إدارة الملفات","indexed:"+fileIndex.length,"workspace.file-index"),
metric("مراجعة الكود","tests:"+testFiles.length+";assertions:"+assertions,"workspace.test-review"),
metric("الذاكرة التقنية","snapshot-files:"+contextSnapshot.files.length,"workspace.context-snapshot"),
metric("جودة التنفيذ","gate:"+(quality.passed?"passed":"blocked"),"workspace.quality-gate")
],{fileIndex,declarations,imports,missing:missing.map(item=>item.specifier),requirements,todos,testFiles:testFiles.map(file=>file.path),assertions,modules,recommendations,contextSnapshot,quality});
},"android-apps"(task,fs){
const source=join(fs);
const manifestFiles=paths(fs,/(?:AndroidManifest\.xml|manifest\.json)$/i);
const uiFiles=paths(fs,/(?:layout|\.xml$|\.html$|\.jsx?$)/i);
const uiElements=fs.reduce((n,file)=>n+(file.content.match(/<(?:button|input|textarea|select|view|textview|edittext|compose)\b/gi)||[]).length,0);
const touchEvents=[...new Set((source.match(/touchstart|touchend|pointerdown|pointerup|onTouch[A-Za-z]+/gi)||[]).map(x=>x.toLowerCase()))];
const navigationTargets=fs.flatMap(file=>[...file.content.matchAll(/(?:href\s*=\s*["']([^"']+)["']|(?:navigate|navigateTo|NavController)\s*\(\s*["']([^"']+)["'])/gi)].map(m=>({file:file.path,target:m[1]||m[2]})));
const localNavigation=navigationTargets.map(item=>{const target=item.target.trim();if(!target||target.startsWith("#")||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target))return {...item,status:"not-local"};const clean=target.split(/[?#]/)[0];const base=normalizeWorkspacePath(clean.startsWith("/")?clean.slice(1):item.file.split("/").slice(0,-1).concat(clean).join("/"));const candidates=base===null?[]:[base,base+".html",base+"/index.html"];const resolved=candidates.find(p=>fs.some(f=>f.path===p));return {...item,status:resolved?"resolved":"unresolved",resolved:resolved||null};});
const viewport=/(?:name=["']viewport["']|android:screenOrientation|smallestScreenWidthDp|sw\d+dp)/i.test(source);
const responsive=count(source,/@media\b|matchMedia\(|WindowSizeClass|Configuration\.ORIENTATION|onConfigurationChanged/gi);
const lifecycleNames=[...new Set((source.match(/onCreate|onStart|onResume|onPause|onStop|onDestroy|onSaveInstanceState|onBackPressed|DisposableEffect|LaunchedEffect/gi)||[]))];
const lifecycleByFile=fs.map(file=>({file:file.path,callbacks:[...new Set(file.content.match(/\b(?:onCreate|onStart|onResume|onPause|onStop|onDestroy|onSaveInstanceState|onBackPressed|DisposableEffect|LaunchedEffect)\b/g)||[])]})).filter(item=>item.callbacks.length);
const storageApis=[...new Set((source.match(/SharedPreferences|RoomDatabase|DataStore|SQLiteDatabase|localStorage|IndexedDB/gi)||[]))];
const networkApis=[...new Set((source.match(/fetch\s*\(|axios\.|OkHttpClient|HttpURLConnection|Retrofit|Volley/gi)||[]))];
const permissions=unique(source.match(/(?:android\.permission\.[A-Z_]+|<uses-permission[^>]+android:name=["'][^"']+)/gi)||[]);
const performanceMarkers=[...new Set((source.match(/requestAnimationFrame|Dispatchers\.IO|withContext\(Dispatchers\.IO\)|LazyColumn|RecyclerView|ViewHolder|debounce\(|rememberLazyListState|StrictMode/gi)||[]))];
const testFiles=paths(fs,/(?:^|\/)(?:test|tests|androidTest)\//i).concat(paths(fs,/\.(?:test|spec)\.[kt]$/i));
const assertions=count(source,/\b(?:assertEquals|assertTrue|assertFalse|assertThat|assert\.|expect\()/g);
const evidenceLocations={};
const patterns={ui:/<(?:button|input|textarea|select|view|textview|edittext|compose)\b/i,touch:/touchstart|touchend|pointerdown|pointerup|onTouch[A-Za-z]+/i,navigation:/href\s*=|navigateTo?\s*\(|NavController\s*\(/i,lifecycle:/onCreate|onStart|onResume|onPause|onStop|onDestroy|onSaveInstanceState|onBackPressed|DisposableEffect|LaunchedEffect/i,storage:/SharedPreferences|RoomDatabase|DataStore|SQLiteDatabase|localStorage|IndexedDB/i,performance:/requestAnimationFrame|Dispatchers\.IO|LazyColumn|RecyclerView|debounce\(/i};
for(const [key,pattern] of Object.entries(patterns)) evidenceLocations[key]=fs.flatMap(file=>file.content.split(/\r?\n/).flatMap((line,i)=>pattern.test(line)?[{file:file.path,line:i+1}]:[]));
const data={manifestFiles,uiFiles,uiElements,touchEvents,navigationTargets,localNavigation,compatibility:{viewport,responsive},lifecycleNames,lifecycleByFile,storageApis,networkApis,permissions,performanceMarkers,testFiles:unique(testFiles),assertions,evidenceLocations,executionMode:"static-inspection-only"};
return make("android-apps","فحص ملفات تطبيق أندرويد وواجهاته ولمسه وتنقله وتوافقه ودورة حياته وتخزينه وشبكته وأذوناته وأدائه واختباراته.",[
"ui-files="+uiFiles.length,"ui-elements="+uiElements,"touch-events="+touchEvents.length,"navigation-targets="+navigationTargets.length,"lifecycle="+lifecycleNames.length,"storage-apis="+storageApis.length,"network-apis="+networkApis.length,"permissions="+permissions.length,"performance-markers="+performanceMarkers.length,"test-files="+testFiles.length
],[
metric("فهم الواجهة","files:"+uiFiles.length+";elements:"+uiElements,"android.ui"),
metric("اللمس","events:"+touchEvents.join(",") ,"android.touch"),
metric("التنقل","targets:"+navigationTargets.length,"android.navigation"),
metric("توافق الأجهزة","viewport:"+viewport+";responsive:"+responsive,"android.compatibility"),
metric("دورة حياة التطبيق","callbacks:"+lifecycleNames.length,"android.lifecycle"),
metric("التخزين","apis:"+storageApis.join(",") ,"android.storage"),
metric("الشبكة","apis:"+networkApis.join(",") ,"android.network"),
metric("الأذونات","declared:"+permissions.length,"android.permissions"),
metric("الأداء","markers:"+performanceMarkers.length,"android.performance"),
metric("اختبار التطبيق","files:"+testFiles.length+";assertions:"+assertions,"android.tests")
],data);
},"game-development"(task,fs){
const s=join(fs), engines=["Phaser","Three.js","PixiJS","Unity","Godot"].filter(x=>s.toLowerCase().includes(x.toLowerCase()));
const files=fs.filter(f=>/\.(?:js|ts|jsx|tsx|cs|gd|html)$/i.test(f.path));
const locate=re=>files.flatMap(f=>{const out=[];f.content.split(/\r?\n/).forEach((line,i)=>{if(re.test(line))out.push({file:f.path,line:i+1});});return out;});
const scenes=locate(/class\s+\w*Scene|new\s+Phaser\.Scene|create\s*\(\s*\)/i);
const levels=locate(/\blevel\b|\bstage\b|\bworld\d*/i);
const physics=locate(/physics\.add|RigidBody|Collider|gravity/i);
const collisions=locate(/collid|collision|overlap|hitbox/i);
const controls=locate(/keydown|keyup|pointerdown|touchstart|gamepad/i);
const audio=locate(/\.play\s*\(|AudioContext|sound\.add|AudioStream/i);
const tests=fs.filter(f=>/(?:^|\/)(?:test|tests)\/|\.(?:test|spec)\./i.test(f.path)).map(f=>f.path);
return make("game-development","جرد مواضع المشاهد والمستويات والفيزياء والتصادم والتحكم والصوت في الملفات المقدمة، دون تشغيل اللعبة.",["engines="+engines.join(","),"scenes="+scenes.length,"levels="+levels.length,"physics="+physics.length,"collisions="+collisions.length,"controls="+controls.length,"audio="+audio.length,"tests="+tests.length],[
metric("قراءة المستويات","locations:"+levels.length,"source.levels"),
metric("الحركة والفيزياء","locations:"+physics.length,"source.physics"),
metric("التصادم","locations:"+collisions.length,"source.collisions"),
metric("التحكم","locations:"+controls.length,"source.controls"),
metric("الصوت","locations:"+audio.length,"source.audio"),
metric("رؤية المشهد","locations:"+scenes.length,"source.scenes"),
metric("ذكاء الشخصيات","unavailable","runtime.npc",false),
metric("توازن اللعب","unavailable","runtime.balance",false),
metric("جودة اللعبة","files:"+tests.length,"source.tests")
],{engines,scenes,levels,physics,collisions,controls,audio,tests,execution:"static-inspection-only"});
},
"ui-design"(task,fs){
const files=fs.filter(f=>/\.(?:html?|css|jsx|tsx|vue|svelte)$/i.test(f.path));
const locate=re=>files.flatMap(f=>{const out=[];f.content.split(/\r?\n/).forEach((line,i)=>{if(re.test(line))out.push({file:f.path,line:i+1});});return out;});
const elements=locate(/<(?:button|input|select|textarea|main|nav|section|img)\b/i);
const labels=locate(/aria-label|<label\b|\balt=/i);
const responsive=locate(/@media\b|viewport|clamp\(/i);
const touch=locate(/pointer|touch|onclick|<button\b/i);
const colors=unique(files.flatMap(f=>f.content.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]+\)/gi)||[]));
const dimensions=unique(files.flatMap(f=>f.content.match(/(?:width|height|min-width|min-height)\s*:\s*[^;}{]+/gi)||[]));
return make("ui-design","جرد عناصر الواجهة والألوان والأبعاد ومواضع التوافق والتسميات دون ادعاء اختبار بصري.",["files="+files.length,"elements="+elements.length,"colors="+colors.length,"dimensions="+dimensions.length,"labels="+labels.length,"responsive="+responsive.length],[
metric("رؤية العناصر","locations:"+elements.length,"source.ui-elements"),
metric("تمييز الألوان","tokens:"+colors.length,"source.colors"),
metric("قياس الأبعاد","rules:"+dimensions.length,"source.dimensions"),
metric("فهم الترتيب","unavailable","runtime.layout",false),
metric("اللمس","locations:"+touch.length,"source.controls"),
metric("الحركة البصرية","unavailable","runtime.animation",false),
metric("التوافق","locations:"+responsive.length,"source.responsive"),
metric("سهولة الاستخدام","locations:"+labels.length,"source.labels"),
metric("ذاكرة التصميم","unavailable","workspace.design-memory",false),
metric("فحص الجودة","unavailable","runtime.visual-quality",false)
],{elements,labels,responsive,touch,colors,dimensions,execution:"static-inspection-only"});
},
"backend-services"(task,fs,input={}){
const source=join(fs);
const routes=source.match(/(?:app|router)\.(?:get|post|put|patch|delete)\s*\([^)]{1,180}\)/gi)||[];
const methods=unique((source.match(/\.(?:get|post|put|patch|delete)\s*\(/gi)||[]).map(x=>x.toUpperCase().replace(/[.(]/g,"")));
const externalUrls=(source.match(/https?:\/\/[^\s"'` )]+/gi)||[]);
const requests=count(source,/\bfetch\s*\(|\baxios\.(?:get|post|put|patch|delete)\s*\(|\bhttp\.(?:request|get)\s*\(/gi);
const responses=count(source,/\bres\.(?:status|json|send|end)\s*\(/gi);
const auth=count(source,/authorization|authenticate|authMiddleware|verifyToken|timingSafeEqual/gi);
const sessions=count(source,/session|cookie|jwt|bearer/gi);
const services=unique((source.match(/(?:require|from)\s*\(?\s*["'](?:express|cors|redis|pg|prisma|mongoose|bullmq|ioredis|jsonwebtoken|helmet)["']/gi)||[]));
const errors=count(source,/status\((?:400|401|403|404|409|429|500|502|503)\)|throw new Error|catch\s*\(|next\(\s*err/gi);
const timeouts=count(source,/AbortSignal\.timeout|setTimeout\(|timeout\s*:/g);
const memory=count(source,/new Map\s*\(|new WeakMap\s*\(|redis|cache\.(?:get|set)|lru-cache/gi);
const integrity=count(source,/validate(?:Item|Input|Payload)?\s*\(|schema\.(?:parse|safeParse)|z\.object|transaction\s*\(|\b(?:NOT NULL|UNIQUE|CHECK)\b/gi);
const metrics=[
metric("الشبكة","external:"+externalUrls.length+";requests:"+requests,"workspace.backend.network",false),
metric("الطلبات","routes:"+routes.length,"workspace.backend.routes",false),
metric("الاستجابات","calls:"+responses,"workspace.backend.responses",false),
metric("المصادقة","markers:"+auth,"workspace.backend.auth",false),
metric("الجلسات","markers:"+sessions,"workspace.backend.sessions",false),
metric("قواعد الخدمات","integrations:"+services.length,"workspace.backend.services",false),
metric("الأخطاء","markers:"+errors,"workspace.backend.errors",false),
metric("الأداء","timeouts:"+timeouts,"workspace.backend.performance",false),
metric("الذاكرة","markers:"+memory,"workspace.backend.memory",false),
metric("سلامة البيانات","markers:"+integrity,"workspace.backend.integrity",false)
];
const run=input.runSuite===true&&process.env.JOKER_LOCAL_WORKBENCH_TESTS==="1"?require("./joker-backend-runner.js").runSuite(input.suite||"core",{timeoutMs:input.timeoutMs}):null;
if(run){for(const metricItem of metrics){if(metricItem.name==="الذاكرة"){metricItem.actual="runtime-cache-tests:"+run.tests+";failed:"+run.failedTests;metricItem.executed=run.executed===true;metricItem.passed=run.passed===true;metricItem.source="runtime.backend.memory-cache";}else{metricItem.actual="runtime-tests:"+run.tests+";failed:"+run.failedTests;metricItem.executed=run.executed===true;metricItem.passed=run.passed===true;metricItem.source="runtime.backend.http-suite";}}}
return make("backend-services","فحص ساكن لمصادر الخدمة الخلفية: الشبكة والطلبات والاستجابات والمصادقة والجلسات والتكاملات والأخطاء والأداء والذاكرة وسلامة البيانات.",["routes="+routes.length,"methods="+methods.join(","),"external-urls="+externalUrls.length,"requests="+requests,"auth="+auth,"sessions="+sessions,"integrations="+services.length,"errors="+errors,"timeouts="+timeouts,"memory-markers="+memory,"integrity-markers="+integrity],metrics,{executionMode:run?"runtime-http-tests-plus-source-inventory":"static-inspection-only",routes,methods,externalUrls,requests,responses,auth,cors:count(source,/Access-Control-Allow-Origin|cors\(/gi),timeouts,errors,sessions,services,memory,integrity,...(run?{run}:{})});
},
"databases"(task,fs){
const sql=fs.filter(f=>/\.(?:sql|prisma|schema)$/i.test(f.path));
const stripSqlComments=text=>{
let out="",quote=null,lineComment=false,blockComment=false;
for(let i=0;i<text.length;i++){
const c=text[i],n=text[i+1];
if(lineComment){if(c==="\n"){lineComment=false;out+="\n";}continue;}
if(blockComment){if(c==="*"&&n==="/"){blockComment=false;i++;}else if(c==="\n")out+="\n";continue;}
if(quote){out+=c;if(c===quote){if(n===quote){out+=n;i++;}else quote=null;}else if(c==="\\"&&n){out+=n;i++;}continue;}
if((c==="'"||c==="\""||c==="\`")){quote=c;out+=c;continue;}
if(c==="-"&&n==="-"){lineComment=true;i++;continue;}
if(c==="/"&&n==="*"){blockComment=true;i++;continue;}
out+=c;
}
return out;
};
const source=sql.map(f=>stripSqlComments(f.content)).join("\n");
const tables=[...source.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["']?([\w.]+)/gi)].map(m=>m[1]);
const relations=count(source,/FOREIGN\s+KEY|REFERENCES\s+/gi);
const queries=count(source,/\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/gi);
const indexes=count(source,/CREATE\s+(?:UNIQUE\s+)?INDEX|@@index/gi);
const constraints=count(source,/NOT\s+NULL|CHECK\s*\(|\bUNIQUE\b|PRIMARY\s+KEY/gi);
const permissions=count(source,/ENABLE\s+ROW\s+LEVEL\s+SECURITY|CREATE\s+POLICY|\bGRANT\b|\bREVOKE\b/gi);
const transactions=count(source,/\b(?:BEGIN|COMMIT|ROLLBACK)\b|\btransaction\s*\(/gi);
const backup=count(source,/\b(?:backup|restore|dump|snapshot|pg_dump|pg_restore)\b/gi);
const performance=count(source,/\b(?:EXPLAIN|ANALYZE|VACUUM|query\s+plan)\b/gi);
const quality=count(source,/NOT\s+NULL|CHECK\s*\(|\bUNIQUE\b|PRIMARY\s+KEY|VALIDATE|MIGRATION/gi);
const senses=[
metric("قراءة المخطط","files:"+sql.length+";tables:"+tables.length,"workspace.sql.schema",false),
metric("فهم العلاقات","count:"+relations,"workspace.sql.relationships",false),
metric("الاستعلامات","count:"+queries,"workspace.sql.queries",false),
metric("الفهارس","count:"+indexes,"workspace.sql.indexes",false),
metric("سلامة البيانات","constraints:"+constraints,"workspace.sql.constraints",false),
metric("الصلاحيات","policies:"+permissions,"workspace.sql.permissions",false),
metric("التزامن","transactions:"+transactions,"workspace.sql.transactions",false),
metric("النسخ والاسترجاع","markers:"+backup,"workspace.sql.backup-restore",false),
metric("الأداء","markers:"+performance,"workspace.sql.performance",false),
metric("جودة البيانات","checks:"+quality,"workspace.sql.data-quality",false)
];
return make("databases","تحليل فعلي لملفات SQL وPrisma وschema: الجداول والعلاقات والاستعلامات والفهارس والقيود والصلاحيات والمعاملات والنسخ والأداء وجودة البيانات.",
["sql-files="+sql.length,"tables="+tables.length,"relationships="+relations,"queries="+queries,"indexes="+indexes,"constraints="+constraints,"permissions="+permissions,"transactions="+transactions,"backup-markers="+backup,"performance-markers="+performance,"quality-checks="+quality],
senses,{executionMode:"static-inspection-only",tables,foreignKeys:relations,queries,indexes,rls:permissions,constraints,transactions,backup,performance,quality});
},
"artificial-intelligence"(task,fs,input){return JokerAISpecialist.execute(task,fs,input);},"data-analysis"(task,fs,input){return require("./joker-data-analysis.js").execute(task,fs,input);},
"project-management"(task,fs,input={}){return require("./joker-project-management-runtime.js").execute(task,fs,input);
},
"library-knowledge"(task,fs,input={}){return require("./joker-library-runtime.js").execute(task,fs,input);
},
"staff-1"(task,fs,input={}){return require("./joker-lab-visual-runtime.js").execute("staff-1",task,fs,input);},
"staff-3"(task,fs,input={}){return require("./joker-lab-world-animal-runtime.js").execute("staff-3",task,fs,input);},
"staff-5"(task,fs,input={}){return require("./joker-lab-material-environment-runtime.js").execute("staff-5",task,fs,input);},
"staff-8"(task,fs,input={}){return require("./joker-lab-animation-qa-runtime.js").execute("staff-8",task,fs,input);},
"staff-10"(task,fs,input={}){return require("./joker-lab-animation-qa-runtime.js").execute("staff-10",task,fs,input);},
"staff-6"(task,fs,input={}){return require("./joker-lab-material-environment-runtime.js").execute("staff-6",task,fs,input);},
"staff-4"(task,fs,input={}){return require("./joker-lab-world-animal-runtime.js").execute("staff-4",task,fs,input);},
"staff-2"(task,fs,input={}){return require("./joker-lab-visual-runtime.js").execute("staff-2",task,fs,input);},
"staff-9"(task,fs,input={}){return require("./joker-audio-specialist-runtime.js").execute(task,fs,input);},
"staff-7"(task,fs,input={}){return require("./joker-map-specialist-runtime.js").execute(task,fs,input);},
"quality-testing"(task,fs,input={}) {
const tests=unique(paths(fs,/(?:^|\/)(?:test|tests|__tests__)\//i).concat(paths(fs,/\.(?:test|spec)\.[cm]?[jt]sx?$/i)));
const source=join(fs),requirements=task.split(/[.!?\n]+/).map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]{3,}/u.test(x)).slice(0,20),cases=[];
for(const f of fs)if(tests.includes(f.path)){const lines=f.content.split(/\r?\n/);for(let i=0;i<lines.length;i++){const m=lines[i].match(/\b(?:test|it)\s*\(\s*["']([^"']+)["']/);if(m)cases.push({file:f.path,line:i+1,name:m[1].slice(0,160)});}}
const assertions=fs.filter(f=>tests.includes(f.path)).reduce((n,f)=>n+count(f.content,/\b(?:assert\.|expect\(|toEqual\(|toBe\()/g),0);
const interactionCases=cases.filter(x=>/(?:click|pointer|touch|keyboard|interaction|لمس|ضغط)/iu.test(x.name));
const routeFiles=tests.filter(x=>/(?:route|api|navigation|backend)/i.test(x));
const compatibilityMarkers=count(source,/viewport|@media|responsive|mobile|desktop|deviceScaleFactor/gi);
const run=input.runSuite===true&&process.env.JOKER_LOCAL_WORKBENCH_TESTS==="1"?require("./joker-quality-runner.js").runSuite(input.suite||"core",{timeoutMs:input.timeoutMs}):null;
const rerun=run?require("./joker-quality-runner.js").runSuite(input.suite||"core",{timeoutMs:input.timeoutMs}):null;
const stable=!!(run?.executed&&rerun?.executed&&run.tests===rerun.tests&&run.passedTests===rerun.passedTests&&run.failedTests===rerun.failedTests&&run.passed===rerun.passed);
const ran=!!run?.executed,routeCoverage=!!run?.files?.some(x=>/backend-services-runtime/.test(x));
const qualityGate=!!(run?.passed&&stable&&interactionCases.length>0&&compatibilityMarkers>0&&routeCoverage);
const senses=[
metric("فهم المتطلبات","requirements:"+requirements.length,"task.requirements",true),
metric("توثيق الأدلة",ran?"tests:"+run.tests+";pass:"+run.passedTests:"assertions:"+assertions,"runtime.test-summary",ran),
metric("رؤية العيوب",ran?"failed-tests:"+run.failedTests:"not_run","runtime.test-failures",ran),
metric("اختبار التفاعل","interaction-cases:"+interactionCases.length,"workspace.interaction-tests",true),
metric("اختبار المسارات",ran?"backend-suite:"+routeCoverage+";files:"+routeFiles.length:"not_run","runtime.http-routes",ran),
metric("اكتشاف الأخطاء",ran?"failed-tests:"+run.failedTests:"not_run","runtime.test-errors",ran),
metric("قياس الأداء",ran?"duration-ms:"+run.durationMs:"not_run","runtime.test-duration",ran),
metric("اختبار التوافق","responsive-markers:"+compatibilityMarkers,"workspace.device-compatibility",true),
metric("إعادة الاختبار",stable?"repeat-stable":"repeat-mismatch-or-failed","runtime.regression-rerun",!!rerun?.executed),
metric("اعتماد الجودة",qualityGate?"quality-gate-passed-review-required":"quality-gate-blocked","runtime.quality-gate",ran)
];
if(run){const passed=[run.passed,run.passed,run.failedTests===0,interactionCases.length>0,routeCoverage,run.failedTests===0,run.durationMs<60000,compatibilityMarkers>0,stable,qualityGate];senses.forEach((s,i)=>s.passed=passed[i]);}
return make("quality-testing","فحص متطلبات وملفات الاختبار ثم تشغيل مجموعة اختبارات Joker المسموح بها مرتين للتحقق من الاستقرار؛ الاعتماد النهائي يتطلب مراجعة بشرية.",
["test-files="+tests.length,"cases="+cases.length,"assertions="+assertions,"interaction-cases="+interactionCases.length,"compatibility-markers="+compatibilityMarkers,...(run?["suite="+run.suite,"tests="+run.tests,"passed="+run.passedTests,"failed="+run.failedTests,"duration-ms="+run.durationMs,"repeat-stable="+stable]:[])],
senses,{tests,cases:cases.slice(0,100),assertions,requirements,interactionCases,routeFiles,compatibilityMarkers,execution:ran?"executed":"not_run",executionMode:ran?"allowlisted-runtime-tests-plus-workspace-checks":"static-inspection-only",...(run?{run,rerun,repeatStable:stable,qualityGate,acceptance:"human-review-required"}:{})});
},
"project-security"(task,fs,input={}) {
const source=join(fs),patterns=[
 ["possible-secret",/(?:gsk_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{25,}|-----BEGIN (?:RSA |EC )? PRIVATE KEY-----)/g],
 ["wildcard-cors",/Access-Control-Allow-Origin["']?\s*[:,=]\s*["']\*["']/gi],
 ["unsafe-eval",/\beval\s*\(|new\s+Function\s*\(/g],
 ["unsafe-html-sink",/\.(?:innerHTML|outerHTML)\s*=/g],
 ["path-traversal",/(?:\.\.\/|\.\.\\)/g],
 ["disabled-tls",/rejectUnauthorized\s*:\s*false/g]
],counts={};
for(const [id,re] of patterns)counts[id]=count(source,re);
const auth=count(source,/timingSafeEqual|Authorization|authenticate|verifyToken|authMiddleware/gi);
const permissions=count(source,/RLS|ROW LEVEL SECURITY|CREATE POLICY|permission|RBAC/gi);
const validators=count(source,/schema\.(?:parse|safeParse)|validator|validate\(|zod|sanitize/gi);
const network=count(source,/fetch\s*\(|axios\.|https?:\/\//gi);
const tamper=count(source,/checksum|sha256|signature|integrity|crypto\./gi);
const audit=count(source,/git diff|git status|changelog|audit|commit/gi);
const incident=count(source,/revoke|rotate|rollback|incident|disableToken/gi);
const privacy=count(source,/redact|privacy|sensitive|\bPII\b|mask|sanitize/gi);
const run=input.runSuite===true&&process.env.JOKER_LOCAL_WORKBENCH_TESTS==="1"?require("./joker-security-runner.js").runSuite(input.suite||"core",{timeoutMs:input.timeoutMs}):null;
const ran=!!run?.executed,threatFindings=Object.values(counts).reduce((n,v)=>n+v,0);
const senses=[
metric("كشف التهديدات","source-findings:"+threatFindings,"source.threat-scan",true),
metric("تحليل الصلاحيات","permission-markers:"+permissions+";auth-markers:"+auth,"source.permissions",true),
metric("فحص المدخلات","validators:"+validators,"source.input-validation",true),
metric("حماية الأسرار","possible-secret-matches:"+counts["possible-secret"],"source.secret-scan",true),
metric("مراقبة الشبكة","network-markers:"+network+";wildcard-cors:"+counts["wildcard-cors"],"source.network-scan",true),
metric("كشف التلاعب","integrity-markers:"+tamper,"source.integrity-scan",true),
metric("تدقيق التغييرات","files:"+fs.length+";audit-markers:"+audit,"workspace.change-audit",true),
metric("الاستجابة للحوادث","incident-markers:"+incident,"source.incident-response",true),
metric("الخصوصية","privacy-markers:"+privacy+";unsafe-html-sinks:"+counts["unsafe-html-sink"],"source.privacy-scan",true),
metric("التحقق الأمني",ran?"tests:"+run.tests+";pass:"+run.passedTests+";fail:"+run.failedTests:"not_run","runtime.api-security",ran)
];
const checks=[threatFindings===0,auth>0&&permissions>0,validators>0,counts["possible-secret"]===0,network>0,tamper>0,fs.length>0,incident>0,privacy>0,!!run?.passed];
senses.forEach((s,i)=>{if(i<9)s.passed=checks[i];else if(ran)s.passed=checks[i];});
return make("project-security","فحص مصادر المشروع ثم تشغيل اختبارات HTTP محلية محددة مسبقًا للصحة والمصادقة وCORS والخصوصية؛ ليس اختبار اختراق خارجيًا.",
["files="+fs.length,...Object.entries(counts).map(([k,v])=>k+"="+v),"auth="+auth,"permissions="+permissions,"validators="+validators,"network="+network,"tamper="+tamper,"audit="+audit,"incident="+incident,"privacy="+privacy,...(run?["runtime-tests="+run.tests,"runtime-passed="+run.passedTests,"runtime-failed="+run.failedTests]:[])],
senses,{counts,auth,permissions,validators,network,tamper,audit,incident,privacy,execution:ran?"executed":"not_run",executionMode:ran?"runtime-api-tests-plus-source-audit":"source-audit-only",...(run?{run}:{}),disclaimer:"Static source audit plus allowlisted local API tests; not a penetration test."});
}
};

const SENSE_PROFILES={
"software-engineering":[["قراءة الكود",/function|const |class |import /gi],["فهم البنية",/module|export |router|class /gi],["تحليل المتطلبات",/requirement|acceptance|must|مطلوب|لازم/giu],["تتبع الاعتماديات",/import |require\s*\(|from /gi],["اكتشاف الأخطاء",/throw |catch|TODO|FIXME|error/gi],["تصميم الحلول",/function|class |architecture|design/gi],["إدارة الملفات",/./g],["مراجعة الكود",/test|assert|lint|review/gi],["الذاكرة التقنية",/memory|cache|storage/gi],["جودة التنفيذ",/test|assert|schema|validate/gi]],
"android-apps":[["فهم الواجهة",/layout|html|xml|view/gi],["اللمس",/touch|pointer|onTouch/gi],["التنقل",/navigate|navigation|router|href/gi],["توافق الأجهزة",/media|viewport|responsive|density/gi],["دورة حياة التطبيق",/onCreate|onStart|onResume|onPause|onDestroy/gi],["التخزين",/SharedPreferences|Room|DataStore|localStorage|IndexedDB/gi],["الشبكة",/fetch\(|axios|OkHttp|HttpURLConnection/gi],["الأذونات",/permission|requestPermissions/gi],["الأداء",/performance|fps|benchmark|frame/gi],["اختبار التطبيق",/test\(|assert|playwright|espresso/gi]],
"game-development":[["رؤية المشهد",/scene|canvas|render|sprite/gi],["قراءة المستويات",/level|stage|world/gi],["الحركة",/animation|velocity|move|movement/gi],["الفيزياء",/physics|gravity|rigidbody/gi],["التصادم",/collid|overlap|hitbox/gi],["التحكم",/pointer|keydown|keyup|gamepad|touch/gi],["الصوت",/audio|sound|music/gi],["ذكاء الشخصيات",/npc|enemy|behavior|pathfinding|ai/gi],["توازن اللعب",/score|health|damage|balance|difficulty/gi],["جودة اللعبة",/test|assert|playtest|regression/gi]],
"ui-design":[["رؤية العناصر",/querySelector|<button|<input|<main/gi],["تمييز الألوان",/#[0-9a-f]{3,8}|rgba?\(/gi],["قياس الأبعاد",/width|height|padding|margin|gap/gi],["فهم الترتيب",/display:\s*(?:flex|grid)|order:|z-index/gi],["اللمس",/pointer|touch|click|button/gi],["الحركة البصرية",/transition|animation|transform/gi],["التوافق",/@media|viewport|responsive|clamp/gi],["سهولة الاستخدام",/aria-|<label|alt=|tabindex/gi],["ذاكرة التصميم",/design.?token|--[a-z-]+|theme|palette/gi],["فحص الجودة",/test|assert|contrast|focus-visible/gi]],
"backend-services":[["الشبكة",/fetch\(|https?:|request|socket/gi],["الطلبات",/req\.|request|\.post\(|\.get\(|\.put\(/gi],["الاستجابات",/res\.|response|\.json\(|status\(/gi],["المصادقة",/auth|token|bearer|timingSafeEqual/gi],["الجلسات",/session|cookie|jwt/gi],["قواعد الخدمات",/route|middleware|handler|endpoint/gi],["الأخطاء",/throw|catch|status\(5\d\d|error/gi],["الأداء",/timeout|duration|cache|latency/gi],["الذاكرة",/memory|cache|buffer/gi],["سلامة البيانات",/transaction|validate|schema|constraint/gi]],
"databases":[["قراءة المخطط",/CREATE\s+TABLE|CREATE\s+SCHEMA|model\s+\w+/gi],["فهم العلاقات",/FOREIGN KEY|REFERENCES|relation/gi],["الاستعلامات",/SELECT |INSERT |UPDATE |DELETE |query\(/gi],["الفهارس",/CREATE (?:UNIQUE )?INDEX|@@index/gi],["سلامة البيانات",/NOT NULL|CHECK\s*\(|UNIQUE|PRIMARY KEY|constraint/gi],["الصلاحيات",/ROW LEVEL SECURITY|CREATE POLICY|GRANT |REVOKE /gi],["التزامن",/BEGIN|COMMIT|ROLLBACK|transaction|lock/gi],["النسخ والاسترجاع",/backup|restore|dump|snapshot/gi],["الأداء",/EXPLAIN|ANALYZE|VACUUM|index|query plan/gi],["جودة البيانات",/NOT NULL|CHECK|validate|migration/gi]],
"artificial-intelligence":[["فهم المدخلات",/input|messages|content|prompt/gi],["تحليل السياق",/context|history|conversation|systemInstruction/gi],["الاستدلال",/reason|inference|chain|analysis/gi],["الذاكرة",/memory|localStorage|cache|retrieve/gi],["التخطيط",/plan|steps|dependency|roadmap/gi],["استخدام الأدوات",/tool_calls|function_call|runAction|mcp__/gi],["تعدد الوسائط",/image_url|data:image|audio\/|video\/|multimodal/gi],["التعلم",/training|learn|feedback|adapt/gi],["قياس الدقة",/accuracy|precision|recall|benchmark|score/gi],["تقييم الإجابات",/evaluation|eval|assert|schema|JSON\.parse/gi]],
"data-analysis":[["قراءة البيانات",/csv|dataset|rows|columns|parse/gi],["تمييز الأنماط",/pattern|cluster|frequency|distribution/gi],["الإحصاء",/mean|median|average|variance|std|percentile/gi],["كشف الشذوذ",/outlier|anomal|IQR|z-score/gi],["العلاقات",/correlation|relation|covariance|join/gi],["الاتجاهات",/trend|time.?series|growth|slope/gi],["التصور",/chart|plot|visualiz|graph/gi],["الذاكرة التحليلية",/cache|history|snapshot|persist/gi],["التوقيت",/timestamp|date|time|duration/gi],["دقة النتائج",/finite|validate|precision|round|assert/gi]],
"project-management":[["قراءة المهام",/TODO|FIXME|task|ticket|checkbox/gi],["ترتيب الأولويات",/priority|urgent|critical|high|blocker/gi],["تقدير الوقت",/\b\d+\s*(?:h|hours?|days?|weeks?)\b/gi],["تتبع التقدم",/progress|done|completed|pending|status/gi],["توزيع العمل",/assign|owner|agent|worker|delegate/gi],["كشف المخاطر",/risk|blocker|security|rate.?limit/gi],["إدارة الاعتماديات",/dependsOn|dependency|blockedBy/gi],["الذاكرة",/memory|persist|localStorage|history/gi],["التنسيق",/coordinate|handoff|sequence|parallel/gi],["قياس الجودة",/quality|acceptance|test|assert/gi]],
"library-knowledge":[["قراءة الملفات",/readFile|content|\.md|\.pdf|\.txt/gi],["فهم المحتوى",/heading|section|paragraph|summary/gi],["البحث",/search|query|term|keyword/gi],["الفهرسة",/index|catalog|embedding|metadata/gi],["ربط المصادر",/https?:\/\/|citation|reference|source/gi],["الاسترجاع",/retrieve|fetch|read|lookup/gi],["ذاكرة المعرفة",/cache|persist|storage|memory/gi],["التحقق من المصادر",/verify|checksum|citation|source/gi],["الخصوصية",/privacy|redact|sensitive|permission/gi],["جودة الإجابة",/quality|confidence|accuracy|assert/gi]],
"staff-1":[["رؤية التفاصيل",/mesh|vertex|geometry/i],["تمييز الألوان",/palette|color|#[0-9a-f]{6}/i],["سماع الصوت",/audio|sound|cue/i],["اللمس",/touch|hit.?zone|pointer/i],["الوضعيات",/pose|jointValues/i],["الحركة",/animation|frameCount|durationMs/i],["التوازن",/centerOfMass|supportPolygon/i],["ذاكرة التصميم",/designMemory|referenceVersions/i],["التعبير",/expression|mood/i],["فحص الجودة",/quality|hierarchy|passed/i]],
"staff-3":[["رؤية المشهد",/layers|scene/i],["قراءة التضاريس",/terrainGrid|elevation/i],["تحديد المواقع",/locations|coordinates/i],["قياس المسافات",/haversine|distance/i],["إدراك العمق",/relief|height|depth/i],["الحركة",/paths|route/i],["الطقس",/weather|temperature|wind/i],["ذاكرة العالم",/worldId|version/i],["ترتيب الأحداث",/events|timeline|at/i],["فحص الجودة",/quality|valid/i]],
"staff-5":[["رؤية التفاصيل",/maps|texture|albedo/i],["تمييز الألوان",/palette|color/i],["إدراك الملمس",/roughness|texture/i],["قياس الانعكاس",/reflectance|metalness/i],["الإضاءة",/lighting|intensity/i],["تحديد السطح",/surfaceType|uvScale/i],["الحركة",/motion|offsetX|offsetY/i],["ذاكرة الخامات",/memoryId|versions/i],["فهم المواصفات",/requirements|specs/i],["فحص الجودة",/quality|passed/i]],
"staff-8":[["رؤية الهيكل",/joints|rig/i],["قراءة الحركات",/clips|animation/i],["إدراك المفاصل",/jointLimits|limits/i],["سماع التوقيت",/audioCues|atMs/i],["اللمس والتفاعل",/interactionZones|touch/i],["التوازن",/centerOfMass|supportPolygon/i],["الفيزياء",/physics|mass|gravity/i],["ذاكرة الحركات",/motionMemoryId|savedClips/i],["مزامنة الإيقاع",/syncMarkers|atMs/i],["فحص الأداء",/targetFps|frameBudgetMs/i]],
"staff-10":[["رؤية العيوب",/defects|resolved/i],["سماع الأخطاء",/errors|handled/i],["اختبار التفاعل",/interactions|expected|actual/i],["فحص الموقع",/routes|expected|actual/i],["تتبع الحركة",/movements|positions/i],["اختبار الفيزياء",/physics|tolerance/i],["استرجاع الذاكرة",/memorySnapshots|restored/i],["فحص اللغة",/languageChecks|expected|actual/i],["قياس التوقيت",/timings|budgetMs/i],["اعتماد الجودة",/approved|release-gate/i]],
"staff-6":[["رؤية الطقس",/weather|visibility/i],["تمييز الضوء",/lights|intensity/i],["سماع البيئة",/ambientSounds|audio/i],["قياس الرياح",/wind|speedKph/i],["تحديد المكان",/location|coordinates/i],["إدراك الفصول",/season|progress/i],["حركة المطر والثلج",/precipitation|rate/i],["ذاكرة المناخ",/climateMemoryId/i],["توقيت المؤثرات",/effects|atMs/i],["فحص الجودة",/quality|passed/i]],
"staff-4":[["رؤية التشريح",/skeleton|joints/i],["تمييز الفرو",/furColors|palette/i],["سماع الأصوات",/sounds|audio/i],["وضعيات الجسم",/poses|joints/i],["تحديد الموقع",/location|coordinates/i],["الحركة",/gaits|frames/i],["التوازن",/centerOfMass|supportPolygon/i],["ذاكرة الأنواع",/speciesId|referenceId/i],["التعبير",/expressions|mood/i],["فحص الجودة",/quality|anatomy/i]],
"staff-2":[["رؤية الواجهات",/facade|building/i],["قراءة اللافتات",/sign|text/i],["تمييز الخامات",/material|texture/i],["قياس الأبعاد",/width|depth|height/i],["تحديد الموقع",/latitude|longitude|location/i],["حركة الأبواب",/door|openDegrees|durationMs/i],["الإضاءة",/light|intensity/i],["ذاكرة المباني",/memoryId|memoryVersions/i],["فهم الطلب",/requirements|brief/i],["فحص الجودة",/quality|passed/i]],
"staff-9":[["سماع الأصوات",/audio|wav|pcm/i],["تمييز النغمات",/pitch|tone|frequency/i],["قياس التردد",/sampleRate|frequency|hz/i],["قياس مستوى الصوت",/rms|peak|volume|decibel/i],["تحديد الاتجاه",/stereo|left|right|channel/i],["كشف الضوضاء",/noise|zeroCrossings|noiseScore/i],["مزامنة الصوت",/syncMarks|timestamp|duration/i],["ذاكرة المقاطع",/clipId|memory/i],["فهم الكلام",/transcript|speech|text/i],["فحص الجودة",/quality|clipped|frameAligned/i]],
"staff-7":[["قراءة الخرائط",/coordinates|geojson|map/i],["تحديد الإحداثيات",/lat|lon|latitude|longitude/i],["قياس المسافات",/distance|haversine/i],["إدراك الاتجاهات",/bearing|direction|heading/i],["كشف العوائق",/obstacle|blocked/i],["تتبع المسارات",/route|path|dijkstra/i],["تحليل التضاريس",/terrain|elevation|altitude/i],["ذاكرة المواقع",/knownLocations|location.?memory/i],["فهم التعليمات",/instruction|waypoint/i],["فحص الدقة",/integrity|valid|assert/i]],
"quality-testing":[["رؤية العيوب",/bug|defect|error|failure|issue/gi],["فهم المتطلبات",/requirement|acceptance|expected|must/gi],["اختبار التفاعل",/click|pointer|touch|keyboard|interaction/gi],["اختبار المسارات",/route|navigation|path|flow/gi],["اكتشاف الأخطاء",/throw|catch|error|exception/gi],["قياس الأداء",/performance|benchmark|latency|duration/gi],["اختبار التوافق",/viewport|device|responsive|browser/gi],["إعادة الاختبار",/regression|rerun|repeat|retry/gi],["توثيق الأدلة",/evidence|screenshot|artifact|report/gi],["اعتماد الجودة",/acceptance|rejection|approved|passed/gi]],
"project-security":[["كشف التهديدات",/threat|vulnerab|attack|exploit|injection/gi],["تحليل الصلاحيات",/permission|role|RBAC|RLS|policy/gi],["فحص المدخلات",/validate|sanitize|schema|parse/gi],["حماية الأسرار",/secret|credential|api.?key|private.?key/gi],["مراقبة الشبكة",/fetch\(|https?:|cors|network/gi],["كشف التلاعب",/integrity|checksum|signature|tamper/gi],["تدقيق التغييرات",/git diff|commit|change|audit/gi],["الاستجابة للحوادث",/incident|revoke|rotate|rollback/gi],["الخصوصية",/privacy|redact|personal|sensitive/gi],["التحقق الأمني",/security|scan|assert|verify|test/gi]]
};

function executeSpecialist(agentId,task,input={}){if(!Object.hasOwn(handlers,agentId))throw new TypeError("Unknown specialist executor: "+agentId);if(typeof task!=="string"||!task.trim()||task.length>12000)throw new TypeError("A non-empty task up to 12000 characters is required.");const fs=filesOf(input),output=handlers[agentId](task.trim(),fs,input),existing=new Map(output.senses.map(item=>[item.name,item])),profile=SENSE_PROFILES[agentId],source=join(fs)+"\\n"+task.trim(),senses=profile.map(([name,pattern],index)=>existing.get(name)||metric(name,"matches:"+count(source,pattern),"specialist."+agentId+".sense-"+(index+1),!["backend-services","project-security","quality-testing","library-knowledge"].includes(agentId)));const evidence=output.evidence||{};return Object.freeze({...output,senses,fileCount:fs.length,evidence:Object.freeze({...evidence,method:evidence.method||"deterministic-domain-executor",checks:senses.length,executed:senses.filter(x=>x.executed).length,passed:senses.filter(x=>x.executed&&x.passed!==false).length,failed:senses.filter(x=>x.executed&&x.passed===false).length,sources:unique(senses.map(x=>x.source))})});}
module.exports=Object.freeze({executeSpecialist,listExecutors:()=>Object.keys(handlers)});
