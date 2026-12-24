<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#07091d">
<title>Joker AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(circle at top,#25205b,#090c24 45%,#050716);color:#fff;font-family:Arial,sans-serif;min-height:100vh}
.app{max-width:760px;margin:auto;min-height:100vh;display:flex;flex-direction:column;padding:14px;gap:13px}
header,.chat,.composer{border:1px solid #34316e;background:#0b1029;border-radius:20px}
header{display:flex;justify-content:space-between;align-items:center;padding:15px}
.brand{font-size:25px;font-weight:bold}.brand span{color:#c66aff}
.sub,.note{font-size:12px;color:#aeb8df}
.status{font-size:12px;color:#8cf7c2}
.hero{text-align:center;padding:8px}
.bot{width:100px;height:100px;margin:auto;border-radius:50%;display:grid;place-items:center;font-size:55px;background:#20265c;border:2px solid #00d9ff;box-shadow:0 0 25px #00d9ff55;animation:float 3s infinite}
@keyframes float{50%{transform:translateY(-7px)}}
h1{font-size:22px}
.hero p{font-size:13px;color:#aeb8df}
.chat{flex:1;min-height:260px;max-height:52vh;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:12px}
.msg{max-width:90%;padding:12px 14px;border-radius:17px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
.botmsg{align-self:flex-start;background:#171e48;border:1px solid #39417e}
.usermsg{align-self:flex-end;background:linear-gradient(135deg,#075a85,#333078);border:1px solid #00cfff}
.composer{display:flex;gap:8px;padding:9px}
input{min-width:0;flex:1;background:transparent;border:0;outline:0;color:white;font-size:16px;padding:8px}
input::placeholder{color:#8994c1}
button{border:0;border-radius:13px;padding:12px;color:white;background:linear-gradient(135deg,#8b27ef,#4b43ce);font-weight:bold;cursor:pointer}
button:disabled{opacity:.5}
.mic{background:#14285a;border:1px solid #00cfff}
.tools{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tools button{background:#101a3c;border:1px solid #334b88;font-size:12px}
.note{text-align:center;line-height:1.7}
</style>
</head>
<body>
<main class="app">
<header>
<div>
<div class="brand">JOKER <span>AI</span></div>
<div class="sub">ذكاء اصطناعي يساعدك تصنع أفكارك</div>
</div>
<div class="status" id="connection">● جاهز للتجربة</div>
</header>
<section class="hero">
<div class="bot">🤖</div>
<h1>أهلاً بك في Joker AI</h1>
<p>اسأل، تعلّم، واكتب أفكارك — والجوكر يرد عليك.</p>
</section>
<section class="chat" id="chat">
<div class="msg botmsg">أهلاً! أنا جوكر 🤖
اكتب رسالتك وسأحاول مساعدتك.</div>
</section>
<form class="composer" id="form">
<button class="mic" type="button" id="mic">🎙️</button>
<input id="message" autocomplete="off" placeholder="اكتب رسالتك هنا...">
<button id="send" type="submit">إرسال ➤</button>
</form>
<nav class="tools">
<button type="button" id="speak">🔊 قراءة الرد</button>
<button type="button" id="clear">🗑️ مسح المحادثة</button>
<button type="button" id="help">❔ مساعدة</button>
</nav>
<p class="note">يلزم اتصال بالإنترنت لاستخدام الذكاء الاصطناعي.<br>Joker AI — النسخة الجديدة.</p>
</main>
<script>
const API = "https://joker-ai-server-v2.vercel.app/api/chat";
const chat = document.getElementById("chat");
const input = document.getElementById("message");
const send = document.getElementById("send");
const statusText = document.getElementById("connection");
let lastReply = "";
function add(text,who="bot"){
  const el=document.createElement("div");
  el.className="msg "+(who==="user"?"usermsg":"botmsg");
  el.textContent=text;
  chat.appendChild(el);
  chat.scrollTop=chat.scrollHeight;
  return el;
}
async function sendMessage(text){
  text=text.trim();
  if(!text)return;
  add(text,"user");
  input.value="";
  send.disabled=true;
  statusText.textContent="جاري الاتصال...";
  const waiting=add("جوكر يفكر...");
  try{
    const response=await fetch(API,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message:text})
    });
    const data=await response.json();
    waiting.remove();
    if(!response.ok || data.ok===false){
      throw new Error(data.error || "خطأ من السيرفر: "+response.status);
    }
    const reply=data.reply || data.text || data.message;
    if(!reply)throw new Error("السيرفر لم يرسل إجابة.");
    lastReply=String(reply);
    add(lastReply);
    statusText.textContent="● متصل بجوكر";
  }catch(error){
    waiting.remove();
    add("حصلت مشكلة: "+(error.message||"تعذر الاتصال")+"\nتأكد من الإنترنت وحاول مرة أخرى.");
    statusText.textContent="● تعذر الاتصال";
  }
  send.disabled=false;
  input.focus();
}
document.getElementById("form").addEventListener("submit",e=>{
  e.preventDefault();
  sendMessage(input.value);
});
document.getElementById("clear").addEventListener("click",()=>{
  chat.innerHTML="";
  lastReply="";
  add("تم مسح المحادثة. ابدأ بسؤال جديد!");
});
document.getElementById("help").addEventListener("click",()=>{
  add("اكتب سؤالك واضغط إرسال. يمكنك استخدام الميكروفون للإملاء أو قراءة الرد بصوت.");
});
document.getElementById("speak").addEventListener("click",()=>{
  if(!lastReply){add("لا يوجد رد لقراءته بعد.");return;}
  if(!("speechSynthesis" in window)){add("المتصفح لا يدعم قراءة النص.");return;}
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(lastReply);
  utterance.lang="ar-EG";
  speechSynthesis.speak(utterance);
});
document.getElementById("mic").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){add("الإملاء الصوتي غير مدعوم. جرّب Chrome.");return;}
  const rec=new SR();
  rec.lang="ar-EG";
  rec.interimResults=false;
  rec.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};
  rec.onerror=()=>{add("لم أستطع سماع الصوت. اسمح باستخدام الميكروفون.");};
  rec.start();
});
</script>
</body>
</html>
