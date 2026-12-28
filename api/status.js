// Read-only status. Provider probes require an authenticated project owner.
const { verifyOwner } = require("./_owner-auth.js");
const slots = () => Array.from({length:4}, (_,i) => (process.env["GEMINI_API_KEY_"+(i+1)] || (i===0 ? process.env.GEMINI_API_KEY : "") || "").trim());
function lastBook() {
  try {
    const books = require("../joker-learning.js").books();
    const b = books.reduce((a,x) => Number(x.id)>Number(a?.id||0)?x:a,null);
    return b ? {id:Number(b.id), title:String(b.title||"")} : null;
  } catch { return null; }
}
module.exports = async function(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (!["GET","POST"].includes(req.method)) return res.status(405).json({ok:false});
  const keys=slots(), configured=keys.filter(Boolean).length;
  const result={ok:true, server:"responding", gemini:{slots:4,configured,working:null,failed:null,unchecked:configured,missing:4-configured},lastBook:lastBook(),errors:null};
  if(req.method==="POST") {
    const token=String(req.headers.authorization||"").match(/^Bearer (.+)$/i)?.[1];
    if(!token) return res.status(401).json({ok:false,code:"AUTH_REQUIRED"});
    const owner=await verifyOwner(token);
    if(!owner.ok) return res.status(owner.status).json({ok:false,code:owner.code});
    const model=process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const checks=await Promise.all(keys.map(async key=>{
      if(!key) return "missing";
      try {
        const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model),{headers:{"x-goog-api-key":key},signal:AbortSignal.timeout(5000)});
        return response.ok?"working":"failed";
      } catch {return "failed";}
    }));
    result.gemini.working=checks.filter(x=>x==="working").length;
    result.gemini.failed=checks.filter(x=>x==="failed").length;
    result.gemini.unchecked=0;
    result.probe="model metadata only; generation and quota not verified";
  }
  return res.status(200).json(result);
};
