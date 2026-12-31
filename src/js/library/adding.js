import { AI } from '../ai/gemini.js';
import { autoTag } from '../ai/tagging.js';
import { $ } from '../base/dom.js';
import { DB, LIB, S, mem, put, tx } from '../base/store.js';
import { done, prog, say } from '../base/ui.js';
import { render } from './view.js';
import { load } from '../player/engine.js';
import { enqueue, prep, resetQueue } from '../player/queue.js';

export const text = (b, enc, i = 0) => {
  let d;
  if (enc === 1 || enc === 2) {
    const be = enc === 2 || (b[0] === 254 && b[1] === 255);
    d = new TextDecoder(be ? 'utf-16be' : 'utf-16le').decode(b);
  } else if (enc === 3) d = new TextDecoder().decode(b);
  else {
    const hi = b.filter((x) => x > 127).length;
    try {
      d = new TextDecoder('utf-8', { fatal: true }).decode(b);
    } catch {
      d = new TextDecoder(hi > b.length * 0.35 ? 'windows-1256' : 'windows-1252').decode(b);
    }
  }
  return (d.split('\0')[i] || '').replace(/^[\uFEFF\uFFFE]/, '').trim();
};

export const id3 = (u) => {
  const o = {};
  if (u[0] !== 73 || u[1] !== 68 || u[2] !== 51) return o;
  const v = u[3],
    sy = (p) => (u[p] << 21) | (u[p + 1] << 14) | (u[p + 2] << 7) | u[p + 3],
    end = Math.min(u.length, 10 + sy(6));
  let p = 10;
  if (u[5] & 64 && v > 2) p += v === 4 ? sy(10) : 4 + (((u[10] << 24) | (u[11] << 16) | (u[12] << 8) | u[13]) >>> 0);
  const h = v === 2 ? 6 : 10;
  while (p + h < end && u[p]) {
    const id = String.fromCharCode(...u.subarray(p, p + (v === 2 ? 3 : 4))),
      n =
        v === 2
          ? (u[p + 3] << 16) | (u[p + 4] << 8) | u[p + 5]
          : v === 4
            ? sy(p + 4)
            : ((u[p + 4] << 24) | (u[p + 5] << 16) | (u[p + 6] << 8) | u[p + 7]) >>> 0;
    if (n <= 0 || p + h + n > end) break;
    const b = u.subarray(p + h, p + h + n);
    p += h + n;
    const k = {
      TIT2: 'title',
      TT2: 'title',
      TPE1: 'artist',
      TP1: 'artist',
      TALB: 'album',
      TAL: 'album',
      TRCK: 'no',
      TRK: 'no',
    }[id];
    if (k) o[k] = text(b.subarray(1), b[0]);
    else if (id === 'USLT' || id === 'ULT') o.lrc = text(b.subarray(4), b[0], 1);
    else if (id === 'APIC' || id === 'PIC') {
      let q = id === 'PIC' ? 4 : b.indexOf(0, 1) + 1;
      q++;
      if (b[0] === 1 || b[0] === 2) {
        while (q + 1 < b.length && (b[q] || b[q + 1])) q += 2;
        q += 2;
      } else q = b.indexOf(0, q) + 1;
      if (!o.pic) o.pic = b.slice(q);
    }
  }
  return o;
};

export const mp4 = (u) => {
  const o = {},
    d = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const walk = (s, e) => {
    while (s + 8 <= e) {
      let n = d.getUint32(s),
        h = 8;
      const id = String.fromCharCode(...u.subarray(s + 4, s + 8));
      if (n === 1 && s + 16 <= e) {
        n = Number(d.getBigUint64(s + 8));
        h = 16;
      }
      if (n === 0) n = e - s;
      if (n < h || s + n > e) return;
      if (['moov', 'udta', 'ilst'].includes(id)) walk(s + h, s + n);
      else if (id === 'meta') walk(s + h + 4, s + n);
      else {
        const k = {
          '\u00a9nam': 'title',
          '\u00a9ART': 'artist',
          '\u00a9alb': 'album',
          covr: 'pic',
          trkn: 'no',
          '\u00a9lyr': 'lrc',
        }[id];
        if (k && n > 24) {
          const m = d.getUint32(s + 8),
            b = u.slice(s + 24, s + 8 + m);
          o[k] = k === 'pic' ? b : k === 'no' ? b[3] : new TextDecoder().decode(b).trim();
        }
      }
      s += n;
    }
  };
  walk(0, u.length);
  return o;
};

