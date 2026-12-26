// Browser bridge for owner-authenticated model skill invention and reuse.
(function(root){
 "use strict";
 async function request(action,payload){
  if(!root.JokerSupabase||typeof root.JokerSupabase.execute!=="function")throw Error("Supabase client is not loaded.");
  const auth=await root.JokerSupabase.execute("getAuthContext");
  const response=await fetch("/api/evolution",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...payload,supabaseUrl:auth.url,anonKey:auth.anonKey,accessToken:auth.accessToken})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw Error(data.error||"Evolution request failed (HTTP "+response.status+").");
  return data;
 }
 root.JokerCloudEvolution=Object.freeze({
  invent(task){return request("invent",{task});},
  apply(skillName,task){return request("apply",{skillName,task});}
 });
})(window);
