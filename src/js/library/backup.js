import { $, num } from '../base/dom.js';
import { DB, LIB, get, mem, put, tx } from '../base/store.js';
import { act, dlg, done, prog, say, sheet } from '../base/ui.js';
import { MIME } from './adding.js';
import { tidySheet } from './tidy.js';
import { render } from './view.js';
import { LOG, keepLog, stats } from '../player/log.js';
import { enqueue, prep } from '../player/queue.js';

export const backupAt = () => {
  try {
    return +localStorage.getItem('shareet-backup') || 0;
  } catch {
    return 0;
  }
};

export const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n >>> 0;
});

export const crc = (u) => {
  let c = ~0;
  for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};

export async function makeZip(step) {
  const parts = [],
    dir = [],
    enc = new TextEncoder(),
    used = new Set();
  let pos = 0;
  const d = new Date(),
    dt =
      ((((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) << 16) |
      (d.getHours() << 11) |
      (d.getMinutes() << 5);
  const file = (name, u) => {
    const n = enc.encode(name),
      h = new DataView(new ArrayBuffer(30)),
      c = new DataView(new ArrayBuffer(46)),
      k = crc(u);
    h.setUint32(0, 0x504b0304);
    c.setUint32(0, 0x504b0102);
    c.setUint16(4, 20, true);
    for (const [v, o] of [
      [h, 4],
      [c, 6],
    ]) {
      v.setUint16(o, 20, true);
      v.setUint16(o + 2, 0x800, true);
      v.setUint32(o + 6, dt >>> 0, true);
      v.setUint32(o + 10, k, true);
      v.setUint32(o + 14, u.length, true);
      v.setUint32(o + 18, u.length, true);
      v.setUint16(o + 22, n.length, true);
    }
    c.setUint32(42, pos, true);
    parts.push(new Blob([h, n, u]));
    dir.push(c, n);
    pos += 30 + n.length + u.length;
  };
  const list = [];
  for (const [i, t] of LIB.songs.entries()) {
    const a = await get('audio', t.id);
    if (!a) continue;
    const ext = t.file.split('.').pop().toLowerCase(),
      x = MIME[ext] ? ext : 'm4a',
      b =
        ((t.artist ? t.artist + ' - ' : '') + t.title)
          .replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ')
          .slice(0, 90)
          .trim() || 'song';
    let n = b,
      k = 2;
    while (used.has(n.toLowerCase())) n = b + ' ' + k++;
    used.add(n.toLowerCase());
    const path = `songs/${n}.${x}`;
    file(path, new Uint8Array(a.buf));
    list.push({ ...t, path });
    step((i + 1) / LIB.songs.length);
  }
  file(
    'library.json',
    enc.encode(
      JSON.stringify({ app: 'shareet', v: 1, made: Date.now(), tracks: list, lists: LIB.lists, stats: LOG.days }),
    ),
  );
  if (pos > 4e9) throw new Error('big');
  const size = dir.reduce((s, x) => s + x.byteLength, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x504b0506);
  e.setUint16(8, dir.length / 2, true);
  e.setUint16(10, dir.length / 2, true);
  e.setUint32(12, size, true);
  e.setUint32(16, pos, true);
  const p = (x) => String(x).padStart(2, '0');
  return new File([...parts, ...dir, e], `shareet-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.zip`, {
    type: 'application/zip',
  });
}

export async function readZip(f) {
  const tail = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer());
  let i = tail.byteLength - 22;
  while (i >= 0 && tail.getUint32(i) !== 0x504b0506) i--;
  if (i < 0) throw new Error('zip');
  const at = tail.getUint32(i + 16, true),
    d = new DataView(await f.slice(at, at + tail.getUint32(i + 12, true)).arrayBuffer()),
    m = new Map();
  for (let p = 0; p + 46 <= d.byteLength && d.getUint32(p) === 0x504b0102;) {
    const n = d.getUint16(p + 28, true),
      name = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, n));
    m.set(name, { way: d.getUint16(p + 10, true), size: d.getUint32(p + 20, true), off: d.getUint32(p + 42, true) });
    p += 46 + n + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return async (name) => {
    const x = m.get(name) || m.get([...m.keys()].find((k) => k.endsWith('/' + name)));
    if (!x) return null;
    const h = new DataView(await f.slice(x.off, x.off + 30).arrayBuffer()),
      s = x.off + 30 + h.getUint16(26, true) + h.getUint16(28, true),
      b = f.slice(s, s + x.size);
    return x.way
      ? new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()
      : b.arrayBuffer();
  };
}

