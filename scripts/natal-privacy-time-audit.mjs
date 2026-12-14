import assert from 'node:assert/strict';
import worker from '../src/analytics-router.js';

const origin = 'https://mythborn.co';
const env = { ENVIRONMENT: 'production', ASTROLOGY_PLATFORM_ENABLED: 'true' };
const routes = ['/dogum-haritasi', '/en/birth-chart', '/gr/genethlios-chartis', '/es/carta-natal', '/ar/kharitat-almilad'];
const call = (path, fields) => worker.fetch(new Request(origin + path, fields ? {
  method: 'POST', body: new URLSearchParams(fields)
} : undefined), env, {});
const renderedUtc = (html) => html.match(/<time datetime="([^"]+)"/)?.[1];

for (const path of routes) {
  const response = await call(path);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-robots-tag'), null, 'Public landing page remains indexable');
  const form = await response.text();
  assert.match(form, /<form[^>]*method="post"[^>]*class="natal-form-inner"/i);
  assert.doesNotMatch(form, /traffic-counter\.js|privacy-traffic\.js|cansu-umami-loader\.js|<script[^>]+src="https?:/i);
  assert.doesNotMatch(form, /id="natal-results"/);

  const result = await call(path, { date:'2000-01-15', time:'00:30', city:'Istanbul' });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('location'), null);
  assert.match(result.headers.get('cache-control'), /no-store/);
  assert.match(result.headers.get('x-robots-tag'), /noindex/);
  assert.equal(result.headers.get('referrer-policy'), 'no-referrer');
  assert.doesNotMatch(result.headers.get('content-security-policy'), /google|clarity|umami|teyfikgokdemir/i);
  const html = await result.text();
  assert.equal(renderedUtc(html), '2000-01-14T22:30:00.000Z');
  assert.match(html, /id="natal-results"/);
  assert.doesNotMatch(html, /traffic-counter\.js|privacy-traffic\.js|cansu-umami-loader\.js|<script[^>]+src="https?:/i);
}
for (const path of ['/en/birth-chart', '/en/birth-chart/']) {
  const old = await call(path + '?date=2000-01-15&time=00%3A30&city=Istanbul');
  assert.equal(old.status, 303);
  assert.equal(old.headers.get('location'), origin + '/en/birth-chart');
  assert.match(old.headers.get('cache-control'), /no-store/);
}
const en = routes[1];
const oversized = await call(en, { date: '2000-01-15', city: 'x'.repeat(2100) });
assert.equal(oversized.status, 413);
assert.match(oversized.headers.get('cache-control'), /no-store/);
const empty = await call(en, {});
assert.match(await empty.text(), /role="alert"/);
assert.equal(renderedUtc(await (await call(en, {date:'2000-07-01',time:'12:30',city:'New York'})).text()), '2000-07-01T16:30:00.000Z');
for (const fields of [
  {date:'2026-03-08',time:'02:30',city:'New York'},
  {date:'2026-11-01',time:'01:30',city:'New York'},
  {date:'2000-02-30',time:'12:30',city:'New York'},
  {date:'2000-01-15',time:'24:00',city:'New York'},
  {date:'2000-01-15',time:'00:30',city:'Istanbul, US'},
  {date:'2000-01-15',time:'00:30',city:'Not a real city'}
]) {
  const result = await call(en, fields);
  const html = await result.text();
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /id="natal-results"/);
}
const unknown = await (await call(en, {date:'2000-07-01',city:'New York',unknown_time:'1'})).text();
assert.match(unknown, /approximate/i);
assert.equal(renderedUtc(unknown), '2000-07-01T16:00:00.000Z');
assert.doesNotMatch(unknown, /Moon in .*?: Emotional Core|Ascendant in .*?: Outer Mask/);
assert.match(await (await call('/en')).text(), /traffic-counter\.js/);
console.log('Natal privacy and time audit passed: five locales, local midnight and summer offset, DST gap/fold, invalid input, unknown time, legacy URLs, no-store/noindex and no tracking.');
