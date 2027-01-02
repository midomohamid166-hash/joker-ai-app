"use strict";
const crypto=require("node:crypto");
function digest(value){return crypto.createHash("sha256").update(String(value),"utf8").digest("hex");}
function createSnapshot(files){
 if(!Array.isArray(files)||files.length>1000)throw new TypeError("Integrity snapshot requires at most 1000 files.");
 const entries=files.map(file=>{
  if(!file||typeof file.path!=="string"||typeof file.content!=="string"||file.path.startsWith("/")||file.path.split(/[\\/]/).includes(".."))throw new TypeError("Invalid integrity file entry.");
  return {path:file.path,sha256:digest(file.content)};
 }).sort((a,b)=>a.path.localeCompare(b.path));
 if(new Set(entries.map(x=>x.path)).size!==entries.length)throw new TypeError("Duplicate integrity path.");
 return Object.freeze({algorithm:"sha256",files:Object.freeze(entries)});
}
function verifySnapshot(files,snapshot){
 if(!snapshot||snapshot.algorithm!=="sha256"||!Array.isArray(snapshot.files))throw new TypeError("Invalid integrity snapshot.");
 const current=createSnapshot(files),expected=new Map(snapshot.files.map(x=>[x.path,x.sha256]));
 const actual=new Map(current.files.map(x=>[x.path,x.sha256]));
 const paths=[...new Set([...expected.keys(),...actual.keys()])].sort();
 const changed=paths.filter(path=>expected.get(path)!==actual.get(path));
 return Object.freeze({ok:changed.length===0,checked:paths.length,changed:Object.freeze(changed)});
}
function selfTest(){
 const original=[{path:"src/app.js",content:"module.exports = 1;"}],snapshot=createSnapshot(original);
 const intact=verifySnapshot(original,snapshot),tampered=verifySnapshot([{path:"src/app.js",content:"module.exports = 2;"}],snapshot);
 return Object.freeze({passed:intact.ok&&!tampered.ok&&tampered.changed.includes("src/app.js"),intact:intact.ok,tamperDetected:!tampered.ok,changed:tampered.changed});
}
module.exports=Object.freeze({digest,createSnapshot,verifySnapshot,selfTest});
