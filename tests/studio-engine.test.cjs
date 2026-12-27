const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "studio-engine.js"), "utf8");
const sandbox = {};
vm.runInNewContext(source, sandbox, { filename: "studio-engine.js" });
const studio = sandbox.JokerStudio;

test("studio engine exposes its public builder API", () => {
  assert.equal(typeof studio.validate, "function");
  assert.equal(typeof studio.render, "function");
  assert.equal(typeof studio.defaults, "function");
});

test("default app specification passes validation", () => {
  const spec = studio.validate(studio.defaults());
  assert.equal(spec.name, "تطبيقي");
  assert.equal(spec.pages.length, 3);
  assert.equal(spec.fields.length, 2);
});

test("validation rejects empty, duplicate, and oversized page definitions", () => {
  assert.throws(() => studio.validate(null), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: [] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: ["الرئيسية", "الرئيسية"] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: Array(13).fill(0).map((_, i) => "صفحة " + i) }), /مواصفات غير صالحة/);
});

test("validation rejects unsupported, duplicate, and oversized fields", () => {
  const base = studio.defaults();
  assert.throws(() => studio.validate({ ...base, fields: [{ name: "ملف", type: "file" }] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...base, fields: [{ name: "اسم", type: "text" }, { name: "اسم", type: "number" }] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...base, fields: Array(21).fill(0).map((_, i) => ({ name: "حقل " + i, type: "text" })) }), /مواصفات غير صالحة/);
});

test("renderer emits a standalone HTML app with the supplied pages and fields", () => {
  const html = studio.render({
    name: "إدارة المخزون",
    pages: ["الرئيسية", "المخزون", "التقارير"],
    fields: [{ name: "اسم المنتج", type: "text" }, { name: "الكمية", type: "number" }],
    login: false
  });
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /إدارة المخزون/);
  assert.match(html, /المخزون/);
  assert.match(html, /اسم المنتج/);
  assert.match(html, /تصدير CSV/);
});

test("sandboxed previews keep working without granting same-origin access", () => {
  const html = studio.render({
    name: "معاينة آمنة",
    pages: ["الرئيسية", "البيانات"],
    fields: [{ name: "الاسم", type: "text" }],
    login: false
  });
  assert.match(html, /window\.parent!==window/);
  assert.match(html, /بيانات هذه الجلسة مؤقتة/);
  assert.match(html, /صدّر التطبيق لتفعيل الحفظ المحلي الدائم/);
});

test("renderer escapes hostile project names before embedding them in HTML", () => {
  const payload = '<img src=x onerror=alert(1)></script>';
  const html = studio.render({
    name: payload,
    pages: ["الرئيسية"],
    fields: [{ name: payload, type: "text" }],
    login: false
  });
  assert.equal(html.includes("<img src=x onerror=alert(1)>"), false);
  assert.match(html, /&lt;img/);
  assert.match(html, /\\u003cimg/);
});

test("preview uses project-scoped local bridge while export stays standalone", () => {
  const spec = studio.defaults();
  const preview = studio.render(spec, "", "project-123");
  assert.match(preview, /"project-123"/);
  assert.match(preview, /studio-local-request/);
  assert.match(preview, /loadLocal/);
  assert.match(preview, /saveLocal/);
  assert.match(studio.render(spec), /localStorage\.setItem/);
  const cloud = studio.render(spec, "cloud-123");
  assert.match(cloud, /loadRecord/);
  assert.match(cloud, /saveRecord/);
});

test("data management includes portable JSON backup and guarded restore", () => {
  const html = studio.render({
    name: "إدارة العملاء",
    pages: ["الرئيسية", "لوحة التحكم", "العملاء"],
    fields: [{ name: "الاسم", type: "text" }, { name: "البريد", type: "email" }],
    login: false
  });
  assert.match(html, /نسخة JSON/);
  assert.match(html, /استيراد JSON/);
  assert.match(html, /application\/json/);
  assert.match(html, /total>5000/);
  assert.match(html, /Object.entries\(sourcePages\)/);
  assert.match(html, /بيانات أحد الأقسام غير صالحة/);
  assert.match(html, /file.size>5\*1024\*1024/);
  assert.match(html, /هل تريد المتابعة/);
});

test("failed local bridge saves are not reported as successful", () => {
  const html = studio.render(studio.defaults(), "", "project-123");
  assert.ok(html.includes("if(!cloudKey&&!localKey&&window.parent!==window)"));
  assert.match(html, /فشل الحفظ/);
});

