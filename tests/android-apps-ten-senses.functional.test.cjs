"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const run=files=>executeSpecialist("android-apps","طور تطبيق أندرويد واختبره",{files});

test("sense 1 — discovers real Android UI files and controls",()=>{
 const out=run({"app/src/main/res/layout/main.xml":"<LinearLayout><Button/><EditText/></LinearLayout>"});
 assert.deepEqual(out.artifacts.uiFiles,["app/src/main/res/layout/main.xml"]);
 assert.equal(out.artifacts.uiElements,2);
});
test("sense 2 — detects actual touch event handlers",()=>{
 const out=run({"app/src/MainActivity.kt":"view.setOnTouchListener { _, event -> true }; window.addEventListener('pointerdown', handler);"});
 assert.ok(out.artifacts.touchEvents.includes("ontouchlistener"));
 assert.ok(out.artifacts.touchEvents.includes("pointerdown"));
});
test("sense 3 — extracts navigation destinations from links and navigation calls",()=>{
 const out=run({"app/src/main/MainActivity.kt":"navController.navigate(\"profile\")","app/src/main/res/layout/home.html":"<a href=\"settings\">Settings</a>"});
 assert.deepEqual(out.artifacts.navigationTargets.map(x=>x.target).sort(),["profile","settings"]);
});
test("sense 4 — checks responsive and device compatibility indicators",()=>{
 const compatible=run({"app/src/main/res/layout/main.html":"<meta name=\"viewport\" content=\"width=device-width\"><style>@media(max-width:600px){}</style>"});
 const fixed=run({"app/src/main/res/layout/main.html":"<div>fixed</div>"});
 assert.equal(compatible.artifacts.compatibility.viewport,true);
 assert.equal(compatible.artifacts.compatibility.responsive,1);
 assert.equal(fixed.artifacts.compatibility.viewport,false);
});
test("sense 5 — detects actual Android and Compose lifecycle callbacks",()=>{
 const out=run({"app/src/MainActivity.kt":"override fun onCreate(){}\noverride fun onResume(){}\noverride fun onDestroy(){}"});
 assert.deepEqual(out.artifacts.lifecycleNames.sort(),["onCreate","onDestroy","onResume"]);
});
test("sense 6 — identifies concrete local storage implementations",()=>{
 const out=run({"app/src/Data.kt":"class AppDb: RoomDatabase()\nval prefs=SharedPreferences"});
 assert.deepEqual(out.artifacts.storageApis.sort(),["RoomDatabase","SharedPreferences"]);
});
test("sense 7 — identifies concrete network clients and request APIs",()=>{
 const out=run({"app/src/Api.kt":"val client=OkHttpClient()\nval service=Retrofit.Builder()","app/src/web.js":"fetch('/api/data')"});
 assert.deepEqual(out.artifacts.networkApis.sort(),["OkHttpClient","Retrofit","fetch("]);
});
test("sense 8 — extracts declared Android permissions from manifest and source",()=>{
 const out=run({"app/src/main/AndroidManifest.xml":"<manifest><uses-permission android:name=\"android.permission.CAMERA\"/><uses-permission android:name=\"android.permission.INTERNET\"/></manifest>"});
 assert.equal(out.artifacts.permissions.length,2);
 assert.ok(out.artifacts.permissions.some(x=>x.includes("CAMERA")));
});
test("sense 9 — detects actual performance techniques in the project",()=>{
 const out=run({"app/src/Main.kt":"RecyclerView(); requestAnimationFrame(draw); debounce(query)"});
 assert.deepEqual(out.artifacts.performanceMarkers.sort(),["RecyclerView","debounce(","requestAnimationFrame"]);
});
test("sense 10 — finds Android test files and assertion operations",()=>{
 const out=run({"app/src/androidTest/MainTest.kt":"assertEquals(2, add(1,1)); assertTrue(true)"});
 assert.deepEqual(out.artifacts.testFiles,["app/src/androidTest/MainTest.kt"]);
 assert.equal(out.artifacts.assertions,2);
});

test("registry records ten reviewed Android senses with two compound task traces",()=>{
 require("../joker-sensory-registry.js");
 const agent=globalThis.JokerSensoryRegistry.getAgent("android-apps");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(sense=>sense.status==="verified"&&sense.evidence.includes("53141774976")&&sense.evidence.includes("two Android compound tasks")));
});
