"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");

test("chat API injects verified book excerpts into the selected specialist prompt",async t=>{
 const oldKey=process.env.GROQ_API_KEY, oldFetch=global.fetch;
 process.env.GROQ_API_KEY="test-groq-key";
 let sent=null;
 global.fetch=async(_url,options)=>{
  sent=JSON.parse(options.body);
  return new Response(JSON.stringify({choices:[{message:{content:"API test response"}}]}),{status:200,headers:{"content-type":"application/json"}});
 };
 t.after(()=>{if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;global.fetch=oldFetch;});
 const handler=require("../api/chat.js");
 const req={method:"POST",body:{messages:[{role:"user",content:"REST GraphQL API contracts backend architecture database transactions idempotency"}]}};
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
 await handler(req,res);
 assert.equal(res.statusCode,200);
 assert.equal(res.headers["X-Joker-Agent"],"program");
 assert.match(sent.messages[0].content,/الكتاب 195/);
 assert.ok(res.body.book_evidence.sources.some(s=>s.bookId===195));
});

test("agent status endpoint reports routing readiness and does not claim live activity",async()=>{
 const handler=require("../api/agent-status.js");
 const req={method:"GET"};
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
 await handler(req,res);
 assert.equal(res.statusCode,200);
 assert.equal(res.body.ok,true);
 assert.equal(res.body.agents.length,13);
 assert.ok(res.body.agents.find(a=>a.id==="joker-manager").routeReady);
 assert.equal(res.body.mode,"availability_not_live_activity");
 assert.deepEqual(res.body.summary.excludedBookIds,[166,167,168,169,170,171,172,173]);
 assert.ok(res.body.agents.find(a=>a.id==="knowledge").routeReady);
 assert.ok(res.body.agents.find(a=>a.id==="image").status==="routing_only_tool_not_connected");
});
