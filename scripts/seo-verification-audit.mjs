import worker from '../src/analytics-router.js';
import { discoveryPaths, validateDiscovery } from './validate-discovery.mjs';
import { getRouteHref } from '../src/astrology-platform/layout.js';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const publicDir = join(__dirname, '../public');
const mockAssetsFetch = async (request) => {
  const pathname = new URL(request.url).pathname;
  const localPath = join(publicDir, pathname);
  if (existsSync(localPath)) return new Response(await readFile(localPath), { status: 200 });
  return new Response('Asset Not Found', { status: 404 });
};
const env = {
  ENVIRONMENT: 'production',
  ASTROLOGY_PLATFORM_ENABLED: 'true',
  COMING_SOON_ENABLED: 'false',
  ASSETS: { fetch: mockAssetsFetch }
};

async function fetchPath(path, init = {}) {
  const response = await worker.fetch(new Request(`https://mythborn.co${path}`, init), env, {});
  return {
    status: response.status,
    headers: response.headers,
    body: await response.text(),
    location: response.headers.get('location')
  };
}

const errors = [];
const add = (condition, message) => { if (!condition) errors.push(message); };
const sitemapRes = await fetchPath('/sitemap.xml');
add(sitemapRes.status === 200, `/sitemap.xml returned HTTP ${sitemapRes.status}`);

const sitemapUrls = [...new Set([...sitemapRes.body.matchAll(/<loc>(https:\/\/mythborn\.co[^<]*)<\/loc>/g)].map(match => match[1]))];
console.log(`Running current-router SEO verification across ${sitemapUrls.length} sitemap URLs...`);

for (const url of sitemapUrls) {
  const path = new URL(url).pathname;
  const result = await fetchPath(path);
  add(result.status === 200, `[Sitemap 200] ${path} returned HTTP ${result.status}`);
  if (result.status !== 200) continue;
  const canonical = [...result.body.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map(match => match[1]);
  add(canonical.length === 1, `[Canonical Count] ${path} has ${canonical.length} canonical tags`);
  if (canonical.length === 1) add(canonical[0] === url, `[Canonical Mismatch] ${path} canonical is ${canonical[0]}, expected ${url}`);
  add(!result.body.includes('name="robots" content="noindex'), `[Sitemap Noindex Leak] ${path} contains noindex`);
  add(!/\bundefined\b/i.test(result.body), `[Undefined Render] ${path} contains undefined`);
}

const coreRoutes = [
  '/', '/en', '/gr', '/es', '/ar',
  '/yaklasim', '/en/approach', '/gr/prosegisi', '/es/enfoque', '/ar/al-manhaj',
  '/dogum-haritasi', '/en/birth-chart', '/burclar', '/en/zodiac-signs',
  '/gokyuzu-takvimi', '/en/sky-calendar', '/jung', '/en/jung',
  '/rehber', '/en/guides'
];
for (const path of coreRoutes) {
  const result = await fetchPath(path);
  add(result.status === 200, `[Core Route] ${path} returned HTTP ${result.status}`);
  if (result.status !== 200) continue;
  add(!/\bundefined\b/i.test(result.body), `[Undefined Render] ${path} contains undefined`);
  add(result.body.includes('<link rel="canonical"'), `[Canonical Missing] ${path}`);
  add(result.body.includes('hreflang="en"'), `[Hreflang Missing] ${path} has no English alternate`);
  add(result.body.includes('class="astro-skip-link" href="#main-content"'), `[Skip Link] ${path} is missing the astrology skip link`);
}

// These pages were consolidated by the platform router. Keep checking every
// legacy path, its permanent destination and the destination's canonical.
const moved = { retros:'calendar', transits:'calendar', glossary:'approach', learning:'jung', horoscopes:'zodiac' };
for (const [oldKey, newKey] of Object.entries(moved)) {
  for (const lang of ['tr','en','el','es','ar']) {
    const path = getRouteHref(lang,oldKey);
    const target = getRouteHref(lang,newKey);
    const redirect = await fetchPath(path);
    add(redirect.status === 301 && redirect.location === 'https://mythborn.co'+target, '[Redirect] '+path+' must lead to '+target);
    const dest = await fetchPath(target);
    add(dest.status === 200 && dest.body.includes('rel="canonical" href="https://mythborn.co'+target+'"'), '[Target] '+target+' must be canonical');
  }
}

// All supported locales must have distinct, non-empty localized SEO metadata.
for (const routeKey of ['calendar', 'synastry', 'approach', 'zodiac', 'jung', 'guides', 'sanctuary', 'natal', 'ebced', 'home']) {
  const tr = await fetchPath(getRouteHref('tr', routeKey));
  const trTitle = tr.body.match(/<title>([^<]+)<\/title>/)?.[1];
  const trDescription = tr.body.match(/<meta name="description" content="([^"]+)"/)?.[1];
  add(Boolean(trTitle && trDescription), `[SEO Locale] ${routeKey} Turkish baseline metadata missing`);
  for (const locale of ['en', 'el', 'es', 'ar']) {
    const path = getRouteHref(locale, routeKey);
    const response = await fetchPath(path);
    const title = response.body.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = response.body.match(/<meta name="description" content="([^"]+)"/)?.[1];
    add(response.status === 200, `[SEO Locale] ${path} returned HTTP ${response.status}`);
    add(Boolean(title && description), `[SEO Locale] ${path} metadata missing`);
    add(title !== trTitle, `[SEO Locale] ${path} still has Turkish title`);
    add(description !== trDescription, `[SEO Locale] ${path} still has Turkish description`);
  }
}

