const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('connection fields are absent from login UI',()=>{
 const s=read('index.html');
 assert.doesNotMatch(s,/id=["']supabase(?:Url|Anon)["']/);
 assert.doesNotMatch(s,/id=["']jokerGuestSignIn["']/);
});
test('store has no anonymous sign in and labels points',()=>{
 const s=read('store.html');
 assert.doesNotMatch(s,/signInAnonymously/);
 assert.match(s,/نقطة/);
 assert.match(s,/سجّل الدخول بحساب دائم/);
});
test('chat has RTL document and LTR code styles',()=>{
 const s=read('chat.html');
 assert.match(s,/<html[^>]*dir="rtl"/);
 assert.match(s,/pre code\{direction:ltr/);
 assert.match(s,/html\[data-theme="light"\] \.composer/);
});
