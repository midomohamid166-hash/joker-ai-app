"use strict";
const CACHE_NAME="joker-shell-v1";
const CORE_FILES=[
  "/","/index.html","/chat.html","/joker-brain-router.js","/joker-local-brain.js",
  "/joker-memory.js","/joker-skills.js","/joker-learning.js",
  "/mimo-chat-state.js","/dev-workbench.js","/supabase/client.js"
];
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await Promise.all(CORE_FILES.map(async path=>{
      try{
        const response=await fetch(path,{cache:"reload"});
        if(response.ok)await cache.put(path,response);
      }catch(_){}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith("joker-shell-")&&name!==CACHE_NAME).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==="navigate"){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response&&response.ok){
          const cache=await caches.open(CACHE_NAME);
          await cache.put(url.origin+url.pathname,response.clone());
        }
        return response;
      }catch(_){
        const cache=await caches.open(CACHE_NAME);
        return await cache.match(url.origin+url.pathname,{ignoreSearch:true})||
          await cache.match("/index.html")||
          new Response("Joker is offline. Reconnect once to cache the app shell.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const cached=await cache.match(request);
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response&&response.ok&&response.type==="basic")await cache.put(request,response.clone());
      return response;
    }catch(_){
      return cached||new Response("",{status:504});
    }
  })());
});
