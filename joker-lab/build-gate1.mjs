import {generate} from './gate1.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const out=generate(),dir='library/frozen-market';
await mkdir(dir,{recursive:true});
for(const [name,data] of Object.entries(out)){
 if(name==='assets'){for(const a of data)await writeFile(dir+'/'+a.file,a.svg)}
 else await writeFile(dir+'/'+name,JSON.stringify(data,null,2)+'\n');
}
if(out['level-grid.json'].platforms.some(p=>!p.reachableFromPrevious))throw Error('Unreachable platform');
if(out['level-grid.json'].crystals.length!==3)throw Error('Crystal count');
console.log('Gate 1 generated and validated:',dir);
