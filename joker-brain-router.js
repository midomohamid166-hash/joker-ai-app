(function(root,factory){
  "use strict";
  const api=factory();
  root.JokerBrainRouter=api;
  if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis,function(){
  "use strict";
  function create(options){
    options=options||{};
    const cloud=typeof options.cloud==="function"?options.cloud:null;
    const local=typeof options.local==="function"?options.local:null;
    const online=typeof options.isOnline==="function"?options.isOnline:()=>true;
    const now=typeof options.now==="function"?options.now:()=>Date.now();
    const cooldownMs=Math.max(1000,Number(options.cooldownMs)||15000);
    let cloudBlockedUntil=0;
    let wasOnline=!!online();
    let lastRoute={provider:"none",reason:"not_started",at:0};
    function status(){
      return Object.freeze({online:!!online(),cloudAvailable:!!cloud&&now()>=cloudBlockedUntil,cloudBlockedUntil,localAvailable:!!local,lastRoute:{...lastRoute}});
    }
    async function generate(input){
      input=input||{};
      const messages=Array.isArray(input.messages)?input.messages:[];
      const image=messages.some(m=>!!(m&&m.image));
      const onlineNow=!!online();
      if(onlineNow&&!wasOnline)cloudBlockedUntil=0;
      wasOnline=onlineNow;
      let cloudError=null,localError=null;
      if(local&&typeof local.canAnswer==="function"&&local.canAnswer(input)){
        const result=await local({...input,task:input.task||(image?"vision":"general")});
        const normalized=typeof result==="string"?{reply:result}:result;
        if(normalized&&(typeof normalized.reply==="string"&&normalized.reply.trim()||typeof normalized.text==="string"&&normalized.text.trim())){
          lastRoute={provider:normalized.provider||"Joker Local",reason:"offline_knowledge_first",at:now()};
          return {provider:normalized.provider||"Joker Local",model:normalized.model||"offline-knowledge",result:normalized,cloudError:null};
        }
      }
      if(onlineNow&&cloud&&now()>=cloudBlockedUntil){
        try{
          const result=await cloud({...input,task:input.task||(image?"vision":"general")});
          if(!result||(!(typeof result.reply==="string"&&result.reply.trim())&&!(typeof result.text==="string"&&result.text.trim())))throw new Error("Cloud provider returned an empty response");
          if(result.fallback){
            const cloudProvider=String(result.provider||"").trim().toLowerCase();
            if(["groq","gemini","openrouter"].includes(cloudProvider) || (cloudProvider==="ollama local" && result.local===true)){
              cloudBlockedUntil=0;
              lastRoute={provider:result.provider,reason:cloudProvider==="ollama local"?"server_local_fallback":"cloud_provider_fallback",at:now()};
              return {provider:result.provider,model:result.model||null,result};
            }
            const attempts=Array.isArray(result.diagnostics?.attempts)?result.diagnostics.attempts:[];
            const detail=attempts.map(item=>`${item.provider||"Provider"} ${item.status||"ERROR"}${item.error?.code?" ["+item.error.code+"]":""}${item.error?.message?" — "+item.error.message:""}`).join(" | ");
            const message=result.diagnostics?.notice||("تعذر الحصول على رد من مزودي الذكاء الاصطناعي الحقيقيين."+(detail?" "+detail:""));
            const failure=new Error(message);
            failure.status=attempts.some(item=>Number(item.status)===429)?429:503;
            failure.debug={reason:"AI_PROVIDERS_UNAVAILABLE",providers:attempts.map(item=>({provider:item.provider,status:item.status}))};
            throw failure;
          }
          cloudBlockedUntil=0;
          lastRoute={provider:result.provider||"cloud",reason:"cloud_success",at:now()};
          return {provider:result.provider||"cloud",model:result.model||null,result};
        }catch(error){
          if(error?.name==="AbortError"||error?.code==="ABORT_ERR"){
            lastRoute={provider:"none",reason:"user_cancelled",at:now()};
            throw error;
          }
          cloudError=error instanceof Error?error:new Error(String(error));
          // A rejected request is not a provider outage. Do not replace it with an unrelated local answer.
          if([400,413,422].includes(cloudError.status)){
            const reason=cloudError.debug?.reason;
            const reply=reason==="BOOK_NOT_AVAILABLE"?"الكتاب المطلوب غير متاح في مكتبة جوكر الحالية.":"تعذر معالجة الطلب. راجع الرسالة وحاول مرة أخرى.";
            lastRoute={provider:"Joker Server",reason:"request_rejected",at:now()};
            return {provider:"Joker Server",model:"request-rejected",result:{reply,provider:"Joker Server",fallback:false,code:reason||"INVALID_FIELD"}};
          }
          cloudBlockedUntil=now()+cooldownMs;
        }
      }
      if(local){
        try{
          const result=await local({...input,task:input.task||(image?"vision":"general"),cloudError:cloudError?{message:cloudError.message,status:Number.isInteger(cloudError.status)?cloudError.status:0,debug:cloudError.debug||null}:null});
          const normalized=typeof result==="string"?{reply:result}:result;
          if(!normalized||(!(typeof normalized.reply==="string"&&normalized.reply.trim())&&!(typeof normalized.text==="string"&&normalized.text.trim())))throw new Error("Local model returned an empty response");
          lastRoute={provider:normalized.provider||"Local",reason:onlineNow?"cloud_fallback":"offline_local",at:now()};
          return {provider:normalized.provider||"Local",model:normalized.model||"on-device",result:normalized,cloudError:cloudError?{message:cloudError.message,status:Number.isInteger(cloudError.status)?cloudError.status:0,debug:cloudError.debug||null}:null};
        }catch(error){localError=error instanceof Error?error:new Error(String(error));}
      }
      const reason=!onlineNow?"Internet is unavailable":cloudError?cloudError.message:"No cloud provider is configured";
      const localReason=localError?localError.message:"Local model is not installed or ready";
      lastRoute={provider:"none",reason:"all_routes_failed",at:now()};
      const failure=new Error(reason+"; "+localReason);
      failure.code="BRAIN_UNAVAILABLE";
      failure.cloudError=cloudError;
      failure.localError=localError;
      throw failure;
    }
    return Object.freeze({generate,status});
  }
  return Object.freeze({create});
});
