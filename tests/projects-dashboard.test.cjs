const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const page=fs.readFileSync(path.join(__dirname,"../projects.html"),"utf8");
test("projects dashboard reads the two real local project stores",()=>{
 assert.match(page,/joker\.studio\.v2/);
 assert.match(page,/joker\.game\.projects\.v2/);
 assert.match(page,/localStorage\.getItem/);
 assert.match(page,/مشروعات البرامج/);
 assert.match(page,/مشروعات الألعاب/);
});
test("projects dashboard supports opening studios, exporting games and deleting local items",()=>{
 for(const token of ["program-studio.html","game-studio.html?project=","#saved-projects","تصدير HTML","localStorage.setItem","حذف"])assert.ok(page.includes(token),token);
 assert.match(page,/محفوظة محليًا على هذا الجهاز/);
});

test("Joker projects do not link to the deferred design studio",()=>{
 assert.doesNotMatch(page,/design-studio\\.html|design-gallery\\.html|media-studio\\.html|video-studio\\.html|cartoon-studio\\.html/);
});
