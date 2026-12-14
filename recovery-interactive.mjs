import {ebcedPath,ebcedPage} from './src/ebced-page.js';
import { handleAstrologyRequest, matchAstrologyRoute, resolveAstrologyLocale } from './src/astrology-platform/router.js';

const notices = {
  tr: 'Kişisel bilgi isteyen araçlar geçici olarak kapalı. Rehberleri okumaya devam edebilirsiniz.',
  en: 'Tools requiring personal information are temporarily unavailable. You can still read the guides.',
  es: 'Las herramientas que requieren datos personales están temporalmente cerradas. Las guías siguen disponibles.',
  el: 'Τα εργαλεία που ζητούν προσωπικά στοιχεία είναι προσωρινά κλειστά. Οι οδηγοί παραμένουν διαθέσιμοι.',
  ar: 'الأدوات التي تتطلب معلومات شخصية غير متاحة مؤقتًا. لا يزال بإمكانك قراءة الأدلة.'
};
const headers = {
  'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; media-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';
    const locale = resolveAstrologyLocale(path);
    const notice = notices[locale];
    const unavailable = () => new Response(request.method === 'HEAD' ? null : notice, {status:503, headers:{...headers,'Retry-After':'3600','Content-Type':'text/plain; charset=utf-8'}});
    if (!['GET','HEAD'].includes(request.method) || url.search || !/^\/[a-zA-Z0-9_./-]*$/.test(path)) return unavailable();
    if (/^\/(?:images|assets|audio|videos)\/[\w./-]+\.(?:avif|webp|jpg|jpeg|png|svg|mp3|m4a|mp4|woff2?)$/i.test(path) || ['/favicon.ico','/favicon.svg','/ebced.js','/recovery-calculations-v2.js','/sanctuary-audio.js','/recovery-navigation.js'].includes(path)) {
      return env.ASSETS.fetch(new Request(url.origin+path,{method:request.method}));
    }
    const route = ebcedPath(path) ? 'ebced' : matchAstrologyRoute(path);
    if (!route) return unavailable();
    const page = route === 'ebced' ? new Response(ebcedPage(path,false),{headers:{'content-type':'text/html'}}) : await handleAstrologyRequest(new Request(url.origin+path), {});
    if (!page || !page.headers.get('content-type')?.includes('text/html')) return page || unavailable();
    let html = await page.text();
    const interactive = ['ebced','natal','synastry'].includes(route);
    html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
    if(!interactive) html=html.replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi,'');
    if(route==='synastry'||route==='natal')html=html.replace(/<button type="submit"/g,'<button type="button" data-calculate disabled');
    const scripts=['/recovery-navigation.js'];
    if(route==='ebced')scripts.push('/ebced.js');
    if(route==='synastry'||route==='natal')scripts.push('/recovery-calculations-v2.js');
    if(route==='sanctuary'||route==='home')scripts.push('/sanctuary-audio.js');
    html=html.replace('</body>',scripts.map(src=>'<script defer src="'+src+'"></script>').join('')+'</body>');
    return new Response(request.method === 'HEAD' ? null : html,{status:page.status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  }
};
