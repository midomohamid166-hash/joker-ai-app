"use strict";
const CACHE_NAME="joker-shell-v3";
const CORE_FILES=[
  "/","/index.html","/chat.html","/joker-brain-router.js","/joker-local-brain.js",
  "/joker-memory.js","/joker-skills.js","/joker-learning.js",
  "/mimo-chat-state.js","/dev-workbench.js","/supabase/client.js","/joker-offline-sync.js","/offline-sync-lab.html","/joker-notification-delivery.js","/notifications.html"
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
self.addEventListener("push",event=>{
  let data={};try{data=event.data?event.data.json():{}}catch(_){data={body:event.data?event.data.text():""}}
  const title=String(data.title||"Joker AI").slice(0,120);
  const options={body:String(data.body||"لديك تحديث جديد.").slice(0,300),tag:String(data.eventKey||data.eventId||"joker-notification"),data:{url:typeof data.url==="string"&&data.url.startsWith("/")&&!data.url.startsWith("//")?data.url:"/"}};
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const target=event.notification.data&&event.notification.data.url||"/";
  event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of clients){if("navigate" in client)await client.navigate(target);if("focus" in client){await client.focus();client.postMessage({type:"JOKER_NOTIFICATION_OPEN",url:target});return}}if(self.clients.openWindow)await self.clients.openWindow(target)})());
});
self.addEventListener("sync",event=>{
  if(event.tag!=="joker-offline-sync")return;
  event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of clients)client.postMessage({type:"JOKER_OFFLINE_SYNC"});})());
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin || url.pathname.startsWith("/api/"))return;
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
    try{
      const response=await fetch(request);
      if(response&&response.ok&&response.type==="basic")await cache.put(request,response.clone());
      return response;
    }catch(_){
      return await cache.match(request)||new Response("",{status:504});
    }
  })());
});
