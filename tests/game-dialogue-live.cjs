const fs=require('fs'),vm=require('vm'),assert=require('assert');
(async()=>{
if(!process.env.GROQ_API_KEY)throw Error('GROQ_API_KEY is not configured in GitHub Actions secrets; live test not run.');
const html=fs.readFileSync('game-studio.html','utf8');
const code=html.slice(html.indexOf('const dialogue=[]'),html.indexOf('const KEY="joker.game.projects.v2"'));
const els={};function el(id){return els[id]??={value:'',hidden:true,disabled:true,children:[],style:{},append(p){this.children.push(p)},replaceChildren(){this.children=[]}}}
const model='openai/gpt-oss-20b';let calls=0;
const ctx={$:el,document:{createElement:()=>({style:{}})},fetch:async(_,opts)=>{
const body=JSON.parse(opts.body);
const res=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model,messages:body.messages,temperature:0.2,max_completion_tokens:2048})});
const data=await res.json();if(!res.ok)throw Error('Groq HTTP '+res.status);calls++;console.log('Provider: Groq; model: '+data.model);return {ok:true,json:async()=>({reply:data.choices[0].message.content})};
}};
vm.runInNewContext(code,ctx);
async function send(t){el('idea').value=t;await el('sendIdea').onclick();}
function log(){return el('gameDialogue').children.map(x=>x.textContent).join('\\n')}
await send('عايز لعبة عربية بتجري في الشارع وبتتفادى العربيات اللي قدامها');
assert(el('build').disabled);
await send('الهدف توصل لنهاية الطريق، البطل سائق، ثلاث مراحل، صعوبة متوسطة، ألوان زرقاء، تحكم بالموبايل');
console.log(log());console.log('SUMMARY: '+el('gameSummary').textContent);
assert(!el('approveIdea').hidden,'summary not ready');assert(el('build').disabled);
await send('عدّل');assert(el('build').disabled);
await send('خلي المراحل خمس بدل ثلاث');console.log(log());console.log('REVISED SUMMARY: '+el('gameSummary').textContent);
assert(!el('approveIdea').hidden,'revised summary not ready');assert(el('build').disabled);
el('approveIdea').onclick();assert(!el('build').disabled);console.log('PASS approval gate; calls='+calls);
})().catch(e=>{console.error(e.message);process.exitCode=1});