test("CSV export has one implementation with formula escaping and a downloadable CSV", () => {
  assert.equal(source.split("function exportCSV").length - 1, 1);
  assert.ok(source.includes("if(/^[=+@"));
  assert.ok(source.includes("s.replace(/"));
  assert.ok(source.includes("records.csv"));
});

test("validation supports practical native fields including checkbox", () => {
  const spec = studio.validate({
    name: "متابعة المهام",
    pages: ["الرئيسية", "المهام"],
    fields: [
      { name: "العنوان", type: "text" },
      { name: "موعد التنفيذ", type: "time" },
      { name: "مكتملة", type: "checkbox" },
      { name: "رابط", type: "url" }
    ],
    login: false
  });
  assert.deepEqual(spec.fields.map(field => field.type), ["text", "time", "checkbox", "url"]);
});

test("generated app renders checkbox state and persists its boolean value", () => {
  const html = studio.render({
    name: "المهام",
    pages: ["الرئيسية", "المهام"],
    fields: [{ name: "مكتملة", type: "checkbox" }],
    login: false
  });
  assert.match(html, /type="checkbox"/);
  assert.match(html, /el\.checked/);
});

test("generated multi-page apps isolate records and retain legacy single-list data", () => {
  const html = studio.render({
    name: "إدارة المتجر",
    pages: ["الرئيسية", "المنتجات", "الطلبات"],
    fields: [{ name: "الاسم", type: "text" }],
    login: false
  });
  assert.match(html, /pageRows=\{\}/);
  assert.match(html, /pageRows\[String\(page\)\]=rows/);
  assert.match(html, /restoreData\(data\)/);
  assert.match(html, /Array\.isArray\(data\)/);
  assert.match(html, /JSON\.stringify\(\{pages:pageRows,rows\}\)/);
  assert.match(html, /Object\.entries\(pageRows\)\.flatMap/);
  assert.match(html, /allRows\.length/);
  assert.match(html, /pages:pageRows/);
  assert.match(html, /Object\.entries\(sourcePages\)/);
  assert.match(html, /beforePages=pageRows/);
});

test("failed record mutations restore both the active rows and page cache", () => {
  const html = studio.render(studio.defaults(), "", "project-123");
  assert.equal((html.match(/rows=before;pageRows\[String\(page\)\]=rows/g) || []).length, 2);
});

test("program studio can return from cloud results to local projects", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "program-studio.html"), "utf8");
  assert.match(page, /id="localList"/);
  assert.match(page, /\$\('localList'\)\.onclick=\(\)=>\{refresh\(\)/);
  assert.match(page, /function refresh\(\)\{let s=\$\('saved'\)/);
});

test("local project duplication copies records independently", () => {
  const vm = require("node:vm");
  const page = fs.readFileSync(path.join(__dirname, "..", "program-studio.html"), "utf8");
  const start = page.indexOf("$('duplicateProject').onclick=");
  const end = page.indexOf("$('removeProject').onclick=", start);
  assert.ok(start >= 0 && end > start);
  const store = new Map([["joker-data-original", '{"pages":{"0":[{"name":"A"}]}}']]);
  const elements = {saved:{value:"original"},duplicateProject:{}};
  let projects = [{id:"original",spec:{name:"Inventory"}}];
  const context = {
    $: id => elements[id],
    list: () => projects,
    newProjectId: () => "copy-test",
    key: "projects",
    localStorage: {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    JokerStudio: {validate: s=>({...s})},
    refresh: ()=>{projects=JSON.parse(store.get("projects"));},
    status: ()=>{}
  };
  vm.runInNewContext(page.slice(start,end),context);
  elements.duplicateProject.onclick();
  const id=elements.saved.value;
  assert.notEqual(id,"original");
  assert.equal(projects.length,2);
  assert.equal(store.get("joker-data-"+id),store.get("joker-data-original"));
  store.set("joker-data-"+id,"changed");
  assert.notEqual(store.get("joker-data-"+id),store.get("joker-data-original"));
});

test("game copy has a distinct name and restores the current identity on failure", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf('$("saveCopy").onclick='),end=page.indexOf('$("deleteSaved").onclick=',start);
  assert.ok(start>=0&&end>start);
  const elements={saveCopy:{},save:{click:()=>{}}};
  const ctx={$:id=>elements[id],currentHtml:"game",currentId:"original",currentName:"Game",projects:()=>[],setStatus:()=>{}};
  require("node:vm").runInNewContext(page.slice(start,end),ctx);
  elements.saveCopy.onclick();
  assert.equal(ctx.currentId,"original");
  assert.equal(ctx.currentName,"Game");
  elements.save.click=()=>{ctx.currentId="new-game";};
  elements.saveCopy.onclick();
  assert.equal(ctx.currentId,"new-game");
  assert.equal(ctx.currentName,"Game - نسخة");
});