export async function backup() {
  if (!LIB.songs.length) return say('لا أغاني لحفظها بعد');
  dlg.close();
  let f;
  try {
    f = await makeZip((p) => prog('zip', 'تجهيز النسخة الاحتياطية', p));
  } catch (e) {
    done('zip');
    return say(e.message === 'big' ? 'المكتبة أكبر من 4 غيغابايت، ولا تتسع في ملف واحد' : 'تعذّر تجهيز النسخة');
  }
  done('zip');
  const saved = () => {
    try {
      localStorage.setItem('shareet-backup', Date.now());
    } catch {}
    dlg.close();
    render();
    say('اكتملت النسخة الاحتياطية');
  };
  const share = !!navigator.canShare?.({ files: [f] }),
    down = () => {
      const a = document.createElement('a'),
        u = URL.createObjectURL(f);
      a.href = u;
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 6e4);
      saved();
    };
  sheet(
    `<h2>النسخة جاهزة</h2><p>${num(LIB.songs.length)}، ${(f.size / 1048576).toFixed(0)} ميغابايت. ${share ? 'اضغط «حفظ الملف»، ثم اختر «حفظ في الملفات». الأفضل أن تحفظها في iCloud Drive.' : 'احفظ الملف في مكان آمن.'}</p><button class="go" data-a="${share ? 'sh' : 'dl'}">حفظ الملف</button>` +
      (share ? act('dl', 'تنزيل مباشر بدل المشاركة') : ''),
    {
      dl: down,
      async sh() {
        try {
          await navigator.share({ files: [f] });
          saved();
        } catch (e) {
          if (e.name !== 'AbortError') say('تعذّرت المشاركة، جرّب «تنزيل مباشر»');
        }
      },
    },
  );
}

