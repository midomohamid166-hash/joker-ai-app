"use strict";
const { verifyOwner } = require("../lib/owner-auth.js");
const { getNamedProviderKeys, getProviderKeyInventory } = require("../lib/provider-keys.js");
const groups = {
 groq:{prefix:"GROQ_API_KEY",base:true},
 gemini:{prefix:"GEMINI_API_KEY",base:false},
 openrouter:{prefix:"OPENROUTER_API_KEY",base:false}
};
function keysFor(g){return getNamedProviderKeys(g.prefix,undefined,g.base);}
function inventoryFor(g){return getProviderKeyInventory(g.prefix,g.base);}
function lastBook(){try{const books=require("../joker-learning.js").books();const b=books.reduce((a,x)=>Number(x.id)>Number(a?.id||0)?x:a,null);return b?{id:Number(b.id),title:String(b.title||"")}:null;}catch{return null;}}
function classify(status,error){
 if(status>=200&&status<300)return{category:"responsive",reason:"HTTP_SUCCESS"};
 if(status===401)return{category:"invalid_or_revoked",reason:"HTTP_401_INVALID_KEY"};
 if(status===403)return{category:"forbidden",reason:"HTTP_403_FORBIDDEN"};
 if(status===429)return{category:"quota_exhausted",reason:"HTTP_429_QUOTA_OR_RATE_LIMIT"};
 if(status===408||status>=500||!status)return{category:"temporary_failure",reason:status?"HTTP_"+status:"NETWORK_OR_TIMEOUT"};
 return{category:"other_error",reason:"HTTP_"+status};
}async function scanOwnerStatus(){
 const pools=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,keysFor(g)]));
 const inventories=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,inventoryFor(g)]));
 const configured=Object.values(pools).reduce((n,a)=>n+a.length,0);
 const variableNames=Object.values(inventories).reduce((n,a)=>n+a.length,0);
 const providers={};
 for(const [n] of Object.entries(groups))providers[n]={configured:pools[n].length,variableNames:inventories[n].length,duplicateValues:inventories[n].length-pools[n].length,unchecked:pools[n].length};