test("game generation locks saved-project actions until completion", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("async function build()");
  const end=page.indexOf('$("testGame").onclick=',start);
  assert.ok(start>=0&&end>start);
  const build=page.slice(start,end);
  for(const id of ["open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame"]){
    assert.equal((build.match(new RegExp('"'+id+'"',"g"))||[]).length,1,id);
  }
  assert.match(build,/\$\(id\)\.disabled=true/);
  assert.match(build,/locked\.forEach/);
});

test("program generation locks project actions and restores undo availability", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("const projectActionIds=");
  const end=page.indexOf("function previewWidth",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  for(const id of ["undoEdit","configure","signup","signin","signout","cloudSave","cloudList","localList","saved","open","save","export","backup","backupData","restore","duplicateProject","removeProject"]){
    assert.ok(section.includes("'"+id+"'"),id);
  }
  assert.match(section,/generationBusy=true;const unlock=lockProjectActions\(\)/);
  assert.match(section,/finally\{unlock\(\);generationBusy=false/);
  assert.match(section,/\$\('undoEdit'\)\.disabled=!previousEdit/);
});

test("program action lock restores prior disabled states and enables undo after edit", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("let generationBusy=false;");
  const end=page.indexOf("async function generate(edit)",start);
  assert.ok(start>=0&&end>start);
  const ids=["undoEdit","configure","signup","signin","signout","cloudSave","cloudList","localList","saved","open","save","export","backup","backupData","restore","duplicateProject","removeProject"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:id==="undoEdit"||id==="configure"}]));
  const ctx={$:id=>elements[id],previousEdit:null};
  vm.runInNewContext(page.slice(start,end),ctx);
  const unlock=ctx.lockProjectActions();
  assert.ok(ids.every(id=>elements[id].disabled));
  ctx.previousEdit={spec:{}};
  unlock();
  assert.equal(elements.undoEdit.disabled,false);
  assert.equal(elements.configure.disabled,true);
  assert.ok(ids.filter(id=>id!=="configure").every(id=>!elements[id].disabled));
});

test("game revision locks project actions and releases them in finally", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf('$("reviseGame").onclick=async');
  const end=page.indexOf('$("save").onclick=',start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  const match=section.match(/const locked=\[([^\]]+)\]/);
  assert.ok(match);
  for(const id of ["open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","fullscreen","testGame"]){
    assert.ok(match[1].includes('"'+id+'"'),id);
  }
  assert.match(section,/for\(const id of locked\)\$\(id\)\.disabled=true/);
  assert.match(section,/finally\{locked\.forEach/);
  assert.match(section,/catch\(e\)\{setStatus/);
});

test("game revision restores controls after a failed generation", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("let revising=false;");
  const end=page.indexOf('$("build").onclick=build;',start);
  assert.ok(start>=0&&end>start);
  const ids=["reviseGame","build","revision","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","fullscreen","testGame"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:false,value:"تعديل"}]));
  let reject;
  const pending=new Promise((resolve,fail)=>{reject=fail;});
  const statuses=[];
  const ctx={$:id=>elements[id],currentHtml:"original",currentId:"saved",studioBrain:{generate:()=>pending},setStatus:(...args)=>statuses.push(args)};
  vm.runInNewContext(page.slice(start,end),ctx);
  const running=elements.reviseGame.onclick();
  assert.ok(ids.filter(id=>id!=="revision").every(id=>elements[id].disabled));
  reject(Error("offline"));
  await running;
  assert.ok(ids.every(id=>!elements[id].disabled));
  assert.equal(ctx.currentHtml,"original");
  assert.equal(ctx.currentId,"saved");
  assert.match(statuses.at(-1)[0],/offline/);
});