export const thumb = async (b) => {
  const url = URL.createObjectURL(new Blob([b]));
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const c = document.createElement('canvas'),
      z = 300,
      k = Math.max(z / im.width, z / im.height);
    c.width = c.height = z;
    c.getContext('2d').drawImage(im, (z - im.width * k) / 2, (z - im.height * k) / 2, im.width * k, im.height * k);
    return c.toDataURL('image/jpeg', 0.82);
  } catch {
    return '';
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const length = (blob) =>
  new Promise((r) => {
    const a = new Audio(),
      u = URL.createObjectURL(blob);
    let done = (x) => {
      done = () => {};
      clearTimeout(k);
      a.removeAttribute('src');
      URL.revokeObjectURL(u);
      r(x);
    };
    const k = setTimeout(() => done(0), 5000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => done(-1);
    a.src = u;
  });

export const MIME = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
};

export const VID = /^(mp4|mov|m4v|webm|mkv)$/;

export const shot = (f) =>
  new Promise((r) => {
    const v = document.createElement('video'),
      u = URL.createObjectURL(f),
      k = setTimeout(() => end(''), 6000);
    let end = (x) => {
      end = () => {};
      clearTimeout(k);
      v.removeAttribute('src');
      v.load();
      URL.revokeObjectURL(u);
      r(x);
    };
    v.muted = v.playsInline = true;
    v.preload = 'auto';
    v.onloadeddata = () => {
      v.currentTime = Math.min(20, (v.duration || 0) * 0.2);
    };
    v.onerror = () => end('');
    v.onseeked = () => {
      try {
        const w = v.videoWidth,
          h = v.videoHeight,
          z = 300,
          k = Math.max(z / w, z / h);
        if (!w) return end('');
        const c = document.createElement('canvas');
        c.width = c.height = z;
        c.getContext('2d').drawImage(v, (z - w * k) / 2, (z - h * k) / 2, w * k, h * k);
        end(c.toDataURL('image/jpeg', 0.82));
      } catch {
        end('');
      }
    };
    v.src = u;
  });

export async function sound(f, step) {
  const M = await import('./vendor/mediabunny.min.mjs'),
    input = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw Object.assign(new Error(), { name: 'NoSound' });
  const output = new M.Output({
    format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new M.BufferTarget(),
  });
  const opus =
    ((await track.getCodec?.()) ?? track.codec) === 'opus' && !new Audio().canPlayType('audio/mp4; codecs="opus"');
  const c = await M.Conversion.init({ input, output, video: { discard: true }, audio: opus ? { codec: 'aac' } : {} });
  if (!c.isValid) throw new Error('convert');
  c.onProgress = step;
  await c.execute();
  return output.target.buffer;
}

export async function add(files) {
  files = [...files];
  let ok = 0,
    dup = 0,
    bad = 0,
    mute = 0,
    full = false;
  for (const [n, f] of files.entries()) {
    prog('add', 'إضافة الأغاني', n / files.length, null, `${n + 1} من ${files.length}`);
    if (LIB.songs.some((t) => t.file === f.name && (t.orig || t.size) === f.size)) {
      dup++;
      continue;
    }
    try {
      const ext = f.name.split('.').pop().toLowerCase(),
        video = VID.test(ext) || (f.type.startsWith('video/') && !MIME[ext]);
      let buf,
        type = MIME[ext] || f.type || 'audio/mpeg',
        art = '';
      if (video) {
        let l = 0;
        buf = await sound(f, (p) => {
          if (p - l > 0.04) {
            l = p;
            prog('add', 'استخراج الصوت من الفيديو', (n + p) / files.length, null, `${n + 1} من ${files.length}`);
          }
        });
        type = 'audio/mp4';
        art = await shot(f);
      } else buf = await f.arrayBuffer();
      const u = new Uint8Array(buf);
      const dur = await length(new Blob([buf], { type }));
      if (dur < 0) {
        bad++;
        continue;
      }
      let g = {};
      try {
        g = u[4] === 102 && u[5] === 116 ? mp4(u) : id3(u);
      } catch {}
      const base = f.name
          .replace(/\.[^.]+$/, '')
          .replace(/\s*\[[\w-]{11}\]$/, '')
          .replace(/_/g, ' ')
          .trim(),
        m = base.match(/^(.+?)\s+-\s+(.+)$/);
      const t = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        file: f.name,
        size: buf.byteLength,
        orig: f.size,
        type,
        dur,
        title: g.title || (m && !g.artist ? m[2] : base),
        artist: g.artist || (m ? m[1] : ''),
        album: g.album || '',
        no: parseInt(g.no) || 0,
        lrc: g.lrc || '',
        art: g.pic ? await thumb(g.pic) : art,
        fav: false,
        plays: 0,
        added: Date.now() + n,
      };
      const a = { id: t.id, buf };
      if (DB.open)
        await tx(['tracks', 'audio'], 'readwrite', (x) => {
          x.objectStore('tracks').put(t);
          x.objectStore('audio').put(a);
        });
      else {
        mem.tracks.set(t.id, t);
        mem.audio.set(t.id, a);
      }
      LIB.songs.push(t);
      ok++;
      if (LIB.lists.find((l) => l.id === S.view)) {
        const l = LIB.lists.find((l) => l.id === S.view);
        l.ids.push(t.id);
        await put('lists', l);
      }
      if (!S.cur) {
        resetQueue(t.id);
        await load(t.id, false);
      } else {
        enqueue(t.id);
      }
      render();
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') {
        full = true;
        break;
      }
      e && e.name === 'NoSound' ? mute++ : bad++;
    }
  }
  done('add');
  prep();
  try {
    navigator.storage?.persist?.();
  } catch {}
  say(
    full
      ? `امتلأت المساحة المتاحة. أُضيف ${ok} من ${files.length}`
      : [`أُضيف ${ok}`, dup && `مكرر ${dup}`, mute && `بلا صوت ${mute}`, bad && `تعذّرت قراءة ${bad}`]
          .filter(Boolean)
          .join('، '),
  );
  if (ok && AI.key && S.auto !== false && !AI.job) autoTag(LIB.songs.slice(-ok));
}

export function init() {
  $('file').onchange = async (e) => {
    const f = [...e.target.files];
    if (f.length) await add(f);
    e.target.value = '';
  };
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer.files.length) add(e.dataTransfer.files);
  });
}
