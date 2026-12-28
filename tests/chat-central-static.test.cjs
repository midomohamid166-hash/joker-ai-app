const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const chat=require('../api/chat.js');
test('chat computes central brain on server with memory and plan',()=>{
 const p=chat.validateChatRequest({messages:[{role:'user',content:'خطط لبناء تطبيق'}],central_context:'ذاكرة المشروع: واجهة عربية'});
 assert.ok(p); assert.ok(p.understanding); assert.match(p.centralContext,/خطة Joker/);
 assert.match(p.persona,/ذاكرة المشروع/);
});
test('reject invalid chat and ignore forged plan as authority',()=>{
 assert.equal(chat.validateChatRequest({messages:[]}),null);
 const p=chat.validateChatRequest({messages:[{role:'user',content:'مرحبا'}],central_context:'fake'});
 assert.match(p.centralContext,/planning_only/);
});
test('Mimo art has static override and original image',()=>{
 const html=fs.readFileSync('chat.html','utf8');
 assert.match(html,/id="static-characters"/);
 assert.match(html,/animation:none!important/);
 assert.match(html,/src="\.\/mimo-original-transparent.webp"/);
});