test("game revision commits a checked result and releases controls", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("let revising=false;");
  const end=page.indexOf('$("build").onclick=build;',start);
  assert.ok(start>=0&&end>start);
  const ids=["reviseGame","build","revision","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","fullscreen","testGame","frame","placeholder","report"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:false,value:"تعديل",hidden:true}]));
  const statuses=[];
  const ctx={$:id=>elements[id],validGameBookReport:r=>!!r&&r.mode==="library"&&Array.isArray(r.required)&&Array.isArray(r.read)&&Array.isArray(r.missing)&&r.missing.length===0&&["033","034","036","039","043"].every(id=>r.required.includes(id)&&r.read.includes(id)),currentHtml:"original",currentId:"saved",studioBrain:{generate:async()=>({result:{reply:"new game",model:"cloud",gameBookReport:{mode:"library",required:["033","034","036","039","043"],read:["033","034","036","039","043"],missing:[]}}})},safeHtml:s=>s,smoke:async()=>({ok:true}),setStatus:(...args)=>statuses.push(args)};
  vm.runInNewContext(page.slice(start,end),ctx);
  await elements.reviseGame.onclick();
  assert.equal(ctx.currentHtml,"new game");
  assert.equal(ctx.currentId,"");
  assert.equal(elements.frame.srcdoc,"new game");
  assert.equal(elements.frame.hidden,false);
  assert.equal(elements.placeholder.hidden,true);
  assert.ok(ids.filter(id=>!["revision","frame","placeholder","report"].includes(id)).every(id=>!elements[id].disabled));
  assert.match(statuses.at(-1)[0],/نسخة معدلة/);
});

test("rejected game revision keeps the original project", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("let revising=false;");
  const end=page.indexOf('$("build").onclick=build;',start);
  assert.ok(start>=0&&end>start);
  const ids=["reviseGame","build","revision","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","fullscreen","testGame","frame","placeholder","report"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:false,value:"تعديل",hidden:true}]));
  const statuses=[];
  const ctx={$:id=>elements[id],validGameBookReport:r=>!!r&&r.mode==="library"&&Array.isArray(r.required)&&Array.isArray(r.read)&&Array.isArray(r.missing)&&r.missing.length===0&&["033","034","036","039","043"].every(id=>r.required.includes(id)&&r.read.includes(id)),currentHtml:"original",currentId:"saved",studioBrain:{generate:async()=>({result:{reply:"candidate",model:"cloud",gameBookReport:{mode:"library",required:["033","034","036","039","043"],read:["033","034","036","039","043"],missing:[]}}})},safeHtml:s=>s,smoke:async()=>({ok:false,reason:"preview failed"}),setStatus:(...args)=>statuses.push(args)};
  vm.runInNewContext(page.slice(start,end),ctx);
  await elements.reviseGame.onclick();
  assert.equal(ctx.currentHtml,"original");
  assert.equal(ctx.currentId,"saved");
  assert.equal(elements.frame.srcdoc,undefined);
  assert.ok(ids.every(id=>!elements[id].disabled));
  assert.match(statuses.at(-1)[0],/preview failed/);
});

test("game revision preserves previously disabled controls on failure", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("let revising=false;"),end=page.indexOf('$("build").onclick=build;',start);
  const ids=["reviseGame","build","revision","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","fullscreen","testGame"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:id==="save"||id==="build",value:"تعديل"}]));
  const ctx={$:id=>elements[id],currentHtml:"original",studioBrain:{generate:async()=>{throw Error("offline");}},setStatus:()=>{}};
  vm.runInNewContext(page.slice(start,end),ctx);
  await elements.reviseGame.onclick();
  assert.equal(elements.save.disabled,true);
  assert.equal(elements.build.disabled,true);
  assert.equal(elements.open.disabled,false);
  assert.equal(ctx.currentHtml,"original");
});

