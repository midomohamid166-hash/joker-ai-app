const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("Android audit provides source locations, not device execution",()=>{
 const out=executeSpecialist("android-apps","Review Android UI",{files:{"MainActivity.kt":"fun onCreate() {}\nval list = LazyColumn {}\nval store = DataStore\n","index.html":"<button>Go</button>\n<div ontouchstart='go()'></div>"}});
 assert.equal(out.artifacts.executionMode,"static-inspection-only");
 assert.deepEqual(out.artifacts.evidenceLocations.lifecycle,[{file:"MainActivity.kt",line:1}]);
 assert.deepEqual(out.artifacts.evidenceLocations.storage,[{file:"MainActivity.kt",line:3}]);
 assert.equal(out.artifacts.evidenceLocations.ui.length,1);
 assert.equal(out.artifacts.evidenceLocations.touch.length,1);
});
