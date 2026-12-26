// Connects the page to /api/data. It offers the small db/user/downloads interface index.html uses.
(() => {
  const BASE = 'data/users/me/lists/';
  const meta = { fromCache: false, hasPendingWrites: false };
  const copy = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
  let docs = {}, loaded = false, busy = 0;
  const listeners = [];
  const fire = () => loaded && listeners.forEach((f) => f());

  async function call(url, body) {
    let r;
    try {
      r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    } catch { throw { code: 'unavailable' }; }
    if (r.status === 401 && url !== '/api/login') { signIn(); throw { code: 'unavailable' }; }
    if (!r.ok) throw { code: 'unavailable', status: r.status };
    return r.json();
  }
  async function load() {
    const before = busy;
    const r = await call('/api/data');
    if (busy !== before) return; // a save happened meanwhile: keep the newer copy
    docs = r.docs; loaded = true; fire();
  }
  const retry = () => load().catch(() => { if (!loaded && !box) setTimeout(retry, 5000); });

  let box = null;
  function signIn() {
    if (box) return;
    box = document.createElement('dialog');
    box.innerHTML = '<form><h2>Sign in</h2><label class="f">Password<input type="password" id="pw" autocomplete="current-password" required></label><p class="err" role="alert"></p><div class="end"><button class="btn">Open my hishab</button></div></form>';
    box.addEventListener('cancel', (e) => e.preventDefault());
    box.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = box.querySelector('.err'), btn = box.querySelector('button');
      err.textContent = ''; btn.disabled = true;
      try {
        await call('/api/login', { password: box.querySelector('input').value });
        box.close(); box.remove(); box = null; retry();
      } catch (x) {
        err.textContent = x.status === 401 ? 'That password is not right.' : x.status === 429 ? 'Too many tries. Wait a minute.' : x.status === 500 ? 'HISHAB_PASSWORD is missing or shorter than 16 characters in Netlify.' : 'Could not connect. Try again.';
        btn.disabled = false;
      }
    });
    document.body.append(box); box.showModal();
  }

  const snap = (p) => ({ id: p.split('/').pop(), exists: p in docs, data: () => copy(docs[p]), metadata: meta });
  const listen = (f) => { listeners.push(f); if (loaded) setTimeout(f); };
  async function write(p, data) {
    busy++;
    const r = await call('/api/data', { path: p, data });
    busy++; docs[p] = r.doc; fire();
  }
  const doc = (full) => {
    const p = full.replace(BASE, '');
    return { get: async () => snap(p), set: (d) => write(p, d), update: (d) => write(p, d), onSnapshot: (f) => listen(() => f(snap(p))) };
  };
  const collection = (full) => {
    const c = full.replace(BASE, '') + '/';
    return { doc: (id) => doc(c + id), onSnapshot: (f) => listen(() => f({ docs: Object.keys(docs).filter((p) => p.startsWith(c)).map(snap), metadata: meta })) };
  };
  const save = async ({ filename, data }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
    a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  window.claude = { use: async (n) => ({ db: { doc, collection }, user: { id: async () => 'me' }, downloads: { save } })[n] || null };
  addEventListener('DOMContentLoaded', retry);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && loaded) load().catch(() => {}); });
})();