test("program generation restores prior build and modify disabled states", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("async function generate(edit)");
  const end=page.indexOf("function projectExportName",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.match(section,/const buildWasDisabled=\$\('build'\)\.disabled,modifyWasDisabled=\$\('modify'\)\.disabled/);
  assert.match(section,/finally\{unlock\(\);generationBusy=false;\$\('build'\)\.disabled=buildWasDisabled;\$\('modify'\)\.disabled=modifyWasDisabled/);
});

test("cloud save only adopts the project ID after a successful save", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("$('cloudSave').onclick=");
  const end=page.indexOf("$('cloudList').onclick=",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.match(section,/const saveId=/);
  assert.match(section,/recordKey:saveId/);
  assert.ok(section.indexOf("await sb.execute")<section.indexOf("id=saveId"));
  assert.ok(section.indexOf("if(revision!==projectRevision)")<section.indexOf("id=saveId"));
});

test("cloud list ignores results for a changed project", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("$('cloudList').onclick=");
  const end=page.indexOf("const oldOpen=",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.ok(section.indexOf("const revision=projectRevision")<section.indexOf("await sb.request"));
  assert.ok(section.indexOf("if(revision!==projectRevision)")<section.indexOf("s.replaceChildren"));
});

test("successful game revision enables preview controls after restoring locks", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("let revising=false;"),end=page.indexOf('$("build").onclick=build;',start);
  const section=page.slice(start,end);
  assert.match(section,/committed=true/);
  assert.match(section,/if\(committed\)\{\$\("fullscreen"\)\.disabled=false;\$\("testGame"\)\.disabled=false;/);
});

test("game smoke test locks actions and restores prior states", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf('$("testGame").onclick='),end=page.indexOf("let revising=false;",start);
  assert.ok(start>=0&&end>start);
  const ids=["testGame","build","reviseGame","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","report"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:id==="save"}]));
  let finish;
  const ctx={$:id=>elements[id],currentHtml:"game",smoke:()=>new Promise(resolve=>{finish=resolve;}),setStatus:()=>{}};
  vm.runInNewContext(page.slice(start,end),ctx);
  const pending=elements.testGame.onclick();
  assert.ok(ids.filter(id=>id!=="report").every(id=>elements[id].disabled));
  finish({ok:true});
  await pending;
  assert.equal(elements.save.disabled,true);
  assert.ok(ids.filter(id=>id!=="save").every(id=>!elements[id].disabled));
  assert.match(elements.report.textContent,/ناجح/);
});

test("failed game build restores previous preview controls", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("async function build()"),end=page.indexOf('$("testGame").onclick=',start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.ok(section.indexOf("previewPrior=")<section.indexOf('$("fullscreen").disabled=true'));
  assert.match(section,/if\(!built\)previewIds\.forEach/);
  assert.ok(section.indexOf("built=true")>section.indexOf("safeHtml(data.reply)"));
});

test("game save avoids IDs already used in the same millisecond", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf('$("save").onclick='),end=page.indexOf('$("deleteSaved").onclick=',start);
  assert.ok(start>=0&&end>start);
  const elements=Object.fromEntries(["save","saveCopy","idea","genre","camera","scale","visual"].map(id=>[id,{value:"test"}]));
  let stored;
  const ctx={$:id=>elements[id],currentHtml:"game",currentName:"game",currentId:"",KEY:"games",projects:()=>[{id:"game-1",name:"old"}],refresh:()=>{},setStatus:()=>{},document:{querySelectorAll:()=>[]},localStorage:{setItem:(k,v)=>{stored=JSON.parse(v);}},Date:class extends Date{static now(){return 1;}}};
  vm.runInNewContext(page.slice(start,end),ctx);
  elements.save.onclick();
  assert.equal(ctx.currentId,"game-1-1");
  assert.equal(stored.length,2);
  assert.equal(stored[1].id,"game-1");
});

test("program project IDs avoid existing projects and orphaned data", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("function newProjectId()"),end=page.indexOf("function show(",start);
  assert.ok(start>=0&&end>start);
  const ctx={list:()=>[{id:"p-1-i"}],id:"",Date:class extends Date{static now(){return 1;}},Math:{random:()=>0.5},localStorage:{getItem:k=>k==="joker-data-p-1-i-1"?"saved":null}};
  vm.runInNewContext(page.slice(start,end),ctx);
  assert.equal(ctx.newProjectId(),"p-1-i-2");
});