const localizedAstrologyHomes = ['/', '/en', '/gr', '/es', '/ar'];
for (const path of localizedAstrologyHomes) {
  const result = await fetchPath(path);
  const legalColumn = result.body.match(/<div class="astro-footer-col astro-footer-col-legal">([\s\S]*?)<\/div>/)?.[1] || '';
  const legalHrefs = [...legalColumn.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
  add(legalHrefs.length === 4, `[Legal Footer] ${path} exposes ${legalHrefs.length} links, expected 4`);
  for (const href of legalHrefs) {
    const destination = await fetchPath(href);
    add(destination.status === 200, `[Legal Footer] ${path} links to ${href}, which returned HTTP ${destination.status}`);
  }
}

for (const [path, expectedHeading] of [
  ['/en/approach', 'DIRECT ANSWER'],
  ['/en/birth-chart', 'DIRECT ANSWER'],
  ['/en/zodiac-signs', 'DIRECT ANSWER']
]) {
  const result = await fetchPath(path);
  add(result.body.includes(expectedHeading), `[Answer Block] ${path} is missing ${expectedHeading}`);
  add(result.body.includes('"@type":"FAQPage"'), `[FAQ Schema] ${path} is missing FAQPage markup`);
  add(result.body.includes('class="seo-faq-item"'), `[Visible FAQ] ${path} is missing visible FAQ items`);
}

for (const path of ['/.well-known/ai-catalog.json', '/.well-known/agent-manifest.json', '/ai-fact-sheet.json']) {
  const result = await fetchPath(path);
  add(result.status === 200, `[AI Discovery] ${path} returned HTTP ${result.status}`);
  add(result.body.includes('Methodology') || result.body.includes('methodology'), `[AI Discovery] ${path} omits methodology resource`);
  add(result.body.includes('Birth Chart') || result.body.includes('birth chart'), `[AI Discovery] ${path} omits birth-chart resource`);
}

for (const path of discoveryPaths) {
  const result = await fetchPath(path);
  add(result.status === 200, path + ' returned HTTP ' + result.status);
  for (const reason of validateDiscovery(path, result.body, result.headers.get('content-type'))) {
    errors.push(path + ': ' + reason);
  }
}
const factSheet = await fetchPath('/ai-fact-sheet.json');
add(factSheet.headers.get('content-type')?.includes('application/json'), 'Expected a JSON fact sheet');
try { add(Object.keys(JSON.parse(factSheet.body)).length > 0, 'Public AI fact sheet is empty'); }
catch { errors.push('Public AI fact sheet contains invalid JSON'); }

const notFound = await fetchPath('/non-existent-random-page-12345');
add(notFound.status === 404, `[404 Status] returned HTTP ${notFound.status}`);
add(notFound.body.includes('noindex'), '[404 Robots] 404 page is missing noindex');

const robots = await fetchPath('/robots.txt');
add(robots.status === 200, `[robots.txt Status] returned HTTP ${robots.status}`);
add(robots.body.includes('Sitemap: https://mythborn.co/sitemap.xml'), '[robots.txt Sitemap] missing Sitemap directive');
add(robots.body.includes('Disallow: /api/'), '[robots.txt Disallow] missing Disallow: /api/');

if (errors.length) {
  console.error(`SEO verification failed with ${errors.length} errors:`);
  errors.forEach(error => console.error('  ', error));
  process.exit(1);
}
console.log('SEO verification passed for the current production analytics-router, sitemap, answer blocks and AI discovery manifests.');
