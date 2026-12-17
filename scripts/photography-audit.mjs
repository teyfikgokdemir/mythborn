import worker from '../src/app-router.js';
import {getRouteHref as href} from '../src/astrology-platform/layout.js';
import {ZODIAC_SIGNS} from '../src/astrology-platform/i18n.js';
import {getGuidesList} from '../src/astrology-platform/pages/guides.js';
import assert from 'node:assert/strict';
const env={ASTROLOGY_PLATFORM_ENABLED:'true',ENVIRONMENT:'production',COMING_SOON_ENABLED:'false',ASSETS:{fetch:()=>new Response('',{status:404})}};
let count = 0;
for(const lang of ['tr','en','el','es','ar']){
 const paths=Object.fromEntries(['home','sanctuary','jung','natal','zodiac','synastry','ebced','guides','calendar','approach','contact','privacy','cookies','terms','kvkk'].map(k=>[k,href(lang,k)]));
 paths.compare=paths.ebced+'/'+({tr:'uyum',en:'compatibility',el:'symvatotita',es:'compatibilidad',ar:'tawafuq'})[lang];
 for(const g of getGuidesList(lang)) paths[g.slug]=paths.guides+'/'+g.slug;
 for(const sign of ZODIAC_SIGNS)paths[sign.slug]=paths.zodiac+'?sign='+sign.slug;
 for(const [k,path] of Object.entries(paths)){
 const response=await worker.fetch(new Request('https://mythborn.co'+path),env,{});
 const s=await response.text();const id=lang+'-'+k;
 assert.equal(response.status,200,id);
 assert.ok(s.includes('lang="'+lang+'"') && s.includes('dir="'+(lang==='ar'?'rtl':'ltr')+'"'),id);
 assert.ok(s.includes('/atelier/site.css') && !/\bundefined\b/.test(s),id);
 count++;
 }
 const fields = {p1_date:'1992-05-14',p2_date:'1994-09-23',p1_city:'Istanbul',p2_city:'Ankara'};
 for(const times of [{},{p1_time:'00:00',p2_time:'14:10'}]){
   const request = new Request('https://mythborn.co'+paths.synastry,{
     method:'POST',body:new URLSearchParams({...fields,...times})
   });
   const result=await worker.fetch(request,env,{});
   assert.equal(result.status,200,lang);
   assert.match(result.headers.get('cache-control')||'',/no-store/,lang);
   const html=await result.text();
   assert.ok(html.includes('#4ade80') && !html.includes('NaN') && !html.includes('undefined'),lang);
 }
}
console.log(count,'localized pages and 10 private synastry submissions passed.');
