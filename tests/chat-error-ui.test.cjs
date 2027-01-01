const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../joker-brain-router.js"),"utf8");
test("chat never configures a fake local fallback when cloud providers fail",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/local:null/);
 assert.doesNotMatch(html,/تم الرد محليًا؛ فشل مزود السحابة/);
 assert.match(html,/تعذر الاتصال بالمحادثة/);
});
test("brain router rejects server responses that claim to be local fallbacks",async()=>{
 const context={Date,Math,Promise,Error,Object};vm.runInNewContext(source,context);
 const router=context.JokerBrainRouter.create({isOnline:()=>true,cloud:async()=>({ok:true,reply:"إجابة محلية وهمية",provider:"Joker Local",fallback:true,diagnostics:{attempts:[{provider:"Groq",status:429,error:{code:"rate_limit_exceeded"}}]}}),local:null});
 await assert.rejects(router.generate({messages:[{role:"user",content:"test"}]}),error=>error.code==="BRAIN_UNAVAILABLE"&&error.cloudError?.status===429);
});
test("brain router accepts a genuine cloud model fallback",async()=>{
 const context={Date,Math,Promise,Error,Object};vm.runInNewContext(source,context);
 const router=context.JokerBrainRouter.create({isOnline:()=>true,cloud:async()=>({ok:true,reply:"رد Gemini الحقيقي",provider:"Gemini",model:"gemini-flash-lite",fallback:true}),local:null});
 const result=await router.generate({messages:[{role:"user",content:"test"}]});
 assert.equal(result.provider,"Gemini");assert.equal(result.result.reply,"رد Gemini الحقيقي");
});
test("chat reads the selected Joker Learning book file before sending a provider request",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/joker-learning\.js/);
 assert.match(html,/JokerLearning\?\.bookRequest/);
 assert.match(html,/bookRequest\?\.explicit/);
 assert.match(html,/fetch\("\.\/"\+book\.path/);
 assert.match(html,/learning_context/);
});

test("chat health status includes OpenRouter when it is the configured fallback",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/openrouter=!!d\.providers\?\.openrouter/);
 assert.match(html,/OpenRouter مهيّأ كبديل/);
});

test("project requests stay in chat until explicit approval after discussion",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/function isProjectBuildApproval\(text\)/);
 assert.match(html,/state\.settings\.identity==="joker"&&isProjectBuildApproval\(text\)/);
 assert.match(html,/const hasDiscussion=requestIndex>=0&&prior\.slice\(requestIndex\+1\)\.some\(m=>m\.role==="assistant"&&!m\.projectChoices\)/);
 assert.match(html,/الاتفاق والمحادثة السابقة/);
 assert.match(html,/موافقة نهائية: المستخدم وافق صراحة على بدء البناء/);
});

test("project dialogue offers illustrated choices and Arabic free writing before build",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/function renderProjectDialogueChoices\(row\)/);
 for(const title of ["تطبيق أو برنامج","لعبة","متجر رقمي","شات ومجتمع","موقع أو منصة","تعليم وإدارة"])assert.ok(html.includes(title), "missing illustrated choice: "+title);
 assert.match(html,/اكتب فكرتك بالتفصيل بالعربي/);
 assert.match(html,/أو اكتب وصفك بحرية بالعربي/);
 assert.match(html,/promptMessage\.projectChoices=true/);
 assert.match(html,/مش هيبدأ الإنشاء إلا بعد موافقتك الصريحة/);
});
