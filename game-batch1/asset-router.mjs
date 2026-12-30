// Preview routing core. Register only verified, license-cleared providers.
export class AssetRouter {
  constructor({vault,providers=[],emergency,validate,now=()=>Date.now(),timeoutMs=15000}) {
    Object.assign(this,{vault,providers,emergency,validate,now,timeoutMs});
    this.events=[]; this.queue=[]; this.primaryLocked=false;
  }
  lockPrimary(value){this.primaryLocked=!!value;}
  record(event){this.events.push({at:new Date(this.now()).toISOString(),...event});}
  defer(spec){const key=JSON.stringify(spec);if(!this.queue.some(x=>x.key===key))this.queue.push({key,spec});}
  async request(spec){
    const start=this.now();
    const accept=async a=>!!a && !!a.license && !!(await this.validate(a,spec));
    const cached=await this.vault.get(spec);
    if(await accept(cached)){this.record({source:'vault',ok:true,ms:this.now()-start});return cached;}
    for(let i=0;i<this.providers.length;i++){
      const p=this.providers[i],t=this.now();
      if(i===0&&this.primaryLocked){this.record({source:p.name,ok:false,simulated:true,status:429});continue;}
      const controller=new AbortController();let timer;
      try{
        const a=await Promise.race([p.generate(spec,controller.signal),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('timeout'));},this.timeoutMs);})]);
        if(!await accept(a))throw new Error('quality or license rejected');
        await this.vault.put(spec,a);this.record({source:p.name,ok:true,ms:this.now()-t});
        if(i>0)this.defer(spec);return a;
      }catch(e){this.record({source:p.name,ok:false,ms:this.now()-t,status:e.status??null,error:String(e.message||e)});}
      finally{clearTimeout(timer);}
    }
    const a=await this.emergency.get(spec);
    if(!await accept(a))throw new Error('No verified asset available');
    this.defer(spec);this.record({source:'emergency',ok:true,ms:this.now()-start});return a;
  }
  report(){return {events:this.events,queued:this.queue.length,primaryLocked:this.primaryLocked};}
}
