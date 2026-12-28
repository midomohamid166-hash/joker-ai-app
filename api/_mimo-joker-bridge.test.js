"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {mimoAskJokerForStatus}=require("./_mimo-joker-bridge.js");
test("Mimo asks Joker internally and receives owner-only real scan counts and failed variable reasons",async()=>{
 let verified=0,scanned=0;
 const report={ok:true,owner:true,checkedAt:"2026-12-28T18:00:00.000Z",total:{slots:32,configured:32,missing:0,responsive:21,invalid_or_revoked:3,temporary_limit:5,other_error:3},providers:{groq:{responsive:8,invalid_or_revoked:1,temporary_limit:2,other_error:2,missing:0},gemini:{responsive:10,invalid_or_revoked:1,temporary_limit:2,other_error:2,missing:0},openrouter:{responsive:3,invalid_or_revoked:1,temporary_limit:1,other_error:0,missing:0}},failedKeys:[{envName:"GROQ_API_KEY_2",category:"invalid_or_revoked",reason:"INVALID_OR_REVOKED_CREDENTIAL",provider:"groq"},{envName:"GEMINI_API_KEY_3",category:"temporary_limit",reason:"RATE_LIMIT_OR_QUOTA",provider:"gemini"}],probeScope:"metadata only"};
 const result=await mimoAskJokerForStatus("owner-session-token",{verifyOwner:async token=>{verified++;assert.equal(token,"owner-session-token");return{ok:true,userId:"owner"};},scanOwnerStatus:async()=>{scanned++;return report;}});
 assert.equal(verified,1);assert.equal(scanned,1);assert.equal(result.source,"mimo_to_joker_internal");assert.equal(result.conversation.from,"mimo");assert.equal(result.conversation.to,"joker");assert.equal(result.conversation.authenticatedOwner,true);
 assert.match(result.jokerReply,/21/);assert.match(result.jokerReply,/3/);assert.match(result.jokerReply,/5/);assert.match(result.jokerReply,/GROQ_API_KEY_2/);assert.match(result.jokerReply,/GEMINI_API_KEY_3/);assert.match(result.jokerReply,/2026-12-28T18:00:00/);assert.match(result.jokerReply,/لا يثبت التوليد أو الرصيد/);
 assert.equal(JSON.stringify(result).includes("owner-session-token"),false);
});
test("Mimo bridge refuses non-owner sessions before requesting a scan",async()=>{let scanned=0;const result=await mimoAskJokerForStatus("guest",{verifyOwner:async()=>({ok:false,status:403,code:"OWNER_ONLY"}),scanOwnerStatus:async()=>{scanned++;return{};}});assert.equal(result.ok,false);assert.equal(result.code,"OWNER_ONLY");assert.equal(scanned,0);});
