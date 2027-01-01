import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import app from '../src/analytics-router.js';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const manifest=JSON.parse(read('site.webmanifest'));
assert.equal(manifest.id,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.display,'standalone');
for(const n of [180,192,512]){
  const b=read('icons/pwa-app-'+n+'.png');
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);
}
const handlers={};let fail=false,calls=0;
const origin='https://mythborn.example',live=new Response('online',{status:200});
runInNewContext(read('sw.js').toString(),{URL,Response,self:{location:{origin},clients:{claim:()=>Promise.resolve()},addEventListener:(t,fn)=>handlers[t]=fn},fetch:()=>{calls++;return fail?Promise.reject(new Error('offline')):Promise.resolve(live)}});
const req=(path,method='GET',mode='navigate')=>{
 let output;handlers.fetch({request:{method,mode,url:path.startsWith('http')?path:origin+path},respondWith:v=>output=v});return output;
};
assert.equal(await req('/en'),live);
const before=calls;
for(const [path,method,mode] of [['/dogum-haritasi'],['/en/birth-chart'],['/es/carta-natal'],['/gr/genethlios-chartis'],['/ar/kharitat-almilad'],['/sinastri'],['/en/synastry'],['/en/contact'],['/iletisim'],['/en?birthDate=example'],['/api/astrology/daily-horoscope'],['/auth/login'],['/account'],['/yonetim'],['/en','POST'],['/en','GET','cors'],['https://other.example/en'],['/en/%64ashboard']]) assert.equal(req(path,method,mode),undefined,path);
assert.equal(calls,before);
fail=true;
for(const [path,lang] of [['/','tr'],['/en','en'],['/gr','el'],['/es','es'],['/ar','ar']]){
 const r=await req(path);assert.equal(r.status,503);assert.equal(r.headers.get('Cache-Control'),'no-store');
 const body=await r.text();assert(body.includes('lang="'+lang+'"'));assert(!body.includes('<form'));
}
console.log('PASS: SW network-only 5 locales, 18 private/bypass cases, all PNG sizes and manifest');
const env={ENVIRONMENT:'preview',ASTROLOGY_PREVIEW_ENABLED:'true',COMING_SOON_ENABLED:'true',ASSETS:{fetch:()=>new Response('',{status:404})}};
for(const path of ['/','/en','/gr','/es','/ar']){
 const res=await app.fetch(new Request('https://mythborn.example'+path),env,{});assert.equal(res.status,200,path);
 const html=await res.text();
 assert.equal((html.match(/rel="manifest" href="\/site.webmanifest"/g)||[]).length,1,path);
 assert.equal((html.match(/href="\/icons\/pwa-app-180.png"/g)||[]).length,1,path);
 assert.equal((html.match(/src="\/pwa-register.js"/g)||[]).length,1,path);
}
for(const path of ['/dogum-haritasi','/en/birth-chart','/gr/genethlios-chartis','/es/carta-natal','/ar/kharitat-almilad','/sinastri','/en/contact']){
 const res=await app.fetch(new Request('https://mythborn.example'+path),env,{});assert.equal(res.status,200,path);
 const html=await res.text();assert(!html.includes('/pwa-register.js'),path);
}
console.log('PASS: actual Worker render 5 public locale entries, no PWA registration on 7 sensitive/form routes');
