// Original artwork source is embedded in the game studio; extract it for deterministic rendering.
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('game-studio.html','utf8');
const js=html.match(/<script id="frozen-market-engine">([\s\S]*?)<\/script>/)[1];
const start=js.indexOf('const assets='),end=js.indexOf('async function renderAssets');
if(start<0||end<0)throw Error('art source missing');
const out=vm.runInNewContext(js.slice(start,end)+';({assets,art,palette})');
fs.mkdirSync('assets/frozen-market',{recursive:true});
for(const a of out.assets)fs.writeFileSync('assets/frozen-market/'+a.name.replace('.webp','')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+a.w+'" height="'+a.h+'">'+out.palette+out.art[a.name]+'</svg>');
fs.writeFileSync('assets/frozen-market/source.json',JSON.stringify(out.assets));
