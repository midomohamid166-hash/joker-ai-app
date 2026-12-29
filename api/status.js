"use strict";
const { verifyOwner } = require("../lib/owner-auth.js");
const { getNamedProviderKeys } = require("../lib/provider-keys.js");
const groups = {
 groq:{prefix:"GROQ_API_KEY",count:12,base:true,slots:13},
 gemini:{prefix:"GEMINI_API_KEY",count:15,base:false,slots:15},
 openrouter:{prefix:"OPENROUTER_API_KEY",count:4,base:false,slots:4}
};
function keysFor(g){return getNamedProviderKeys(g.prefix,g.count,g.base);}
function lastBook(){try{const books=require("../joker-learning.js").books();const b=books.reduce((a,x)=>Number(x.id)>Number(a?.id||0)?x:a,null);return b?{id:Number(b.id),title:String(b.title||"")}:null;}catch{return null;}}
function classify(status,error){const code=String(error?.code||error?.status||"").toLowerCase(),message=String(error?.message||"").toLowerCase(),invalid=/invalid_api_key|api_key_invalid|key_invalid|revoked_api_key|api key (?:is )?(?:invalid|revoked)|invalid api key/.test(code+" "+message);if(status>=200&&status<300)return{category:"responsive",reason:"HTTP_SUCCESS"};if(status===429)return{category:"temporary_limit",reason:"RATE_LIMIT_OR_QUOTA"};if(status===401||((status===403)&&invalid)||invalid)return{category:"invalid_or_revoked",reason:"INVALID_OR_REVOKED_CREDENTIAL"};return{category:"other_error",reason:status?"HTTP_"+status:"NETWORK_OR_TIMEOUT"};}
async function probe(provider,item){let url,headers;if(provider==="groq"){url="https://api.groq.com/openai/v1/models";headers={Authorization:"Bearer "+item.key};}else if(provider==="gemini"){url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(process.env.GEMINI_MODEL||"gemini-3.5-flash-lite");headers={"x-goog-api-key":item.key};}else{url="https://openrouter.ai/api/v1/key";headers={Authorization:"Bearer "+item.key};}try{const r=await fetch(url,{method:"GET",headers,signal:AbortSignal.timeout(5000)});let body={};try{body=await r.json();}catch{}return{envName:item.name,provider,...classify(r.status,body?.error||body),httpStatus:r.status};}catch{return{envName:item.name,provider,...classify(0,null),httpStatus:null};}}
async function scanOwnerStatus(){
 const pools=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,keysFor(g)]));
 const configured=Object.values(pools).reduce((n,a)=>n+a.length,0),providers={};
 const checks=await Promise.all(Object.entries(pools).flatMap(([p,items])=>items.map(item=>probe(p,item))));
 const counts={responsive:0,invalid_or_revoked:0,temporary_limit:0,other_error:0};
 for(const c of checks)counts[c.category]++;
 for(const [n,g] of Object.entries(groups)){const own=checks.filter(c=>c.provider===n),c={responsive:0,invalid_or_revoked:0,temporary_limit:0,other_error:0};for(const x of own)c[x.category]++;providers[n]={slots:g.slots,configured:pools[n].length,...c,unchecked:0,missing:g.slots-pools[n].length,metadataOnly:true};}
 return {ok:true,owner:true,checkedAt:new Date().toISOString(),providers,total:{slots:32,configured,unchecked:0,missing:32-configured,...counts},failedKeys:checks.filter(c=>c.category!=="responsive").map(({envName,provider,category,reason,httpStatus})=>({envName,provider,category,reason,httpStatus})),probeScope:"Provider metadata/list endpoints only. Gemini metadata success does not verify generation, model access for generation, or remaining quota. No generation request was made.",lastBook:lastBook()};
}
async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(!["GET","POST"].includes(req.method))return res.status(405).json({ok:false});
 const token=String(req.headers.authorization||"").match(/^Bearer (.+)$/i)?.[1]||"";
 if(req.method==="GET"&&token){const owner=await verifyOwner(token);if(!owner.ok)return res.status(owner.status).json({ok:false,code:owner.code});return res.status(200).json({ok:true,owner:true});}
 const pools=Object.fromEntries(Object.entries(groups).map(([n,g])=>[n,keysFor(g)])),configured=Object.values(pools).reduce((n,a)=>n+a.length,0),providers={};
 for(const [n,g] of Object.entries(groups))providers[n]={slots:g.slots,configured:pools[n].length,unchecked:pools[n].length,missing:g.slots-pools[n].length};
 if(req.method==="POST"){if(!token)return res.status(401).json({ok:false,code:"AUTH_REQUIRED"});const owner=await verifyOwner(token);if(!owner.ok)return res.status(owner.status).json({ok:false,code:owner.code});return res.status(200).json(await scanOwnerStatus());}
 return res.status(200).json({ok:true,server:"responding",owner:false,total:{slots:32,configured,unchecked:configured,missing:32-configured},providers,lastBook:lastBook()});
}
handler.scanOwnerStatus=scanOwnerStatus;
handler.classify=classify;
const controlPlaneHandler = require("../lib/joker-control-plane.js");
const legacyStatusHandler = handler;
async function unifiedStatusHandler(req, res) {
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); req.body = body; } catch {} }
  const token = String(req.headers?.authorization || req.headers?.Authorization || "").match(/^Bearer\s+(.+)$/i)?.[1] || "";
  const wantsControlPlane = (req.method === "GET" && !!token) || (req.method === "POST" && !!token && !!body && (typeof body.section === "string" || body.action === "control_plane"));
  if (wantsControlPlane) return controlPlaneHandler(req, res);
  return legacyStatusHandler(req, res);
}
unifiedStatusHandler.scanOwnerStatus = scanOwnerStatus;
unifiedStatusHandler.classify = classify;
module.exports = unifiedStatusHandler;
