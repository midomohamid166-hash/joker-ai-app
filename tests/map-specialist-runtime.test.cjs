"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {execute,haversine,bearing}=require("../../lib/joker-map-specialist-runtime.js");
const {executeSpecialist}=require("../../lib/joker-specialist-executors.js");

const map={
 nodes:[
  {id:"A",lon:31,lat:30,elevation:10},
  {id:"B",lon:31.1,lat:30,elevation:12},
  {id:"C",lon:31,lat:30.1,elevation:30},
  {id:"D",lon:31.1,lat:30.1,elevation:32}
 ],
 edges:[
  {from:"A",to:"B",distanceKm:1},
  {from:"B",to:"D",distanceKm:1},
  {from:"A",to:"C",distanceKm:1.2},
  {from:"C",to:"D",distanceKm:1.2}
 ],
 blockedEdges:["A-B"],start:"A",goal:"D"
};

test("executes ten map senses and finds the shortest available route around a blocked edge",()=>{
 const result=execute("route from A to D",[],{map,start:"A",goal:"D",knownLocations:[{id:"C"}],instructions:["A","C","D"]});
 assert.equal(result.agentId,"staff-7");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed));
 assert.deepEqual(result.artifacts.route,["A","C","D"]);
 assert.equal(result.artifacts.distanceKm,2.4);
 assert.equal(result.artifacts.memoryMatches[0],"C");
 assert.equal(result.artifacts.instructionMatch,true);
 assert.equal(result.artifacts.invalidEdges,0);
});

test("calculates geographic distances and bearings from coordinates",()=>{
 const north={lon:31,lat:30},east={lon:31.1,lat:30};
 assert.ok(haversine(north,east)>9&&haversine(north,east)<10);
 assert.ok(bearing(north,{lon:31,lat:30.1})<1);
 assert.ok(bearing(north,east)>89&&bearing(north,east)<91);
});

test("reports unreachable routes and rejects invalid coordinates and node identifiers",()=>{
 const blocked={...map,blockedEdges:["A-B","A-C"]};
 const result=execute("route",[],{map:blocked,start:"A",goal:"D"});
 assert.deepEqual(result.artifacts.route,[]);
 assert.equal(result.senses.find(s=>s.name==="فحص الدقة").passed,false);
 assert.throws(()=>execute("bad",[],{map:{...map,nodes:[...map.nodes,{id:"X",lon:181,lat:30}]},start:"A",goal:"D"}),/coordinates/);
 assert.throws(()=>execute("bad",[],{map:{...map,nodes:[...map.nodes,{id:"A",lon:31,lat:30}]},start:"A",goal:"D"}),/unique/);
});

test("rejects invalid edges in the quality gate and integrates with the staff-7 executor",()=>{
 const result=execute("map integrity",[],{map:{...map,edges:[...map.edges,{from:"A",to:"MISSING"}]},start:"A",goal:"D"});
 assert.equal(result.artifacts.invalidEdges,1);
 assert.equal(result.senses.find(s=>s.name==="فحص الدقة").passed,false);
 const integrated=executeSpecialist("staff-7","حلل الخريطة",{map,start:"A",goal:"D"});
 assert.equal(integrated.agentId,"staff-7");
 assert.equal(integrated.senses.length,10);
 assert.deepEqual(integrated.artifacts.route,["A","C","D"]);
});
