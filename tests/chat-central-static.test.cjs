const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const chatApi=require("../api/chat.js");
const root=path.resolve(__dirname,"..");
test("chat loads and uses the central understanding, memory, and planning engines",()=>{
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 for(const script of ["joker-understanding.js","joker-planning.js","joker-central-brain.js"])assert.ok(html.includes('<script src="./'+script+'"></script>'),script);
 assert.match(html,/jokerCentralBrain\?\.process\(\{messages/);
 assert.match(html,/centralContext:centralResult\?\.promptContext/);
 assert.match(html,/central_context:typeof centralContext/);
});
test("both original characters are visibly rendered large in every chat view",()=>{
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.match(html,/chat-character-stage/);
 assert.match(html,/src="\.\/wave_01\.webp" alt="جوكر"/);
 assert.match(html,/src="\.\/mimo-original-transparent\.webp" alt="ميمو"/);
 assert.match(html,/feed\.append\(characters\)/);
 assert.match(html,/\.chat-character-stage\{width:min\(100%,620px\)/);
 assert.match(html,/height:clamp\(145px,23vh,210px\)/);
});
test("Joker and Mimo artwork is static and no hidden character layer is used",()=>{
 const html=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.match(html,/id="static-characters"/);
 assert.match(html,/#mimoChip,#mimoChip \*.*animation:none!important/s);
 assert.match(html,/\.chat-character-stage img\{[^}]*animation:none!important/s);
 assert.doesNotMatch(html,/chat-character-stage[^}]*display:\s*none/s);
 assert.doesNotMatch(html,/mimo-original-transparent\.webp[^}]*display:\s*none/s);
});
test("server validates chat and computes central understanding and planning",()=>{
 assert.equal(chatApi.validateChatRequest({messages:[]}),null);
 const parsed=chatApi.validateChatRequest({messages:[{role:"user",content:"خطط لبناء تطبيق"}],central_context:"ذاكرة المشروع: واجهة عربية"});
 assert.ok(parsed);
 assert.ok(parsed.understanding);
 assert.match(parsed.centralContext,/خطة Joker/);
 assert.match(parsed.persona,/ذاكرة المشروع/);
});
test("homepage artwork layer is not hidden by CSS",()=>{
 const html=fs.readFileSync(path.join(root,"home.html"),"utf8");
 assert.match(html,/src="\.\/wave_01\.webp"/);
 assert.match(html,/src="\.\/mimo-original-transparent\.webp"/);
 assert.doesNotMatch(html,/\.mimo-stage \.platform\{display:none\}/);
});
