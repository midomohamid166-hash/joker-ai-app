const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../joker-brain-router.js"),"utf8");
test("local fallback preserves safe cloud provider diagnostics",async()=>{
 const context={Date,Math,Promise,Error,Object};vm.runInNewContext(source,context);
 const router=context.JokerBrainRouter.create({isOnline:()=>true,cloud:async()=>{const e=Error("Groq HTTP 401 [invalid_api_key]");e.status=401;throw e;},local:async()=>({provider:"Joker Local",reply:"رد محلي تجريبي"})});
 const result=await router.generate({messages:[{role:"user",content:"test"}]});
 assert.equal(result.provider,"Joker Local");
 assert.equal(result.result.reply,"رد محلي تجريبي");
 assert.equal(result.cloudError.status,401);
 assert.match(result.cloudError.message,/invalid_api_key/);
});
test("chat page surfaces cloud failure while still showing local fallback reply",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
 assert.match(html,/routed\.cloudError/);
 assert.match(html,/تم الرد محليًا؛ فشل مزود السحابة/);
});

test("server local fallback keeps provider quota error visible in chat status",async()=>{
 const context={Date,Math,Promise,Error,Object};vm.runInNewContext(source,context);
 const router=context.JokerBrainRouter.create({isOnline:()=>true,cloud:async()=>({ok:true,reply:"رد محلي من السيرفر",provider:"Joker Local",fallback:true,diagnostics:{attempts:[{provider:"Groq",status:429,error:{code:"rate_limit_exceeded",message:"requests per day exhausted"}}]}}),local:async()=>{throw Error("should not call second local fallback")}});
 const result=await router.generate({messages:[{role:"user",content:"test"}]});
 assert.equal(result.result.reply,"رد محلي من السيرفر");
 assert.equal(result.cloudError.status,429);
 assert.match(result.cloudError.message,/Groq/);
 assert.match(result.cloudError.message,/rate_limit_exceeded/);
 assert.match(result.cloudError.message,/تم إرجاع إجابة محلية/);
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
