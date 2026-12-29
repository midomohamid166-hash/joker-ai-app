"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const page=fs.readFileSync(path.join(root,"data-status.html"),"utf8");
const status=fs.readFileSync(path.join(root,"api","status.js"),"utf8");

test("system data page keeps provider diagnostics hidden until owner verification and renders live counts",()=>{
 assert.match(page,/id="ownerPanel" hidden/);
 assert.match(page,/id="publicPanel"/);
 for(const id of ["total","responsive","invalid","limited","other","missing","providers","failed"])assert.ok(page.includes('id="'+id+'"'),"missing live report field: "+id);
 assert.match(page,/id="total">—<\/b>/);
 assert.match(page,/fetch\("\.\/api\/mimo-status"/);
 assert.match(page,/Authorization:"Bearer "\+t/);
 assert.match(page,/const labels=\{groq:"Groq",gemini:"Gemini",openrouter:"OpenRouter"\}/);
 assert.match(page,/لن تظهر أعداد قبل نجاح فحص فعلي/);
 assert.doesNotMatch(page,/process\.env|GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY/);
});

test("owner status endpoint discovers keys dynamically and separates duplicate values",()=>{
 assert.match(status,/getNamedProviderKeys/);
 assert.match(status,/getProviderKeyInventory/);
 assert.match(status,/HTTP_401_INVALID_KEY/);
 assert.match(status,/HTTP_403_FORBIDDEN/);
 assert.match(status,/HTTP_429_QUOTA_OR_RATE_LIMIT/);
 assert.match(status,/temporary_failure/);
 assert.doesNotMatch(status,/count:12|count:15|count:4|slots:32|slots:13|slots:15|slots:4/);
 assert.match(status,/Provider metadata\/list endpoints only/);
});
