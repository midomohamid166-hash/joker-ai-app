"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const api=fs.readFileSync(path.join(__dirname,"..","api","chat.js"),"utf8");
test("Joker is the primary builder and avoids unsolicited code or command instructions",()=>{
 assert.match(api,/جوكر هو المساعد الرئيسي بأدواره الكاملة/);
 assert.match(api,/لا تعرض كودًا أو أوامر طرفية أو أوامر Git/);
 assert.match(api,/لا تختلق أوامر تحقق أو رؤوسًا ثابتة أو نتائج اختبار/);
});
test("Mimo is strictly an external-services manager and redirects creation to Joker",()=>{
 const start=api.indexOf("const MIMO_PERSONA");const end=api.indexOf("const PERSONAS",start);const mimo=api.slice(start,end);
 assert.match(mimo,/مديرة الخدمات الخارجية/);assert.match(mimo,/حصريًا/);
 assert.match(mimo,/لا تصنعي ألعابًا أو برامج أو صورًا أو فيديو/);
 assert.match(mimo,/حوّليه إلى جوكر/);
 assert.match(mimo,/لا تعرضي كودًا أو أوامر Git أو أوامر طرفية/);
});
