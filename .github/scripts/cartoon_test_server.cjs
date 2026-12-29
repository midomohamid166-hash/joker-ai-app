const http=require('http'),fs=require('fs'),path=require('path');
const tts=require('../../api/cartoon-tts.js');
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/api/cartoon-tts'){
  let body='';for await(const chunk of req){body+=chunk;if(body.length>10000){res.writeHead(413);return res.end();}}
  try{req.body=JSON.parse(body||'{}');res.status=n=>{res.statusCode=n;return res};res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))};res.send=b=>res.end(b);await tts(req,res);}catch(e){res.writeHead(500);res.end(String(e));}return;
 }
 if(u.pathname==='/cartoon-studio.html'){res.setHeader('Content-Type','text/html; charset=utf-8');return fs.createReadStream(path.resolve('cartoon-studio.html')).pipe(res);}
 res.writeHead(404);res.end();
}).listen(8765,'127.0.0.1');
