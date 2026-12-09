import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const tagFormat = /^[a-f0-9]{40}-\d+-\d+$/;
const versionFormat = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export async function verifyActiveRelease({ expectedTag, request }) {
  if (!tagFormat.test(expectedTag || '')) throw new Error('Missing or invalid expected release tag.');
  const response = await request('/deployments');
  const active = response?.deployments?.[0]?.versions;
  if (!Array.isArray(active) || active.length !== 1 || active[0]?.percentage !== 100) {
    throw new Error('Expected exactly one active Worker version at 100% traffic.');
  }

  const id = active[0].version_id;
  if (!versionFormat.test(id || '')) throw new Error('Cloudflare did not return a valid active version ID.');
  const version = await request('/versions/' + id);
  if (version?.id !== id) throw new Error('Cloudflare returned details for a different version.');
  if (version.annotations?.['workers/tag'] !== expectedTag) {
    throw new Error('The active Worker does not have this run’s expected release tag.');
  }
  return id;
}

async function main() {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token, EXPECTED_RELEASE_TAG: expectedTag } = process.env;
  if (!/^[a-f0-9]{32}$/i.test(account || '') || !token) throw new Error('Cloudflare release credentials are missing.');
  if (!tagFormat.test(expectedTag || '')) throw new Error('Missing or invalid expected release tag.');

  const root = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/workers/scripts/mythborn';
  const request = async path => {
    const response = await fetch(root + path, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Cloudflare deployment lookup returned HTTP ' + response.status + '.');
    const body = await response.json();
    if (body.success !== true || !body.result) throw new Error('Cloudflare did not return a successful deployment lookup.');
    return body.result;
  };

  for (let attempt = 1; ; attempt++) {
    try {
      const id = await verifyActiveRelease({ expectedTag, request });
      console.log('Verified Cloudflare Worker ' + id + ' at 100% with release tag ' + expectedTag + '.');
      return;
    } catch (error) {
      if (attempt === 5 || /HTTP (401|403)\b/.test(error.message)) throw error;
      await delay(2500);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
