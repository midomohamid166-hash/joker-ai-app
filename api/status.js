"use strict";
const { verifyOwner } = require("../lib/owner-auth.js");
const { getNamedProviderKeys, getProviderKeyInventory, getDuplicateProviderKeyGroups } = require("../lib/provider-keys.js");
const groups = {
 groq:{prefix:"GROQ_API_KEY",base:true},
 gemini:{prefix:"GEMINI_API_KEY",base:false},
 openrouter:{prefix:"OPENROUTER_API_KEY",base:false}
};
function keysFor(g){return getNamedProviderKeys(g.prefix,undefined,g.base);}
function inventoryFor(g){return getProviderKeyInventory(g.prefix,g.base);}
function lastBook(){try{const books=require("../joker-learning.js").books();const b=books.reduce((a,x)=>Number(x.id)>Number(a?.id||0)?x:null);return b?{id:Number(b.id),title:String(b.title||"")}:null;}catch{return null;}}
function classify(status,error){
 const code=String(error?.code||error?.status||"").toLowerCase();
 const message=String(error?.message||"").toLowerCase();
 if(status>=200&&status<300)return{category:"responsive",reason:"HTTP_SUCCESS"};
 if(status===401)return{category:"invalid_or_revoked",reason:"HTTP_401_INVALID_KEY"};
 if(status===429)return{category:"quota_exhausted",reason:"HTTP_429_RATE_LIMIT_OR_QUOTA"};
 if(status===408||status>=500||!status)return{category:"temporary_failure",reason:status?"HTTP_"+status:"NETWORK_OR_TIMEOUT"};
 if(/invalid_api_key|api_key_invalid|key_invalid|revoked_api_key|invalid api key/.test(code+" "+message))return{category:"invalid_or_revoked",reason:"INVALID_CREDENTIAL_RESPONSE"};
 return{category:"other_error",reason:"HTTP_"+status};
}
async function probe(provider,item){let url,headers;if(provider==="groq"){url="https://api.groq.com/openai/v1/models";headers={Authorization:"Bearer "+item.key};}else if(provider==="gemini"){url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(process.env.GEMINI_MODEL||"gemini-3.5-flash-lite");headers={"x-goog-api-key":item.key};}else{url="https://openrouter.ai/api/v1/key";headers={Authorization:"Bearer "+item.key};}try{const r=await fetch(url,{method:"GET",headers,signal:AbortSignal.timeout(5000)});let body={};try{body=await r.json();}catch{}return{envName:item.name,provider,...classify(r.status,body?.error||body),httpStatus:r.status};}catch{return{envName:item.name,provider,...classify(0,null),httpStatus:null};}}
async function scanOwnerStatus(){
 const pools=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,keysFor(g)]));
 const inventories=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,inventoryFor(g)]));
 const configured=Object.values(pools).reduce((n,a)=>n+a.length,0),variableNames=Object.values(inventories).reduce((n,a)=>n+a.length,0);
 const checks=[];
 for(const [provider,items] of Object.entries(pools))for(const item of items)checks.push(await probe(provider,item));
 const counts={responsive:0,invalid_or_revoked:0,quota_exhausted:0,temporary_failure:0,other_error:0};
 for(const c of checks)counts[c.category]++;
 const providers={};
 for(const [n] of Object.entries(groups)){const own=checks.filter(c=>c.provider===n),c={responsive:0,invalid_or_revoked:0,quota_exhausted:0,temporary_failure:0,other_error:0};for(const x of own)c[x.category]++;providers[n]={configured:pools[n].length,variableNames:inventories[n].length,duplicateValues:inventories[n].length-pools[n].length,...c,unchecked:0,metadataOnly:true};}
 return {ok:true,owner:true,checkedAt:new Date().toISOString(),providers,total:{configured,variableNames,duplicateValues:variableNames-configured,unchecked:0,...counts},failedKeys:checks.filter(c=>c.category!=="responsive").map(({envName,provider,category,reason,httpStatus})=>({envName,provider,category,reason,httpStatus})),probeScope:"Provider metadata/list endpoints only. Gemini metadata success does not verify generation, model access for generation, or remaining quota. No generation request was made.",lastBook:lastBook()};
}
async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 let requestBody=req.body;
 if(typeof requestBody==="string"){try{requestBody=JSON.parse(requestBody);}catch{return res.status(400).json({ok:false,code:"INVALID_JSON"});}}
 if(!["GET","POST"].includes(req.method))return res.status(405).json({ok:false});
 const token=String(req.headers.authorization||"").match(/^Bearer (.+)$/i)?.[1]||"";
 if(req.method==="GET"&&token){const owner=await verifyOwner(token);if(!owner.ok)return res.status(owner.status).json({ok:false,code:owner.code});return res.status(200).json({ok:true,owner:true});}
 const auditRequested=req.method==="POST"&&requestBody?.keyDedupAudit===true;
 if(req.method==="POST"&&!token)return res.status(401).json({ok:false,code:"AUTH_REQUIRED"});
 if(req.method==="POST"){
   const owner=await verifyOwner(token);
   if(!owner.ok)return res.status(owner.status).json({ok:false,code:owner.code});
   if(auditRequested){
     if(process.env.VERCEL_ENV!=="preview"||process.env.ENABLE_KEY_DEDUP_AUDIT!=="true")return res.status(404).json({ok:false,code:"NOT_FOUND"});
     const duplicateGroups=Object.values(groups).flatMap(g=>getDuplicateProviderKeyGroups(g.prefix,g.base));
     return res.status(200).json({ok:true,groups:duplicateGroups});
   }
   return res.status(200).json(await scanOwnerStatus());
 }
 const pools=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,keysFor(g)])),inventories=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,inventoryFor(g)])),configured=Object.values(pools).reduce((n,a)=>n+a.length,0),variableNames=Object.values(inventories).reduce((n,a)=>n+a.length,0),providers={};
 for(const [n] of Object.entries(groups))providers[n]={configured:pools[n].length,variableNames:inventories[n].length,duplicateValues:inventories[n].length-pools[n].length,unchecked:pools[n].length};
 return res.status(200).json({ok:true,server:"responding",owner:false,total:{configured,variableNames,duplicateValues:variableNames-configured,unchecked:configured},providers,lastBook:lastBook()});
}
handler.scanOwnerStatus=scanOwnerStatus;
handler.classify=classify;
module.exports=handler;
