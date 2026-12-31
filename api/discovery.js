"use strict";
const search=require("../lib/api-handlers/discovery-search.js");
module.exports=async function discoveryRouter(req,res){
 const action=typeof req.query?.action==="string"?req.query.action:new URL(req.url||"/","http://localhost").searchParams.get("action");
 if(action!=="search")return res.status(404).json({ok:false,error:"Unknown discovery API route"});
 return search(req,res);
};
