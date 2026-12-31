export const DB = { open: null, booted: false };

export const LIB = { songs: [], lists: [] };

export const mem = { tracks: new Map(), audio: new Map(), lists: new Map() };

export const openDb = () =>
  new Promise((r) => {
    try {
      const q = indexedDB.open('shareet', 1);
      q.onupgradeneeded = () =>
        ['tracks', 'audio', 'lists'].forEach((n) => q.result.createObjectStore(n, { keyPath: 'id' }));
      q.onsuccess = () => r(q.result);
      q.onerror = q.onblocked = () => r(null);
    } catch {
      r(null);
    }
  });

export const tx = (names, mode, fn) =>
  new Promise((ok, no) => {
    const t = DB.open.transaction(names, mode),
      q = fn(t);
    t.oncomplete = () => ok(q && q.result);
    t.onerror = t.onabort = () => no(t.error);
  });

export const put = (n, v) =>
  DB.open ? tx(n, 'readwrite', (t) => t.objectStore(n).put(v)) : (mem[n].set(v.id, v), Promise.resolve());

export const get = (n, id) =>
  DB.open ? tx(n, 'readonly', (t) => t.objectStore(n).get(id)) : Promise.resolve(mem[n].get(id));

export const all = (n) =>
  DB.open ? tx(n, 'readonly', (t) => t.objectStore(n).getAll()) : Promise.resolve([...mem[n].values()]);

export const del = (n, id) =>
  DB.open
    ? tx(n, 'readwrite', (t) => {
        t.objectStore(n).delete(id);
      })
    : (mem[n].delete(id), Promise.resolve());

export const S = { view: 'all', sort: 'new', shuffle: false, rep: 0, cur: null, pos: 0, rate: 1, vol: 1 };

export const save = () => {
  S.t = Date.now();
  try {
    localStorage.setItem('shareet', JSON.stringify(S));
  } catch {}
};

/* A second copy goes in IndexedDB, in case the phone closes the app before localStorage is written. */
export const save2 = () => {
  save();
  if (DB.open && DB.booted) put('audio', { id: '_state', s: { ...S } }).catch(() => {});
};

export const byId = (id) => LIB.songs.find((t) => t.id === id);

export const putAll = (a) =>
  DB.open
    ? tx('tracks', 'readwrite', (x) => {
        for (const t of a) x.objectStore('tracks').put(t);
      })
    : Promise.all(a.map((t) => put('tracks', t)));

/* The files themselves are erased only when the chance to undo has passed (or at the next start). */
export const sweep = () =>
  DB.open &&
  new Promise((r) => {
    const x = DB.open.transaction(['tracks', 'audio'], 'readwrite'),
      a = x.objectStore('tracks').getAllKeys();
    a.onsuccess = () => {
      const keep = new Set(a.result),
        b = x.objectStore('audio').getAllKeys();
      b.onsuccess = () => {
        for (const k of b.result) if (k[0] !== '_' && !keep.has(k)) x.objectStore('audio').delete(k);
      };
    };
    x.oncomplete = x.onerror = x.onabort = () => r();
  });

export function init() {
  try {
    Object.assign(S, JSON.parse(localStorage.getItem('shareet') || '{}'));
  } catch {}
}
