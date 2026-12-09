import assert from 'node:assert/strict';
import worker from '../src/analytics-router.js';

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
  assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  for (const [lang, path] of homes)
    assert.ok(entry.includes('hreflang="' + lang + '" href="' + origin + path + '"'), 'Missing alternate: ' + lang + ' for ' + route);
}
console.log('GSC crawl audit: valid robots.txt and ' + urls.length + ' unique sitemap URLs; five localized homepages preserved.');
