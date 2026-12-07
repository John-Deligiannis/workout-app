/* Storage: IndexedDB on the device (with a localStorage copy as a fallback),
   photos as blobs in IndexedDB, and, when running as a Claude artifact,
   a private per-person mirror in the artifact database. */
const Store = (() => {
  let idb = null;
  const LS_KEY = 'overload-state-v1';
  function openIDB() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('overload', 1);
        rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos'); };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => res(null);
        rq.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
  }
  function op(store, mode, fn) {
    return new Promise(res => {
      if (!idb) return res(null);
      try {
        const t = idb.transaction(store, mode);
        const r = fn(t.objectStore(store));
        t.oncomplete = () => res(r ? r.result : null);
        t.onerror = () => res(null);
        t.onabort = () => res(null);
      } catch (e) { res(null); }
    });
  }
  async function init() {
    idb = await openIDB();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  }
  async function load() {
    let txt = await op('kv', 'readonly', s => s.get('state'));
    if (!txt) { try { txt = localStorage.getItem(LS_KEY); } catch (e) {} }
    if (!txt) return null;
    try { return JSON.parse(txt); } catch (e) { return null; }
  }
  function serialize(state) {
    return JSON.stringify(state, (k, v) => (k === '_rev' ? undefined : v));
  }
  let timer = null, pending = null;
  function save(state) {
    pending = state;
    clearTimeout(timer);
    timer = setTimeout(flush, 350);
  }
  async function flush() {
    if (!pending) return;
    const st = pending; pending = null;
    const txt = serialize(st);
    await op('kv', 'readwrite', s => s.put(txt, 'state'));
    try { if (txt.length < 4.5e6) localStorage.setItem(LS_KEY, txt); } catch (e) {}
    remoteSave(st);
  }
  async function putPhoto(id, blob) { return op('photos', 'readwrite', s => s.put(blob, id)); }
  async function getPhoto(id) { return op('photos', 'readonly', s => s.get(id)); }
  async function delPhoto(id) { return op('photos', 'readwrite', s => s.delete(id)); }
  async function clearAll() {
    await op('kv', 'readwrite', s => s.clear());
    await op('photos', 'readwrite', s => s.clear());
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
  }

  /* ---- Artifact database mirror (only when served as a Claude artifact) ---- */
  let remote = null;
  const sent = {};
  const chains = {};
  function monthKey(ts) { const d = new Date(ts); return 'w-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function chunks(state) {
    const core = {};
    for (const [k, v] of Object.entries(state)) if (k !== 'workouts' && k !== '_rev') core[k] = v;
    const months = {};
    for (const w of state.workouts || []) (months[monthKey(w.start)] = months[monthKey(w.start)] || []).push(w);
    const out = {};
    for (const [k, ws] of Object.entries(months)) out[k] = JSON.stringify(ws);
    out.core = JSON.stringify({ core, months: Object.keys(months) });
    return out;
  }
  function writeDoc(key, txt, at) {
    const run = async () => {
      if (sent[key] === txt) return;
      try { await remote.db.doc(remote.base + '/' + key).set({ json: txt, at }); sent[key] = txt; }
      catch (e) { if (e && (e.code === 'revoked' || e.code === 'not_granted' || e.code === 'invalid_argument')) remote = null; }
    };
    chains[key] = (chains[key] || Promise.resolve()).then(run, run);
    return chains[key];
  }
  let rtimer = null, rpending = null;
  function remoteSave(state) {
    if (!remote) return;
    rpending = state;
    clearTimeout(rtimer);
    rtimer = setTimeout(() => {
      if (!remote || !rpending) return;
      const st = rpending; rpending = null;
      const c = chunks(st);
      const at = st.updatedAt || Date.now();
      const keys = Object.keys(c).filter(k => k !== 'core');
      Promise.all(keys.map(k => writeDoc(k, c[k], at))).then(() => remote && writeDoc('core', c.core, at));
    }, 1500);
  }
  async function connectRemote(getLocal, onRemoteNewer) {
    if (!window.claude || typeof window.claude.use !== 'function') return false;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return false;
      const id = await user.id();
      if (!id) return false;
      remote = { db, base: 'data/users/' + id };
      const snap = await db.doc(remote.base + '/core').get();
      const local = getLocal();
      if (snap.exists) {
        const body = snap.data();
        const parsed = JSON.parse(body.json);
        if ((body.at || 0) > (local.updatedAt || 0)) {
          const st = parsed.core;
          st.workouts = [];
          for (const m of parsed.months || []) {
            const ms = await db.doc(remote.base + '/' + m).get();
            if (ms.exists) { const d = ms.data(); sent[m] = d.json; st.workouts.push(...JSON.parse(d.json)); }
          }
          sent.core = body.json;
          onRemoteNewer(st);
          return true;
        }
      }
      remoteSave(local);
      return true;
    } catch (e) { remote = null; return false; }
  }
  function isRemote() { return !!remote; }

  /* ---- Files out ---- */
  const bridge = () => (window.AndroidBridge && typeof window.AndroidBridge.saveFile === 'function') ? window.AndroidBridge : null;
  async function saveFile(name, mime, text) {
    const b = bridge();
    if (b) { b.saveFile(name, mime, text); return 'android'; }
    if (window.claude && typeof window.claude.use === 'function') {
      try {
        const dl = await window.claude.use('downloads');
        if (dl) { await dl.save({ filename: name, data: text }); return 'artifact'; }
      } catch (e) { if (e && e.code) return 'declined'; }
    }
    try {
      const url = URL.createObjectURL(new Blob([text], { type: mime }));
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
      return 'browser';
    } catch (e) { return 'failed'; }
  }
  return { init, load, save, flush, putPhoto, getPhoto, delPhoto, clearAll, connectRemote, isRemote, saveFile, bridge };
})();
