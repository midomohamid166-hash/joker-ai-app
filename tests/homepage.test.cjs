const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../home.html"),"utf8");
test("approved home page uses the single purple-gold identity and static Mimo",()=>{
 assert.match(html,/<html lang="ar" dir="rtl">/);
 assert.match(html,/JOKER AI/);
 assert.match(html,/aria-label="ميمو، روبوت Joker AI الكامل"/);
 assert.match(html,/<img class="mimo-art" src="assets\/images\/mimo-original\.webp"/);
 assert.match(html,/class="platform"/);
 assert.match(html,/object-fit:contain/);
 assert.doesNotMatch(html,/animation:\s*[^;]+|@keyframes/);
 assert.match(html,/ابدأ المحادثة/);
});
test("all six approved feature cards are present and route to real module pages",()=>{
 for(const [label,pathName] of [["صانع البرامج","program-studio.html"],["صانع الألعاب","game-studio.html"],["المتجر","store.html"],["مشاريعي","projects.html"],["الأمان والاختبار","cyber-lab.html"],["صانع الفيديو","video-studio.html"]]){
  assert.ok(html.includes(label),"missing "+label);
  assert.ok(html.includes(pathName),"missing route "+pathName);
 }
});
test("bottom navigation is logical and uses the correct Arabic conversation label",()=>{
 for(const label of ["الرئيسية","المحادثة","مشاريعي","المزيد"])assert.ok(html.includes(label));
 assert.match(html,/data-nav="chat"/);
 assert.match(html,/data-nav="projects"/);
 assert.match(html,/data-nav="more"/);
});

test("root URL opens the approved home and legacy chat query opens updated chat",()=>{
 const index=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
 assert.match(index,/location\.replace\("\.\/home\.html"/);
 assert.match(index,/location\.replace\("\.\/chat\.html"/);
});
