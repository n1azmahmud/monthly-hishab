import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const DAYS = 90;
const password = () => {
  const p = process.env.HISHAB_PASSWORD || '';
  return p.length >= 16 ? p : null;
};
const sign = (exp, p) => createHmac('sha256', p).update('hishab-session:' + exp).digest('hex');
const same = (a, b) => {
  const h = (s) => createHash('sha256').update(String(s)).digest();
  return timingSafeEqual(h(a), h(b));
};

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

export const configured = () => !!password();
export const checkPassword = (given) => !!password() && same(given, password());

// The cookie is signed with the password, so changing the password signs out every device.
export const sessionCookie = () => {
  const exp = Date.now() + DAYS * 864e5;
  return `hishab=${exp}.${sign(exp, password())}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
};

export const signedIn = (req) => {
  const p = password();
  const m = /(?:^|;\s*)hishab=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get('cookie') || '');
  return !!(p && m && +m[1] > Date.now() && same(m[2], sign(m[1], p)));
};
