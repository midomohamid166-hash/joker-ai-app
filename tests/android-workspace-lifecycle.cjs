"use strict";
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const result=executeSpecialist("android-apps","Inspect lifecycle",{files:{
"app/Main.kt":"override fun onCreate() {}\noverride fun onPause() {}",
"app/Other.kt":"override fun onResume() {}",
"app/Plain.kt":"fun hello() {}"
}});
const files=result.artifacts.lifecycleByFile;
assert.deepEqual(files.find(x=>x.file==="app/Main.kt").callbacks,["onCreate","onPause"]);
assert.deepEqual(files.find(x=>x.file==="app/Other.kt").callbacks,["onResume"]);
assert.equal(files.some(x=>x.file==="app/Plain.kt"),false);
console.log("Android lifecycle mapping checks passed");
