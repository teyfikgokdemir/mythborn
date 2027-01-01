// Mythborn: installability enhancement, never cache or intercept private birth data.
const labels={
 tr:['İnternet bağlantısı yok','Güncel içeriklere erişmek için yeniden bağlanın. Kişisel hesaplama bu ekrandan yapılamaz.','Ana sayfaya dön'],
 en:['No internet connection','Reconnect to view current content. Personal calculations are unavailable on this screen.','Return to home'],
 el:['Δεν υπάρχει σύνδεση στο διαδίκτυο','Συνδεθείτε ξανά για ενημερωμένο περιεχόμενο. Δεν γίνονται προσωπικοί υπολογισμοί από αυτήν την οθόνη.','Επιστροφή στην αρχική σελίδα'],
 es:['Sin conexión a Internet','Reconéctate para consultar contenido actualizado. Esta pantalla no permite cálculos personales.','Volver al inicio'],
 ar:['لا يوجد اتصال بالإنترنت','أعد الاتصال للاطلاع على المحتوى الحالي. لا يمكن إجراء حسابات شخصية من هذه الشاشة.','العودة إلى الصفحة الرئيسية']
};
const localeCodes={en:'en',gr:'el',el:'el',es:'es',ar:'ar'};
const publicSlugs=new Set([
 '/', '/meditasyon-ve-frekans','/meditation-and-frequencies','/dialogismos-kai-sychnotites','/meditacion-y-frecuencias','/altaamul-waltaraddudat','/jung',
 '/rehber','/guides','/odigoi','/guias','/al-dalil',
 '/burclar','/zodiac-signs','/zodia','/signos-del-zodiaco','/al-abraj',
 '/gokyuzu-takvimi','/sky-calendar','/imerologio-ouranou','/calendario-celeste','/altaqwim-alfalaki',
 '/yaklasim','/approach','/prosegisi','/enfoque','/al-manhaj',
 '/kvkk','/gizlilik','/kullanim-kosullari','/cerezler'
]);
function publicLocale(req){
 if(req.method!=='GET'||req.mode!=='navigate')return null;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin||url.search||url.pathname.includes('%'))return null;
 let path=url.pathname.replace(/\/$/,'')||'/';
 const prefix=path.match(/^\/(en|gr|el|es|ar)(?=\/|$)/);
 const lang=prefix?localeCodes[prefix[1]]:'tr';
 if(prefix)path=path.slice(prefix[0].length)||'/';
 return publicSlugs.has(path)?lang:null;
}
function offlinePage(lang){
 const [title,copy,link]=labels[lang];
 const home=lang==='tr'?'/':lang==='el'?'/gr':'/'+lang;
 return new Response(`<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | MYTHBORN</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#080b12;color:#f5dfad;font:16px system-ui,sans-serif}main{max-width:33rem;padding:2rem}strong{letter-spacing:.17em}h1{font:500 clamp(1.8rem,6vw,2.7rem)/1.15 Georgia,serif}p{line-height:1.6;color:#e1deeb}a{display:inline-block;padding:.8rem 1.2rem;background:#e0bc72;color:#080b12;border-radius:6px;text-decoration:none}</style></head><body><main><strong>MYTHBORN</strong><h1>${title}</h1><p>${copy}</p><a href="${home}">${link}</a></main></body></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"}});
}
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const lang=publicLocale(e.request);
 if(lang!==null)e.respondWith(fetch(e.request).catch(()=>offlinePage(lang)));
});
