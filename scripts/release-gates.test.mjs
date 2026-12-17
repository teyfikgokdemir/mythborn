import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/analytics-router.js';
import { validateDiscovery } from './validate-discovery.mjs';

const tag = '0123456789abcdef0123456789abcdef01234567-12345678-2';
const env = { ENVIRONMENT: 'production', VERSION_METADATA: { tag } };
const fetchRelease = (bindings, method = 'GET') =>
  worker.fetch(new Request('https://mythborn.co/api/_release', { method }), bindings, {});

test('production release probe reports the exact uncached Cloudflare version tag', async () => {
  const response = await fetchRelease(env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { tag });
});

test('production release probe does not pass for an untagged deployment', async () => {
  const response = await fetchRelease({ ENVIRONMENT: 'production' });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('a query parameter cannot supply a missing or malformed release tag', async () => {
  const response = await worker.fetch(new Request('https://mythborn.co/api/_release?expected='+tag),
    { ENVIRONMENT:'production', VERSION_METADATA:{tag:'invalid'} }, {});
  assert.equal(response.status,503);
  assert.equal(response.headers.get('x-robots-tag'),'noindex');
});

test('production migration and Worker deploy steps fail the workflow on error', async () => {
  const workflow = await readFile(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  for (const name of ['Apply production D1 migrations', 'Deploy to Cloudflare Workers']) {
    const step = workflow.split(/\n(?= +-[ ]name:)/).find(block => block.includes('- name: ' + name));
    assert.ok(step, name + ' step missing');
    assert.doesNotMatch(step, /continue-on-error:/, name + ' must stop production workflow on error');
  }
});

test('AI discovery rejects malformed entries even when valid JSON', () => {
  const body = JSON.stringify({
    specVersion: '1.0',
    host: { identifier: 'https://mythborn.co', documentationUrl: 'https://mythborn.co/yaklasim' },
    entries: [{ identifier: 'not-an-air-identifier', displayName: 'Test', url: 'https://mythborn.co/' }],
  });
  assert.match(validateDiscovery('/.well-known/ard.json', body, 'application/json').join(' '), /AIR identifier/);
});

test('draft PRs run quality checks without deploying a Cloudflare preview', async () => {
  const [preview, quality] = await Promise.all([
    readFile(new URL('../.github/workflows/preview.yml', import.meta.url), 'utf8'),
    readFile(new URL('../.github/workflows/quality.yml', import.meta.url), 'utf8'),
  ]);
  assert.ok(preview.includes("if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'"));
  assert.match(preview, /needs: audit/);
  assert.match(quality, /pull_request:/);
  assert.match(quality, /run: npm run check/);
  assert.match(quality, /run: npm run build/);
});

test('production checks dependencies before the first Cloudflare mutation', async () => {
  const workflow = await readFile(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const audit = workflow.indexOf('npm audit --audit-level=high');
  const migration = workflow.indexOf('run: npx wrangler d1 migrations apply');
  assert.ok(audit !== -1 && audit < migration, 'production dependency gate must precede Cloudflare writes');
});

test('an attempted preview D1 migration stops the preview on error', async () => {
  const workflow = await readFile(new URL('../.github/workflows/preview.yml', import.meta.url), 'utf8');
  const step = workflow.split(/\n(?= +-[ ]name:)/).find(block => block.includes('- name: Apply preview D1 migrations'));
  assert.ok(step);
  assert.doesNotMatch(step, /continue-on-error:/);
});