export async function restore(f) {
  dlg.close();
  let read, lib;
  prog('zip', 'قراءة النسخة الاحتياطية');
  try {
    read = await readZip(f);
    lib = JSON.parse(new TextDecoder().decode(await read('library.json')));
    if (lib.app !== 'shareet' || !Array.isArray(lib.tracks)) throw 0;
  } catch {
    done('zip');
    return say('هذا الملف ليس نسخة احتياطية من شريط');
  }
  let ok = 0,
    had = 0,
    bad = 0,
    full = false;
  const map = {};
  for (const [i, x] of lib.tracks.entries()) {
    prog('zip', 'استعادة الأغاني', i / lib.tracks.length, null, `${i + 1} من ${lib.tracks.length}`);
    const old = LIB.songs.find(
      (t) => t.id === x.id || (t.file === x.file && (t.orig || t.size) === (x.orig || x.size)),
    );
    if (old) {
      map[x.id] = old.id;
      had++;
      continue;
    }
    try {
      const buf = await read(x.path);
      if (!buf) throw 0;
      const s = (k) => String(x[k] ?? ''),
        t = {
          id: /^[a-z0-9]+$/i.test(x.id) ? x.id : Date.now().toString(36) + i,
          file: s('file'),
          size: buf.byteLength,
          orig: +x.orig || +x.size,
          type: s('type'),
          dur: +x.dur || 0,
          title: s('title'),
          artist: s('artist'),
          album: s('album'),
          no: +x.no || 0,
          art: /^data:image\/jpeg;base64,[\w+/=]+$/.test(x.art) ? x.art : '',
          fav: !!x.fav,
          plays: +x.plays || 0,
          last: +x.last || 0,
          clips: (Array.isArray(x.clips) ? x.clips : [])
            .filter((c) => c && /^[a-z0-9]+$/.test(c.id) && c.b > c.a && c.a >= 0)
            .map((c) => ({ id: c.id, a: +c.a, b: +c.b, w: String(c.w || ''), n: +c.n || 0 })),
          parts:
            x.parts &&
            Array.isArray(x.parts.p) &&
            x.parts.p.every((p) => Array.isArray(p) && p[0] >= 0 && p[1] >= p[0] && p[1] < x.parts.n)
              ? { n: +x.parts.n, p: x.parts.p.map((p) => [+p[0], +p[1], ...(p[2] ? [String(p[2])] : [])]) }
              : null,
          lrc: s('lrc'),
          auto: !!x.auto,
          fine: !!x.fine,
          genre: s('genre'),
          mood: s('mood'),
          about:
            x.about && typeof x.about.a === 'string' && Array.isArray(x.about.w)
              ? { a: x.about.a, w: x.about.w.map((p) => [String(p[0]), String(p[1])]) }
              : null,
          added: +x.added || Date.now(),
        },
        a = { id: t.id, buf };
      if (DB.open)
        await tx(['tracks', 'audio'], 'readwrite', (z) => {
          z.objectStore('tracks').put(t);
          z.objectStore('audio').put(a);
        });
      else {
        mem.tracks.set(t.id, t);
        mem.audio.set(t.id, a);
      }
      LIB.songs.push(t);
      enqueue(t.id);
      map[x.id] = t.id;
      ok++;
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') {
        full = true;
        break;
      }
      bad++;
    }
  }
  for (const l of lib.lists || []) {
    const ids = (l.ids || []).map((i) => map[i]).filter(Boolean),
      o = LIB.lists.find((z) => z.id === l.id);
    if (o) o.ids.push(...ids.filter((i) => !o.ids.includes(i)));
    else if (/^l[a-z0-9]+$/.test(l.id)) LIB.lists.push({ id: l.id, name: String(l.name), ids });
    const z = LIB.lists.find((z) => z.id === l.id);
    if (z) await put('lists', z);
  }
  for (const d in lib.stats || {})
    if (/^\d{4}-\d\d-\d\d$/.test(d))
      for (const k in lib.stats[d]) {
        const i = map[k];
        if (i) {
          const o = (LOG.days[d] ??= {});
          o[i] = Math.max(o[i] || 0, +lib.stats[d][k] || 0);
        }
      }
  keepLog();
  done('zip');
  render();
  prep();
  say(
    full
      ? `امتلأت المساحة، استُعيد ${ok}`
      : [`استُعيد ${ok}`, had && `موجود من قبل ${had}`, bad && `تعذّر ${bad}`].filter(Boolean).join('، '),
  );
}

export function manage() {
  const b = backupAt(),
    days = Math.floor((Date.now() - b) / 864e5);
  sheet(
    `<h2>إدارة المكتبة</h2><p>${num(LIB.songs.length)}، ${(LIB.songs.reduce((a, t) => a + t.size, 0) / 1048576).toFixed(0)} ميغابايت على جهازك. ${b ? `آخر نسخة احتياطية: ${days < 1 ? 'اليوم' : days === 1 ? 'أمس' : 'قبل ' + days + ' يومًا'}.` : 'لم تحفظ نسخة احتياطية بعد، وحذف التطبيق يمحو أغانيك.'}</p><button class="go" data-a="b" style="margin:0 0 12px">حفظ نسخة احتياطية</button>` +
      act('st', 'إحصاءات الاستماع') +
      act('r', 'استعادة من نسخة') +
      act('t', 'ترتيب الأسماء دون إنترنت') +
      '<input type="file" id="zip" accept=".zip,application/zip" hidden>',
    {
      b: backup,
      t: tidySheet,
      st() {
        stats(7);
      },
      r() {
        $('zip').click();
      },
    },
  );
  $('zip').onchange = (e) => {
    const f = e.target.files[0];
    if (f) restore(f);
  };
}

export function init() {
  $('set').onclick = manage;
}
