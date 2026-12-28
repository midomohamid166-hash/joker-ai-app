"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
test("owner dashboard requests a live Mimo-to-Joker scan and never seeds example counts",()=>{
 const page=fs.readFileSync(path.join(root,"data-status.html"),"utf8");
 assert.match(page,/fetch\("\.\/api\/mimo-status"/);assert.match(page,/report\.checkedAt/);assert.match(page,/report\.total/);assert.match(page,/clearReport\(\)/);assert.match(page,/لم يُفحص بعد/);assert.match(page,/dataset\.state="error"/);
 assert.doesNotMatch(page,/responsive[^\n]*=\s*\d+/);assert.doesNotMatch(page,/invalid[^\n]*=\s*\d+/);
});
test("owner link stays hidden until server verifies owner; only Mimo intercepts status questions",()=>{
 const home=fs.readFileSync(path.join(root,"home.html"),"utf8"),chat=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.match(home,/if\(r\.ok&&d\.owner===true\)\{if\(link\)\{link\.hidden=false/);
 assert.match(home,/fetch\("\.\/api\/status",\{headers:\{Authorization:"Bearer "\+t\},cache:"no-store"\}\)/);
 assert.match(home,/if\(!t\)return/);
 assert.match(chat,/state\.settings\.identity==="mimo"&&\/\(حالة المفاتيح/);assert.match(chat,/fetch\("\.\/api\/mimo-status"/);
});

test("Mimo tracks local tasks and receives their current context in chat",()=>{
 const tasks=fs.readFileSync(path.join(root,"mimo-tasks.js"),"utf8"),data=fs.readFileSync(path.join(root,"data-status.html"),"utf8"),chat=fs.readFileSync(path.join(root,"chat.html"),"utf8");
 assert.match(tasks,/function add\(/);assert.match(tasks,/function update\(/);assert.match(tasks,/function context\(/);assert.match(tasks,/function handleCommand\(/);
 assert.match(data,/id="mimoTaskForm"/);assert.match(data,/id="mimoTaskList"/);
 assert.match(chat,/JokerMimoTasks\?\.handleCommand\(prompt\)/);assert.match(chat,/taskContext/);
});
