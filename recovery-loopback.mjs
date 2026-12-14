import http from 'node:http';
import fs from 'node:fs/promises';
import worker from './recovery-interactive.mjs';
const mime={js:'application/javascript',svg:'image/svg+xml',m4a:'audio/mp4',webp:'image/webp',jpg:'image/jpeg',png:'image/png'};
const ASSETS={async fetch(req){const p=new URL(req.url).pathname;try{return new Response(await fs.readFile('public'+p),{headers:{'content-type':mime[p.split('.').pop()]||'application/octet-stream'}})}catch{return new Response(null,{status:404})}}};
http.createServer(async(req,res)=>{try{const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method}),{ASSETS});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch{res.writeHead(500);res.end()}}).listen(18932,'127.0.0.1');
