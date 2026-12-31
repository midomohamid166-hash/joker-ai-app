"use strict";
const handlers={
 "cartoon-tts":require("../lib/api-handlers/cartoon-tts.js"),
 runway:require("../lib/api-handlers/runway.js")
};
module.exports=async function mediaRouter(req,res){
 const action=typeof req.query?.action==="string"?req.query.action:new URL(req.url||"/","http://localhost").searchParams.get("action");
 const handler=handlers[action];
 if(!handler)return res.status(404).json({ok:false,error:"Unknown media API route"});
 return handler(req,res);
};
