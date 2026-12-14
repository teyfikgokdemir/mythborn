import worker from './recovery-public.mjs';
import http from 'node:http';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const assets={async fetch(req){const p=new URL(req.url).pathname;return new Response(await fs.readFile('public'+p))}};
const server=http.createServer(async(req,res)=>{const r=await worker.fetch(new Request('https://mythborn.co'+req.url,{method:req.method}),{ASSETS:assets});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
const base='http://127.0.0.1:'+server.address().port;
for(const p of ['/','/en','/gr','/es','/ar','/rehber','/en/guides','/assets/astrology/mythborn-symbol.svg','/images/sanctuary-hero-2027.jpg']) {
 const r=await fetch(base+p);assert.equal(r.status,200,p);
 if(r.headers.get('content-type')?.includes('text/html')){const html=await r.text();assert.ok(!/<(?:script|form)\b/i.test(html),p);assert.ok(!/href="[^"]*(?:payment|checkout|oauth|account|login|premium|membership)[^"]*"/i.test(html),p)}
}
for(const p of ['/dogum-haritasi','/en/birth-chart','/gr/genethlios-chartis','/es/carta-natal','/ar/kharitat-almilad','/api/auth/providers','/account','/api/payment/webhook','/sinastri','/?x=1','/en/account','/admin','/ebced'])assert.equal((await fetch(base+p)).status,503,p);
for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal((await fetch(base+'/dogum-haritasi',{method})).status,503);
console.log('27 loopback HTTP tests passed');
} finally {server.close()}
