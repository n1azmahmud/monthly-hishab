import { json, configured, checkPassword, sessionCookie } from '../lib/auth.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!configured()) return json({ error: 'setup' }, 500);
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(body?.password ?? '')) return json({ error: 'password' }, 401);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie() });
};

export const config = {
  path: '/api/login',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
