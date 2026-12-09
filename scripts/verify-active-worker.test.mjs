import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyActiveRelease } from './verify-active-worker.mjs';

const tag = 'a'.repeat(40) + '-48380932261-1';
const newId = '7c57a138-865e-462e-af68-80a8b6f65bb5';
const oldId = '9cb83663-3c76-44d1-a43f-ded1856c8310';
const deployed = (id, percentage = 100) => ({ version_id: id, percentage });
const version = (id = newId, actual = tag) => ({ id, annotations: { 'workers/tag': actual } });
const api = (versions, ver = version()) => async path => {
  if (path === '/deployments') return { deployments: [{ versions }] };
  assert.match(path, /^\/versions\//);
  return ver;
};

test('requires the exact release at 100 percent', async () => {
  assert.equal(await verifyActiveRelease({ expectedTag: tag, request: api([deployed(newId)]) }), newId);
});
test('does not accept an old attempt for the same commit', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: tag, request: api([deployed(oldId)], version(oldId, tag.replace(/-1$/, '-2'))) }), /tag/);
});
test('rejects split traffic even if the candidate receives most traffic', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: tag, request: api([deployed(newId, 99), deployed(oldId, 1)]) }), /100%/);
});
test('rejects a tag on a different version object', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: tag, request: api([deployed(oldId)], version()) }), /version/);
});
test('fails closed if there is no active deployment', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: tag, request: async () => ({ deployments: [] }) }), /100%/);
});
test('does not make requests for an invalid expected release tag', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: '', request: () => assert.fail('unexpected request') }), /tag/);
});
test('an authorization failure cannot pass', async () => {
  await assert.rejects(verifyActiveRelease({ expectedTag: tag, request: async () => { throw new Error('HTTP 403'); } }), /403/);
});
