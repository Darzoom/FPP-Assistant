'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {healthy,scenarios}=require('./fixtures');
const root=path.resolve(__dirname,'..');
const port=Number(process.env.PORT||8765);
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const send=(code,type,body)=>{if(res.destroyed)return;res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'self' http://127.0.0.1:49913 http://127.0.0.1:49914; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'"});res.end(body);};
 if(req.method!=='GET')return send(405,'text/plain','Read only simulator');
 if(u.pathname==='/'){
  const page=fs.readFileSync(path.join(root,'assistant.php'),'utf8').replace(/<script>[\s\S]*?<\/script>/,'<script src="/knowledge.js"></script><script src="/discovery.js"></script><script src="/assistant.js"></script>');
  return send(200,'text/html; charset=utf-8','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#0b1422;color:#cbd5e1;font:14px system-ui,sans-serif}body>h1{font-size:12px;text-align:center;letter-spacing:.08em;margin:12px}</style><title>FPP Assistant simulation</title></head><body><h1>SIMULATION ONLY — no FPP connected</h1>'+page+'</body></html>');
 }
 if(u.pathname==='/knowledge.js'){
  let data=null;try{data=JSON.parse(fs.readFileSync(path.join(root,'knowledge/workflows.json'),'utf8'));}catch{}
  return send(200,'text/javascript','window.AssistantKnowledge = '+JSON.stringify(data)+';');
 }
 if(['/assistant.js','/discovery.js'].includes(u.pathname))return send(200,'text/javascript',fs.readFileSync(path.join(root,u.pathname.slice(1))));
 if(!Object.hasOwn(healthy,u.pathname))return send(404,'text/plain','Unknown simulated route');
 const scenario=req.headers.cookie?.match(/(?:^|;\s*)scenario=([a-zA-Z]+)/)?.[1]||'healthy';
 if(!Object.hasOwn(scenarios,scenario))return send(400,'text/plain','Unknown scenario');
 const value=Object.hasOwn(scenarios[scenario],u.pathname)?scenarios[scenario][u.pathname]:healthy[u.pathname];
 if(value?.http)return send(value.http,'application/json','{"error":"simulated unavailable"}');
 if(value?.invalidJson)return send(200,'application/json','not JSON');
 if(value?.delay){const timer=setTimeout(()=>send(200,'application/json',JSON.stringify(healthy[u.pathname])),value.delay);res.on('close',()=>clearTimeout(timer));return;}
 return send(200,'application/json',JSON.stringify(value));
});
server.on('error',error=>{console.error('Simulator could not start: '+error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log('Simulation only: http://127.0.0.1:'+port+' — keep this terminal open; Ctrl+C to stop.'));

// Hardware information fixture uses the same local-only server.
