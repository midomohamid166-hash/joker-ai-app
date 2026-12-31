"use strict";
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({ok:false,error:"Method not allowed"});}
 return res.status(200).json({
  ok:true,
  branch:process.env.VERCEL_GIT_COMMIT_REF||null,
  commit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.GITHUB_SHA||null
 });
};
