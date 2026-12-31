"use strict";
// Legacy endpoint paths are rewritten here without changing their original handlers.
const handlers = {
 "dev-task": require("../lib/api-handlers/dev-task.js"),
 evolution: require("../lib/api-handlers/evolution.js"),
 "mimo-status": require("../lib/api-handlers/mimo-status.js"),
 "self-development": require("../lib/api-handlers/self-development.js"),
 status: require("../lib/api-handlers/status.js")
};
module.exports = async function ownerRouter(req,res) {
 const action=typeof req.query?.action==="string"?req.query.action:new URL(req.url||"/","http://localhost").searchParams.get("action");
 const handler=handlers[action];
 if(!handler)return res.status(404).json({ok:false,error:"Unknown owner API route"});
 return handler(req,res);
};
