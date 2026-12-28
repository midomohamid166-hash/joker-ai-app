"use strict";
const { mimoAskJokerForStatus } = require("../lib/mimo-joker-bridge.js");
module.exports=async function(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({ok:false,code:"METHOD_NOT_ALLOWED"});}
 const token=String(req.headers.authorization||"").match(/^Bearer (.+)$/i)?.[1]||"";
 if(!token)return res.status(401).json({ok:false,code:"AUTH_REQUIRED"});
 try{const result=await mimoAskJokerForStatus(token);if(!result.ok)return res.status(result.status).json({ok:false,code:result.code});return res.status(200).json(result);}
 catch(error){return res.status(503).json({ok:false,code:"INTERNAL_STATUS_BRIDGE_FAILED"});}
};
