(function(root){
"use strict";
// Metadata only: book bodies are fetched individually on demand.
const books=[{"id":"001","path":"knowledge/books/001.md"},{"id":"002","path":"knowledge/books/002.md"},{"id":"003","path":"knowledge/books/003.md"},{"id":"004","path":"knowledge/books/004.md"},{"id":"005","path":"knowledge/books/005.md"},{"id":"006","path":"knowledge/books/006.md"},{"id":"007","path":"knowledge/books/007.md"},{"id":"008","path":"knowledge/books/008.md"},{"id":"009","path":"knowledge/books/009.md"},{"id":"010","path":"knowledge/books/010.md"}];
const keywords=[["kotlin","كوتلن","أندرويد","اندرويد","android"],["java","جافا","jvm"],["python","بايثون","csv"],["javascript","جافا سكريبت","dom"],["typescript","تايب سكريبت"],["html","css","تصميم","flexbox"],["dart","flutter","فلاتر","دارت"],["c#","c sharp","سي شارب",".net"],["sql","قواعد البيانات","استعلام"],["git","github","جيت","كوميت"]];
const cache=new Map();
function select(q){q=String(q||"").toLowerCase();return books.filter((b,i)=>keywords[i].some(k=>q.includes(k.toLowerCase()))).slice(0,1);}
async function find(q){
 const selected=select(q);
 return Promise.all(selected.map(async b=>{
  if(cache.has(b.id)){const hit=cache.get(b.id);cache.delete(b.id);cache.set(b.id,hit);return hit;}
  const response=await fetch(b.path,{cache:"no-cache"});
  if(!response.ok)throw Error("تعذر تحميل المصدر "+b.path);
  const item={...b,content:await response.text()};
  cache.set(b.id,item);
  while(cache.size>1)cache.delete(cache.keys().next().value);
  return item;
 }));
}
root.JokerKnowledge=Object.freeze({find,select,clear:()=>cache.clear()});
})(globalThis);