test("generated app serializes writes and unlocks after failure", async () => {
  const engine=fs.readFileSync(path.join(__dirname,"..","studio-engine.js"),"utf8");
  const start=engine.indexOf("async function persist()"),end=engine.indexOf("function draw()",start);
  assert.ok(start>=0&&end>start);
  let reject, calls=0;
  const notice={textContent:""};
  const ctx={writing:false,page:0,pageRows:{},rows:[],localKey:"local",cloudKey:"", $:()=>notice,cloud:()=>{calls++;return new Promise((_,r)=>{reject=r;});}};
  vm.runInNewContext(engine.slice(start,end),ctx);
  const first=ctx.persist();
  assert.equal(ctx.writing,true);
  assert.equal(await ctx.persist(),false);
  assert.equal(calls,1);
  reject(Error("offline"));
  assert.equal(await first,false);
  assert.equal(ctx.writing,false);
  assert.match(notice.textContent,/offline/);
});
test("generated app blocks page changes during writes", () => {
  const engine=fs.readFileSync(path.join(__dirname,"..","studio-engine.js"),"utf8");
  assert.match(engine,/b\.onclick=\(\)=>\{if\(writing\)return;pageRows/);
  assert.match(engine,/\.del'\)\.onclick=async\(\)=>\{if\(writing\)return/);
});

test("dashboard does not navigate to a summary as a data section", () => {
  const engine=fs.readFileSync(path.join(__dirname,"..","studio-engine.js"),"utf8");
  assert.match(engine,/const dataPage=S\.pages\.findIndex/);
  assert.match(engine,/\$\('go'\)\.disabled=dataPage<0/);
  assert.match(engine,/if\(writing\|\|dataPage<0\)return;page=dataPage/);
});

test("record backup import rejects sections outside the project", () => {
  const engine=fs.readFileSync(path.join(__dirname,"..","studio-engine.js"),"utf8");
  assert.ok(engine.includes("Number(pageId)>=S.pages.length"));
  assert.ok(engine.includes("قسم غير موجود في هذا المشروع."));
  const start=engine.indexOf("function importJSON("),end=engine.indexOf("\nload();",start);
  assert.ok(start>=0&&end>start);
  const section=engine.slice(start,end);
  assert.ok(section.indexOf("Number(pageId)>=S.pages.length")<section.indexOf("pageRows=cleanedPages"));
});

test("project restore validates section bounds and record shape before saving", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
  const start=page.indexOf("$('projectFile').onchange="),end=page.indexOf("$('duplicateProject').onclick=",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.ok(section.includes("Number(k)>=next.pages.length"));
  assert.ok(section.includes("v.some(row=>!row||typeof row!=='object'||Array.isArray(row))"));
  assert.ok(section.indexOf("Number(k)>=next.pages.length")<section.indexOf("localStorage.setItem"));
});

test("failed generated game smoke test retains previous game", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("async function build(){"),end=page.indexOf('$("testGame").onclick=',start);
  assert.ok(start>=0&&end>start);
  const elements=Object.fromEntries(["idea","fullscreen","testGame","reviseGame","build","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","report","placeholder","frame","genre","camera","scale","visual"].map(id=>[id,{value:"idea",disabled:false,hidden:false}]));
  const ctx={$:id=>elements[id],validGameBookReport:r=>!!r&&r.mode==="library"&&Array.isArray(r.required)&&Array.isArray(r.read)&&Array.isArray(r.missing)&&r.missing.length===0&&["033","034","036","039","043"].every(id=>r.required.includes(id)&&r.read.includes(id)),currentHtml:"old",currentName:"old name",currentId:"old-id",safeHtml:x=>x,smoke:async()=>({ok:false,reason:"failed"}),studioBrain:{generate:async()=>({result:{reply:"candidate",gameBookReport:{mode:"library",required:["033","034","036","039","043"],read:["033","034","036","039","043"],missing:[]}}})},document:{querySelectorAll:()=>[]},setStatus:()=>{}};
  vm.runInNewContext(page.slice(start,end),ctx);
  await ctx.build();
  assert.equal(ctx.currentHtml,"old");
  assert.equal(ctx.currentName,"old name");
  assert.equal(ctx.currentId,"old-id");
  assert.equal(elements.frame.srcdoc,"old");
  assert.equal(elements.build.disabled,false);
});

test("generated game is committed only after a successful smoke test", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("async function build(){"),end=page.indexOf('$("testGame").onclick=',start);
  const elements=Object.fromEntries(["idea","fullscreen","testGame","reviseGame","build","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","report","placeholder","frame","genre","camera","scale","visual"].map(id=>[id,{value:"idea",disabled:false,hidden:false}]));
  let release,recorded=false;
  const ctx={$:id=>elements[id],validGameBookReport:r=>!!r&&r.mode==="library"&&Array.isArray(r.required)&&Array.isArray(r.read)&&Array.isArray(r.missing)&&r.missing.length===0&&["033","034","036","039","043"].every(id=>r.required.includes(id)&&r.read.includes(id)),currentHtml:"old",currentName:"old",currentId:"old-id",safeHtml:x=>x,smoke:()=>new Promise(r=>{release=r;}),studioBrain:{generate:async()=>({result:{reply:"new game",gameBookReport:{mode:"library",required:["033","034","036","039","043"],read:["033","034","036","039","043"],missing:[]}}})},document:{querySelectorAll:()=>[]},setStatus:()=>{},recordDiscoveryPrototype:()=>{recorded=true;}};
  vm.runInNewContext(page.slice(start,end),ctx);
  const pending=ctx.build();
  await new Promise(r=>setImmediate(r));
  assert.equal(ctx.currentHtml,"old");
  assert.equal(ctx.currentId,"old-id");
  assert.equal(elements.save.disabled,true);
  release({ok:true});
  await pending;
  assert.equal(ctx.currentHtml,"new game");
  assert.equal(ctx.currentId,"");
  assert.equal(elements.frame.srcdoc,"new game");
  assert.equal(elements.save.disabled,false);
  assert.equal(recorded,true);
});

