(function(root){
  "use strict";
  const VERSION=1;
  function create(options){
    options=options||{};
    let storage=options.storage||null;
    if(!storage){try{storage=root.localStorage;}catch(_){storage=null;}}
    const key=options.key||"joker.local.v1";
    const backupKey=options.backupKey||key+".backup.v1";
    const validate=typeof options.validate==="function"?options.validate:(value=>!!value&&typeof value==="object");
    const parse=(raw)=>{
      if(!raw)return null;
      try{const value=JSON.parse(raw);return validate(value)?value:null;}catch(_){return null;}
    };
    const readBackup=()=>{
      if(!storage)return null;
      try{
        const envelope=JSON.parse(storage.getItem(backupKey)||"null");
        if(!envelope||envelope.version!==VERSION||!validate(envelope.data))return null;
        return {data:envelope.data,savedAt:Number(envelope.savedAt)||null};
      }catch(_){return null;}
    };
    function read(){
      if(!storage)return {data:null,recovered:false,source:"unavailable"};
      try{
        const primary=parse(storage.getItem(key));
        if(primary)return {data:primary,recovered:false,source:"primary"};
      }catch(_){}
      const backup=readBackup();
      return backup?{data:backup.data,recovered:true,source:"backup"}:{data:null,recovered:false,source:"empty"};
    }
    function write(value){
      if(!storage||!validate(value))return false;
      try{
        const current=parse(storage.getItem(key));
        if(current){
          storage.setItem(backupKey,JSON.stringify({version:VERSION,savedAt:Date.now(),data:current}));
        }
        storage.setItem(key,JSON.stringify(value));
        return true;
      }catch(_){return false;}
    }
    function restoreBackup(){
      const backup=readBackup();
      if(!storage||!backup)return null;
      try{storage.setItem(key,JSON.stringify(backup.data));return backup.data;}catch(_){return null;}
    }
    function backupNow(value){
      if(!storage||!validate(value))return false;
      try{storage.setItem(backupKey,JSON.stringify({version:VERSION,savedAt:Date.now(),data:value}));return true;}catch(_){return false;}
    }
    return Object.freeze({read,write,readBackup,restoreBackup,backupNow});
  }
  root.JokerStorage=Object.freeze({create,version:VERSION});
})(globalThis);
