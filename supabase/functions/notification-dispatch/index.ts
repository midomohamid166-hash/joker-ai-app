import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"METHOD_NOT_ALLOWED"},405);
 const dispatchSecret=Deno.env.get("NOTIFICATION_DISPATCH_SECRET"),auth=req.headers.get("Authorization")||"";
 if(!dispatchSecret||auth!=="Bearer "+dispatchSecret)return json({error:"UNAUTHORIZED"},401);
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),providerUrl=Deno.env.get("PUSH_PROVIDER_URL"),providerToken=Deno.env.get("PUSH_PROVIDER_TOKEN");
 if(!url||!serviceKey||!providerUrl||!providerToken)return json({error:"PUSH_PROVIDER_NOT_CONFIGURED"},503);
 const supabase=createClient(url,serviceKey,{auth:{persistSession:false}});
 const {data:events,error}=await supabase.from("notification_outbox").select("id,owner_id,event_key,title,body,target_path,attempts").in("status",["queued","retry"]).lte("next_attempt_at",new Date().toISOString()).order("created_at").limit(20);
 if(error)return json({error:"OUTBOX_READ_FAILED"},500);
 const results=[];
 for(const event of events||[]){
  const {data:claimed,error:claimError}=await supabase.from("notification_outbox").update({status:"sending",attempts:event.attempts+1}).eq("id",event.id).in("status",["queued","retry"]).select("id").maybeSingle();
  if(claimError||!claimed){results.push({id:event.id,status:"skipped"});continue}
  try{
   const {data:subscriptions,error:subscriptionError}=await supabase.from("push_subscriptions").select("id,subscription").eq("owner_id",event.owner_id).eq("enabled",true);
   if(subscriptionError)throw new Error("PUSH_SUBSCRIPTIONS_READ_FAILED");
   if(!subscriptions||!subscriptions.length){const missing=new Error("NO_ACTIVE_PUSH_SUBSCRIPTIONS");(missing as Error & {retryable?:boolean}).retryable=false;throw missing;}
   for(const subscription of subscriptions){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    let response;try{response=await fetch(providerUrl,{method:"POST",headers:{"Authorization":"Bearer "+providerToken,"Content-Type":"application/json","Idempotency-Key":event.event_key+":"+subscription.id},body:JSON.stringify({eventId:event.id,eventKey:event.event_key,ownerId:event.owner_id,subscription:subscription.subscription,title:event.title,body:event.body,url:event.target_path}),signal:controller.signal})}finally{clearTimeout(timer)}
    if(!response.ok){const failure=new Error("PUSH_PROVIDER_HTTP_"+response.status);(failure as Error & {retryable?:boolean}).retryable=response.status===408||response.status===429||response.status>=500;throw failure;}
   }
   const {error:sentError}=await supabase.from("notification_outbox").update({status:"sent",delivered_at:new Date().toISOString(),last_error:null}).eq("id",event.id);
   if(sentError)throw new Error("OUTBOX_SENT_UPDATE_FAILED");
   results.push({id:event.id,status:"sent"});
  }catch(e){
   const attempts=event.attempts+1,retryable=(e as Error & {retryable?:boolean}).retryable!==false,terminal=!retryable||attempts>=5,delay=Math.min(3600000,30000*Math.pow(2,attempts-1));
   const {error:retryError}=await supabase.from("notification_outbox").update({status:terminal?"failed":"retry",next_attempt_at:new Date(Date.now()+delay).toISOString(),last_error:String(e.message||e).slice(0,300)}).eq("id",event.id);
   results.push({id:event.id,status:retryError?"state_update_failed":terminal?"failed":"retry"});
  }
 }
 return json({processed:results.length,results});
});