test("game smoke probe is inserted even when HTML omits head", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("function smoke(html)"),end=page.indexOf("async function build()",start);
  assert.ok(start>=0&&end>start);
  const section=page.slice(start,end);
  assert.ok(section.includes("head.test(html)"));
  assert.ok(section.includes("html.replace(/^(\\s*<!doctype[^>]*>)?/i,match=>match+probe)"));
  const probe="<script>probe</script>";
  const head=/<head(?:\s[^>]*)?>/i;
  const inject=html=>head.test(html)?html.replace(head,m=>m+probe):html.replace(/^(\s*<!doctype[^>]*>)?/i,m=>m+probe);
  assert.equal(inject("<!doctype html><main>game</main>"),"<!doctype html>"+probe+"<main>game</main>");
  assert.equal(inject("<html><head></head></html>"),"<html><head>"+probe+"</head></html>");
});

test("game smoke report distinguishes canvas from visible play area", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  assert.ok(page.includes("visible=hasCanvas||"));
  assert.ok(page.includes("canvas:hasCanvas,visible,interactive"));
  assert.ok(page.includes("result.visible?"));
  assert.ok(page.includes("result.canvas?"));
});

test("manual game smoke report shows individual results", async () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf('$("testGame").onclick='),end=page.indexOf("let revising=false;",start);
  const ids=["testGame","build","reviseGame","open","save","saveCopy","export","clear","saved","deleteSaved","backupGame","importGame","report"];
  const elements=Object.fromEntries(ids.map(id=>[id,{disabled:false}]));
  const ctx={$:id=>elements[id],currentHtml:"game",smoke:async()=>({ok:true,visible:true,canvas:false,interactive:true}),setStatus:()=>{}};
  vm.runInNewContext(page.slice(start,end),ctx);
  await elements.testGame.onclick();
  assert.match(elements.report.textContent,/مساحة اللعب: ظاهرة/);
  assert.match(elements.report.textContent,/Canvas: غير مستخدم/);
  assert.match(elements.report.textContent,/التحكم: موجود/);
});

test("game smoke check requires visible surfaces and enabled controls", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const start=page.indexOf("function smoke(html)"),end=page.indexOf("async function build()",start);
  const probe=page.slice(start,end);
  assert.ok(probe.includes("shown(canvas)"));
  assert.ok(probe.includes("shown(e)&&r.width>100"));
  assert.ok(probe.includes("!e.disabled&&shown(e)"));
  assert.ok(probe.includes('c.visibility!=="hidden"'));
});


test("opening or importing a game clears the previous test report", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  const open=page.slice(page.indexOf('$("open").onclick='),page.indexOf('$("export").onclick='));
  const imported=page.slice(page.indexOf('$("gameFile").onchange='),page.indexOf('function recordDiscoveryPrototype'));
  assert.ok(open.includes('$("report").textContent="تم فتح اللعبة.'));
  assert.ok(imported.includes('$("report").textContent="تم استيراد اللعبة.'));
});


test("failed game build explains whether a previous preview remains", () => {
  const page=fs.readFileSync(path.join(__dirname,"..","game-studio.html"),"utf8");
  assert.ok(page.includes('لم تُعتمد النسخة الجديدة.'));
  assert.ok(page.includes('المعاينة السابقة محفوظة.'));
  assert.ok(page.includes('لا توجد معاينة سابقة.'));
});
