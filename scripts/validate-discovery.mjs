// Lightweight contract checks for Mythborn's public discovery resources.
const origin = 'https://mythborn.co';
const airId = /^urn:air:mythborn\.co:[a-zA-Z0-9._-]+(?::[a-zA-Z0-9._-]+)+$/;
export const discoveryPaths = ['/llms.txt', '/.well-known/ard.json', '/.well-known/ai-catalog.json', '/.well-known/agent-manifest.json', '/ai-catalog.json'];

function isSiteUrl(value) {
  if (typeof value !== 'string') return false;
  try { const url = new URL(value); return url.origin === origin && !url.username && !url.password; }
  catch { return false; }
}

export function validateDiscovery(path, body, type = '') {
  const problems = [];
  if (path === '/llms.txt') {
    if (!/^text\/(?:plain|markdown)\b/i.test(type || '')) problems.push('Expected plain text or Markdown');
    if (!/^# \S/m.test(body)) problems.push('Missing H1');
    if (![...body.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)].some(match => isSiteUrl(match[1]))) problems.push('Missing public resource link');
    return problems;
  }

  if (!/^application\/(?:[\w.+-]+\+)?json\b/i.test(type || '')) problems.push('Expected JSON Content-Type');
  let manifest;
  try { manifest = JSON.parse(body); }
  catch { return [...problems, 'Invalid JSON']; }
  if (manifest?.specVersion !== '1.0') problems.push('Unexpected manifest specVersion');
  if (manifest?.host?.identifier !== origin || !isSiteUrl(manifest?.host?.documentationUrl)) problems.push('Invalid local host identity');
  if (!Array.isArray(manifest?.entries) || !manifest.entries.length) return [...problems, 'Expected a non-empty entries array'];

  const identifiers = new Set();
  for (const [index, entry] of manifest.entries.entries()) {
    const label = 'entries[' + index + ']';
    if (!airId.test(entry?.identifier || '') || identifiers.has(entry?.identifier)) problems.push(label + ': invalid or duplicate AIR identifier');
    identifiers.add(entry?.identifier);
    if (typeof entry?.displayName !== 'string' || !entry.displayName.trim()) problems.push(label + ': missing display name');
    if (!isSiteUrl(entry?.url)) problems.push(label + ': URL is not on the production origin');
  }
  return problems;
}
