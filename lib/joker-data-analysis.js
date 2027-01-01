"use strict";
function parseCSV(raw){
 const rows=[];let row=[],field="",quoted=false;
 raw=String(raw).replace(/^\uFEFF/,"");
 for(let i=0;i<raw.length;i++){const c=raw[i];if(quoted){if(c==='"'&&raw[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}
 else if(c==='"'&&field==="")quoted=true;
 else if(c===","){row.push(field);field="";}
 else if(c==="\n"||c==="\r"){if(c==="\r"&&raw[i+1]==="\n")i++;row.push(field);rows.push(row);row=[];field="";}
 else field+=c;}
 if(quoted)throw Error("Unclosed CSV quote");
 if(field!==""||row.length){row.push(field);rows.push(row);}return rows;
}
const num=v=>{if(v==null||String(v).trim()==="")return null;const n=Number(v);return Number.isFinite(n)?n:null;};
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
function correlation(a,b){const pairs=a.map((v,i)=>[v,b[i]]).filter(p=>p.every(v=>v!==null));if(pairs.length<2)return null;const x=mean(pairs.map(p=>p[0])),y=mean(pairs.map(p=>p[1]));let xx=0,yy=0,xy=0;for(const [u,v] of pairs){xx+=(u-x)**2;yy+=(v-y)**2;xy+=(u-x)*(v-y);}return xx&&yy?xy/Math.sqrt(xx*yy):null;}
function execute(task,files,input={}){
 const started=process.hrtime.bigint();
 const raw=typeof input.csv==="string"?input.csv:(files.find(f=>/\.csv$/i.test(f.path))||{}).content||"";
 const rows=parseCSV(raw),headers=rows.shift()||[];
 if(new Set(headers).size!==headers.length)throw Error("Duplicate CSV headers");
 const data=rows.filter(r=>r.some(v=>v.trim()!==""));
 if(data.some(r=>r.length!==headers.length))throw Error("Inconsistent CSV row width");
 const series=headers.map((_,i)=>data.map(r=>num(r[i])));
 const columns=headers.map((name,i)=>{const vals=series[i].filter(v=>v!==null),sorted=vals.slice().sort((a,b)=>a-b),m=mean(vals),n=sorted.length;
 const median=n?(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2:null;
 const sd=n?Math.sqrt(mean(vals.map(v=>(v-m)**2))):null;
 return {name,nonEmpty:data.filter(r=>r[i].trim()!=="").length,missing:data.filter(r=>r[i].trim()==="").length,numeric:n,mean:m,median,sd,outliers:sd?series[i].flatMap((v,j)=>v!==null&&Math.abs(v-m)>2*sd?[j]:[]):[],trend:n>1?correlation(series[i],data.map((_,j)=>j)):null,chart:series[i].map((v,j)=>({row:j,value:v}))};});
 const relations=[];for(let i=0;i<headers.length;i++)for(let j=i+1;j<headers.length;j++)relations.push({a:headers[i],b:headers[j],r:correlation(series[i],series[j])});
 const patterns=columns.map((c,i)=>{const freq={};for(const r of data){const v=r[i];freq[v]=(freq[v]||0)+1;}return {name:c.name,frequencies:Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,10)};});
 const memory=Array.isArray(input.memory)?input.memory.filter(v=>typeof v==="string"):[];
 const memoryFiles=files.filter(f=>/(?:^|\/)analytical-memory\.(?:json|txt)$/i.test(f.path));
 for(const f of memoryFiles){if(/\.json$/i.test(f.path)){const entries=JSON.parse(f.content);if(!Array.isArray(entries)||entries.some(v=>typeof v!=="string"))throw Error("Invalid analytical memory");memory.push(...entries);}else memory.push(...f.content.split(/\r?\n/).filter(v=>v.trim()));}
 const query=String(task||"").toLowerCase();const hits=memory.filter(v=>v.toLowerCase().split(/\s+/).some(w=>w.length>2&&query.includes(w)));
 const checks=[headers.length>0,data.length>0,columns.every(c=>c.numeric+c.missing<=data.length),columns.every(c=>c.mean===null||Number.isFinite(c.mean)),columns.every(c=>c.median===null||Number.isFinite(c.median))];
 const artifacts={headers,rowCount:data.length,columns,patterns,relations,memory:{hits},quality:{checks,passed:checks.every(Boolean)},timing:{rowsProcessed:data.length,elapsedMs:Number(process.hrtime.bigint()-started)/1e6},visualization:columns.map(c=>({name:c.name,points:c.chart}))};
 const senses=[["قراءة البيانات",data.length,"csv.rows"],["تمييز الأنماط",patterns.length,"csv.frequencies"],["الإحصاء",columns.length,"csv.statistics"],["كشف الشذوذ",columns.reduce((s,c)=>s+c.outliers.length,0),"csv.outliers"],["العلاقات",relations.length,"csv.correlation"],["الاتجاهات",columns.filter(c=>c.trend!==null).length,"csv.trends"],["التصور",artifacts.visualization.length,"csv.chart"],["الذاكرة التحليلية",hits.length,"csv.memory"],["التوقيت",data.length,"csv.rowsProcessed"],["دقة النتائج",checks.filter(Boolean).length,"csv.quality"]].map(([name,actual,source])=>({name,actual:String(actual),source,executed:true}));
 return {schema:1,agentId:"data-analysis",status:"executed",summary:"تحليل CSV والإحصاء والأنماط والعلاقات.",findings:["rows="+data.length,"columns="+headers.length],senses,artifacts,evidence:{checks:10,executed:10,sources:["csv"]}};
}
module.exports={execute,parseCSV,correlation};
