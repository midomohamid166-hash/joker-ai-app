const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");require("../joker-learning.js");const learning=globalThis.JokerLearning;
const samples=[[175,"لوحة الإدارة وصلاحيات المستخدم"],[176,"تطبيق دون اتصال ومزامنة البيانات"],[177,"إشعارات push وتسليم الأحداث"],[178,"تجهيز النشر وCI/CD وRollback"]];
test("Joker Learning routes practical requests to the four completed books",()=>{
 for(const [id,prompt] of samples){const book=learning.bookFor(prompt);assert.ok(book,"book not found for "+id);assert.equal(book.id,id);}
});
test("each linked book file is readable and contains all twelve numbered sections",()=>{
 for(const [id,prompt] of samples){const book=learning.bookFor(prompt);const file=path.join(__dirname,"..",book.path);const body=fs.readFileSync(file,"utf8");assert.equal((body.match(/^### \d+\./gm)||[]).length,12,"section count for "+id);assert.ok(body.includes("## التطبيق العملي"),"practical example missing for "+id);assert.ok(learning.contextFor(prompt).includes(book.title),"context missing title "+id);}
});
