import assert from 'node:assert/strict';
import worker from '../src/analytics-router.js';
import { JOURNAL_LOCALES, REVIEWED_JOURNAL_SLUGS } from '../src/editorial-sitemap.js';
import { blogDates } from '../src/blog.js';
import { localizedBlogMissingTranslations } from '../src/localized-blog.js';

const origin = 'https://mythborn.co';
const env = { ENVIRONMENT: 'production', ASTROLOGY_PLATFORM_ENABLED: 'true', COMING_SOON_ENABLED: 'false' };
const fetchPath = path => worker.fetch(new Request(origin + path), env, {});
const robots = await fetchPath('/robots.txt');
const sitemap = await fetchPath('/sitemap.xml');
assert.equal(robots.status, 200);
assert.match(robots.headers.get('content-type'), /^text\/plain\b/);
assert.equal(sitemap.status, 200);
assert.match(sitemap.headers.get('content-type'), /^application\/xml\b/);

const body = await robots.text();
const invalid = body.split(/\r?\n/).filter(line =>
  line.trim() && !/^\s*(?:#|(?:user-agent|allow|disallow|sitemap)\s*:)/i.test(line));
const xml = await sitemap.text();
const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => entry);
const urls = entries.map(entry => entry.match(/<loc>([^<]+)<\/loc>/)?.[1]);
const duplicate = urls.filter((url, i) => urls.indexOf(url) !== i);
assert.deepEqual({ invalid, duplicate }, { invalid: [], duplicate: [] });
assert.match(body, /^Disallow: \/api\/$/m);
assert.match(body, /^Sitemap: https:\/\/mythborn\.co\/sitemap\.xml$/m);
assert.match(body, /^# Agentmap: https:\/\/mythborn\.co\/\.well-known\/ard\.json$/m);
assert.match(body, /^# Agentmap: https:\/\/mythborn\.co\/\.well-known\/ai-catalog\.json$/m);
assert.ok(urls.every(url => url && new URL(url).origin === origin));

const homes = [['tr', '/'], ['en', '/en'], ['el', '/gr'], ['es', '/es'], ['ar', '/ar'], ['x-default', '/']];
for (const [, route] of homes.slice(0, -1)) {
  const entry = entries[urls.indexOf(origin + route)];
  assert.ok(entry, 'Missing homepage: ' + route);
  assert.ok(!entry.includes("<lastmod>") || /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry), "If supplied, lastmod must use YYYY-MM-DD");
  for (const [lang, path] of homes)
    assert.ok(entry.includes('hreflang="' + lang + '" href="' + origin + path + '"'), 'Missing alternate: ' + lang + ' for ' + route);
}
const ebced = [['tr', '/ebced'], ['en', '/en/ebced'], ['el', '/gr/ebced'], ['es', '/es/ebced'], ['ar', '/ar/ebced'], ['x-default', '/ebced']];
const ebcedUrls = urls.filter(url => /\/ebced(?:\/|\?|$)/.test(url));
assert.deepEqual(ebcedUrls.sort(), ebced.slice(0, -1).map(([, path]) => origin + path).sort(), 'Exactly five canonical Ebced landing URLs');
for (const [, route] of ebced.slice(0, -1)) {
  const url = origin + route;
  const entry = entries[urls.indexOf(url)];
  assert.ok(entry, 'Missing Ebced landing: ' + route);
  for (const [lang, path] of ebced)
    assert.ok(entry.includes('hreflang="' + lang + '" href="' + origin + path + '"'), 'Missing Ebced alternate: ' + lang + ' for ' + route);
  const page = await fetchPath(route);
  assert.equal(page.status, 200, 'Non-200 Ebced route: ' + route);
  const html = await page.text();
  assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), 'Missing self-canonical: ' + route);
  assert.ok(!/name="robots" content="[^"]*noindex/i.test(html), 'Noindex Ebced route: ' + route);
  for (const [lang, path] of ebced)
    assert.ok(html.includes('hreflang="' + lang + '" href="' + origin + path + '"'), 'Missing live HTML alternate: ' + lang + ' for ' + route);
}
console.log('GSC crawl audit: valid robots.txt and ' + urls.length + ' unique sitemap URLs; five localized homepages preserved.');

// Editorial discovery: only actual translations, reciprocal alternates, public pages.
const journalRoutes = ['/blog', ...REVIEWED_JOURNAL_SLUGS.map(slug => '/blog/' + slug)];
const journalUrls = urls.filter(url => /\/blog(?:\/|$)/.test(url));
assert.deepEqual(journalUrls.sort(), journalRoutes.flatMap(route => JOURNAL_LOCALES.map(([, prefix]) => origin + prefix + route)).sort());
const titles = new Set();
for (const route of journalRoutes) {
  if (route !== '/blog') {
    assert.ok(blogDates[route], 'Missing published date: ' + route);
    assert.ok(blogDates[route] <= new Date().toISOString().slice(0, 10), 'Future publication: ' + route);
  }
  for (const [locale, prefix] of JOURNAL_LOCALES) {
    if (locale !== 'tr' && route !== '/blog') assert.ok(!localizedBlogMissingTranslations(locale).includes(route.slice(6)), 'Fallback translation: ' + route);
    const path = prefix + route, url = origin + path;
    const entry = entries[urls.indexOf(url)];
    const page = await fetchPath(path), html = await page.text();
    assert.equal(page.status, 200, path);
    assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), 'Missing self canonical: ' + path);
    assert.ok(!/name="robots" content="[^"]*noindex/i.test(html), 'Noindex: ' + path);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), 'Duplicate/missing title: ' + path);
    titles.add(title);
    for (const [lang, altPrefix] of [...JOURNAL_LOCALES, ['x-default', '']]) {
      const alt = 'hreflang="' + lang + '" href="' + origin + altPrefix + route + '"';
      assert.ok(entry.includes(alt), 'Missing sitemap alternate: ' + path + ' / ' + lang);
      assert.ok(html.includes(alt), 'Missing HTML alternate: ' + path + ' / ' + lang);
    }
  }
}
const arabicJournal = await fetchPath('/ar/blog');
assert.equal(arabicJournal.status, 404);
assert.match(await arabicJournal.text(), /name="robots" content="[^"]*noindex/i);
console.log('Editorial discovery audit: ' + journalUrls.length + ' unique indexable journal URLs.');
