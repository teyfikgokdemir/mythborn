import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import app from '../src/analytics-router.js';
const {chromium,webkit}=createRequire(import.meta.url)(process.env.MYTHBORN_PWA_PLAYWRIGHT || 'playwright');
const publicRoot=resolve('public');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.ico':'image/x-icon'};
const disconnected=new Set();
const server=createServer(async(req,res)=>{
 try{
   const url=new URL(req.url,'http://localhost');const p=decodeURIComponent(url.pathname);
   if(disconnected.has(p)){req.socket.destroy();return;}
   const file=resolve(publicRoot,'.'+p);
   if(extname(file)&&file.startsWith(publicRoot+sep)){
     try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);return;}catch{}
   }
   const request=new Request('https://mythborn.example'+req.url,{method:req.method});
   const response=await app.fetch(request,{ENVIRONMENT:'preview',ASTROLOGY_PREVIEW_ENABLED:'true',COMING_SOON_ENABLED:'true',ASSETS:{fetch:()=>new Response('',{status:404})}},{});
   const headers=Object.fromEntries(response.headers);
   res.writeHead(response.status,headers);res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const local='http://127.0.0.1:'+server.address().port;
try{
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch();
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route('**/*',r=>r.request().url().startsWith(local+'/')?r.continue():r.abort());
    const page=await context.newPage();
    assert.equal((await page.goto(local+'/',{waitUntil:'domcontentloaded'})).status(),200);
    await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('SW registration timeout')),15000))]));
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:15000});
    if(name==='chromium'){
      const cdp=await context.newCDPSession(page);const errors=await cdp.send('Page.getInstallabilityErrors');assert.deepEqual(errors.installabilityErrors,[]);
      await context.setOffline(true);
    }else {for(const p of ['/en','/gr','/es','/ar'])disconnected.add(p);}
    for(const [path,lang] of [['/en','en'],['/gr','el'],['/es','es'],['/ar','ar']]){
      const response=await page.goto(local+path);assert.equal(response.status(),503);assert.equal(await page.locator('html').getAttribute('lang'),lang);assert.equal(await page.locator('form').count(),0);
    }
    if(name==='chromium')await context.setOffline(false);
    disconnected.clear();assert.equal((await page.goto(local+'/en',{waitUntil:'domcontentloaded'})).status(),200);
    assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
    console.log(name+': installability/control, localized network disconnect and online recovery PASS');
    await context.close();
  }finally{await browser.close();}
 }
}finally{server.close();}
