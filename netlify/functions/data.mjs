import { getStore } from '@netlify/blobs';
import { json, signedIn } from '../lib/auth.mjs';

const PATH = /^(months\/\d{4}-\d{2}|plans\/[a-z0-9]{1,40}|settings\/main)$/;
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export default async (req) => {
  if (!signedIn(req)) return json({ error: 'signin' }, 401);
  const store = getStore({ name: 'hishab', consistency: 'strong' });

  if (req.method === 'GET') {
    const { blobs } = await store.list();
    const docs = await Promise.all(blobs.map(async (b) => [b.key, await store.get(b.key, { type: 'json' })]));
    return json({ docs: Object.fromEntries(docs.filter((d) => d[1])) });
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const { path, data } = (await req.json().catch(() => null)) || {};
  if (!PATH.test(path || '') || !isObj(data) || JSON.stringify(data).length > 250000) return json({ error: 'invalid' }, 400);

  if (!path.startsWith('months/')) {
    await store.setJSON(path, data);
    return json({ doc: data });
  }

  // Months are merged entry by entry (null removes one). The etag check retries
  // if another device saved in between, so neither device's entry is lost.
  if (!isObj(data.entries)) return json({ error: 'invalid' }, 400);
  for (let i = 0; i < 6; i++) {
    const now = await store.getWithMetadata(path, { type: 'json' });
    const entries = { ...(now?.data?.entries || {}) };
    for (const [id, e] of Object.entries(data.entries)) {
      if (e === null) delete entries[id];
      else entries[id] = e;
    }
    const doc = { entries };
    const done = await store.setJSON(path, doc, now ? { onlyIfMatch: now.etag } : { onlyIfNew: true });
    if (done.modified) return json({ doc });
  }
  return json({ error: 'busy' }, 503);
};

export const config = { path: '/api/data' };
