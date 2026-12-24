import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Manager} from '../build/engine/manager.js';
import {Storage} from '../build/engine/storage.js';
import {minecraftAdapter} from '../build/engine/adapter.js';
import {createApi} from '../build/engine/http.js';
const token=randomBytes(32).toString('hex');
const manager=new Manager(minecraftAdapter(),new Storage()); await manager.init();
const api=createApi(manager,token);
const files=new Map([['/','index.html'],['/style.css','style.css'],['/icon.png','icon.png'],['/ui/app.js','ui/app.js'],['/shared/protocol.js','shared/protocol.js']]);
const port=Number(process.env.LIQUIDBRINX_PORT||3000);
const server=createServer(async(req,res)=>{
 const host=`127.0.0.1:${port}`;
 if(req.headers.host!==host || (req.headers.origin && req.headers.origin!==`http://${host}`)){res.writeHead(403).end();return;}
 const path=new URL(req.url,'http://localhost').pathname;
 res.setHeader('Cache-Control','no-store');
 if(path==='/bootstrap' && req.method==='GET'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({token,port}));return;}
 if(path==='/state'||path==='/command'){delete req.headers.origin;api.emit('request',req,res);return;}
 if(req.method!=='GET'||!files.has(path)){res.writeHead(404).end();return;}
 const f=files.get(path);res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html; charset=utf-8');
 try{res.end(await readFile(new URL('../frontend/'+f,import.meta.url)));}catch{res.writeHead(500).end();}
});
server.listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}`));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,async()=>{await manager.shutdown();server.close();});
