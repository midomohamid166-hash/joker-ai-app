const fs=require("node:fs"),assert=require("node:assert/strict");
const sprite=fs.readFileSync("joker-robot-icons.svg","utf8"),home=fs.readFileSync("home.html","utf8");
const ids=[...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(x=>x[1]);
assert.equal(ids.length,10,"ten distinct robot icon families must exist");
for(const id of ["owl-guardian","holo-ring","folded-cube","plasma-flame","spider-orb","jet-shark","spring-cat"])assert.ok(ids.includes(id),id);
for(const id of ["owl-guardian","holo-ring","folded-cube","plasma-flame","spider-orb","jet-shark","spring-cat"])assert.ok(home.includes("#"+id),"home must use "+id);
assert.match(home,/\.robot-icon\{width:30px;height:30px/);
console.log("PASS: 10 distinct robot SVG families and 7 small-size section icons are wired into home.");
