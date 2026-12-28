"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const page=fs.readFileSync(require.resolve("../data-status.html"),"utf8");
test("system data page displays all three provider pools and the 32-key total",()=>{
 assert.match(page,/مفاتيح الذكاء الاصطناعي — 32 خانة/);
 for(const id of ["groq","gemini","openrouter"]){assert.match(page,new RegExp('id="'+id+'Keys"'));assert.match(page,new RegExp('id="'+id+'Check"'));}
 assert.match(page,/فحص مفاتيح الذكاء الاصطناعي للمالك/);
});
