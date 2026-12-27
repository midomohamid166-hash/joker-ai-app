"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {classify,requiredIds,load,loadFromDisk}=require("../joker-program-books");

test("classifies Android application and maps account, offline and notification books",()=>{
 const idea="Android Kotlin app for user accounts, secure login, offline-first data sync and push notifications";
 const kind=classify(idea),ids=requiredIds(idea);
 assert.equal(kind.platform,"android");
 assert.equal(kind.projectType,"android-app");
 for(const id of ["001","016","017","018","019","021","022","072","078","086","105","108","024","090","026","131","150"])assert.ok(ids.includes(id),id);
});

test("classifies a web commerce project and maps store and admin references",()=>{
 const idea="Web e-commerce store with product catalog, shopping cart, checkout, orders, payments and admin RBAC dashboard";
 const kind=classify(idea),ids=requiredIds(idea);
 assert.equal(kind.platform,"web");
 assert.equal(kind.projectType,"web-app");
 assert.deepEqual(kind.features.sort(),["admin","store"]);
 for(const id of ["004","005","006","009","076","077","079","080","086","087","136","074","059","072","131","150"])assert.ok(ids.includes(id),id);
});

test("classifies a backend-only service separately",()=>{
 const kind=classify("Node.js backend REST API server with authentication and RBAC");
 assert.equal(kind.platform,"web");
 assert.equal(kind.projectType,"backend-service");
 for(const feature of ["backend","accounts","admin"])assert.ok(kind.features.includes(feature));
});

test("loads actual local book files and returns headings for each required book",async()=>{
 const idea="Android Kotlin app for account profiles";
 const result=await loadFromDisk(idea);
 assert.equal(result.report.mode,"library");
 assert.equal(result.report.missing.length,0);
 assert.deepEqual(result.report.read,result.report.required);
 assert.equal(result.report.sections.length,result.report.required.length);
 for(const item of result.report.sections)assert.ok(Array.isArray(item.headings),item.id);
});


test("Full-Stack booking app reads book 173 and all required legacy maps, chat and secure-auth references",async()=>{
 const idea="Web Full-Stack booking application with backend API, customer accounts and secure login, service-provider maps and location search, live chat and WebSocket messaging, and an admin dashboard with role permissions";
 const kind=classify(idea),result=await loadFromDisk(idea),ids=result.report.required;
 assert.equal(kind.projectType,"full-stack-app");
 assert.equal(result.report.mode,"library");
 assert.deepEqual(result.report.missing,[]);
 for(const id of ["173","068","085","137","086","108"])assert.ok(ids.includes(id),"required "+id);
 assert.deepEqual(result.report.read,result.report.required);
 for(const id of ["173","068","085","137","086","108"]){
  const section=result.report.sections.find(x=>x.id===id);
  assert.ok(section&&section.headings.length>0,"actual section headings for "+id);
 }
 const arch=result.books.find(x=>x.id==="173").content;
 assert.match(arch,/Maps SDK for Android/);
 assert.match(arch,/Geolocation/);
 assert.match(arch,/Leaflet/);
 assert.match(arch,/Sandbox/);
 assert.match(arch,/WebSocket/);
});
test("book 173 is a required architecture reference for Android and web projects",()=>{
 assert.ok(requiredIds("Android Kotlin application").includes("173"));
 assert.ok(requiredIds("Web application").includes("173"));
});


test("e-commerce store example reads book 174 and legacy payment reference 136 with real sections",async()=>{
 const idea="Web e-commerce store with product catalog, product variants, inventory, shopping cart, checkout, order management, sandbox payment and returns";
 const result=await loadFromDisk(idea),ids=result.report.required;
 assert.equal(result.report.mode,"library");
 assert.deepEqual(result.report.missing,[]);
 assert.ok(ids.includes("173"));
 assert.ok(ids.includes("174"));
 assert.ok(ids.includes("136"),"legacy payment reference 136");
 assert.deepEqual(result.report.read,result.report.required);
 for(const id of ["173","174","136"]){
  const item=result.report.sections.find(x=>x.id===id);
  assert.ok(item&&item.headings.length>0,"section report for "+id);
 }
 const book=result.books.find(x=>x.id==="174").content;
 assert.match(book,/Sandbox/);
 assert.match(book,/idempotency key/);
 assert.match(book,/webhook/);
 assert.match(book,/آخر وحدة/);
 assert.match(book,/charge حقيقي/);
});

test("missing or empty required book blocks app generation",async()=>{
 const result=await load("Web app with admin dashboard",async id=>id==="076"?"  ":"# Available book\n\n## Section A");
 assert.equal(result.report.mode,"blocked");
 assert.deepEqual(result.report.missing,["076"]);
 assert.ok(!result.report.read.includes("076"));
});

test("the program studio requires a complete library report before accepting generated JSON",()=>{
 const html=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
 assert.ok(html.includes("function validProgramBookReport(report)"));
 assert.ok(html.includes("!validProgramBookReport(d?.programBookReport)"));
 assert.ok(html.includes("renderProgramBookReport(d?.programBookReport||null)"));
 assert.ok(html.includes("تقرير مراجع المكتبة"));
});

test("API returns program book reports for every model provider and blocks missing references",()=>{
 const api=fs.readFileSync(path.join(__dirname,"..","api","chat.js"),"utf8");
 assert.ok(api.includes("const bookDescription = typeof body.bookDescription"));
 assert.ok(api.includes("loadFromDisk(bookDescription)"));
 assert.ok(api.includes("programBookReport = loaded.report"));
 assert.ok(api.includes("blockedProgramBooks: programBookReport"));
 assert.ok(api.includes("programBookReport: parsed.programBookReport"));
 assert.ok(api.includes('provider: "Groq"'));
 assert.ok(api.includes('provider: "Gemini"'));
 assert.ok(api.includes('provider: "OpenAI"'));
});
test("report gate rejects missing section headings",()=>{
 const html=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");
 assert.ok(html.includes("section.headings.length>0"));
});
