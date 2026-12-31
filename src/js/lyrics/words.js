import { $ } from '../base/dom.js';
import { byId, get, put } from '../base/store.js';
import { UI, say } from '../base/ui.js';
import { fitTimes, onsets, pcm } from './listening.js';
import { arrow, cue, lyrics } from './screen.js';

export const parse = (x) => {
  let off = 0;
  const a = [],
    plain = [];
  for (const l of String(x || '').split(/\r?\n/)) {
    const o = l.match(/^\[offset:\s*([+-]?\d+)/i);
    if (o) {
      off = +o[1] / 1000;
      continue;
    }
    if (/^\[[a-z#]+:.*\]$/i.test(l.trim())) continue;
    const m = [...l.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)],
      w = l.replace(/\[\d+:\d+(?:[.:]\d+)?\]|<\d+:\d+(?:\.\d+)?>/g, '').trim();
    if (m.length) for (const k of m) a.push({ t: Math.max(0, +k[1] * 60 + +k[2].replace(':', '.') - off), w });
    else if (w) plain.push({ w });
  }
  return a.length ? { timed: true, a: a.sort((x, y) => x.t - y.t) } : { timed: false, a: plain };
};

export const stamp = (x) =>
  `[${String(Math.floor(x / 60)).padStart(2, '0')}:${(Math.floor((x % 60) * 100) / 100).toFixed(2).padStart(5, '0')}]`;

export const toLrc = (a) => a.map((l) => stamp(l.t) + l.w).join('\n');

/* what the listener sees, in time order: sung lines, and dots where the music plays alone */
export function plan(a) {
  const o = [];
  if (a[0]?.t > 5) o.push({ t: 0, to: a[0].t });
  a.forEach((l, i) => {
    const z = a[i + 1]?.t;
    if (!l.w) {
      if (z - l.t > 3 && o.at(-1)?.to !== z) o.push({ t: l.t, to: z });
      return;
    }
    o.push({ t: l.t, w: l.w });
    const est = l.t + Math.min(8, Math.max(4, 1 + l.w.length * 0.18));
    if (z - est > 5 && a[i + 1].w) o.push({ t: est, to: z });
  });
  return o;
}

export let LN = null;

export const linesOf = (t) => {
  if (!t?.lrc) return null;
  if (LN?.id === t.id && LN.src === t.lrc) return LN;
  const p = parse(t.lrc);
  return (LN = { id: t.id, src: t.lrc, a: p.a, it: p.timed ? plan(p.a) : null });
};

export const setOff = (x, ms) =>
  (ms ? `[offset:${ms > 0 ? '+' : ''}${ms}]\n` : '') + String(x).replace(/^\s*\[offset:[^\]]*\][ \t]*\r?\n?/gim, '');

export const offOf = (x) => +(String(x).match(/^\s*\[offset:\s*([+-]?\d+)/im)?.[1] || 0);

/* Gemini's times are good to about a second. The song itself says exactly when each line begins, so older lyrics are fitted to it once, on the phone. */
export const tuned = new Set();

export async function fine(t) {
  if (tuned.has(t.id) || t.dur > 1800) return;
  tuned.add(t.id);
  const src = t.lrc;
  try {
    const p = parse(setOff(src, 0)),
      w = p.a.filter((l) => l.w);
    if (!p.timed || !w.length) return;
    const a = await get('audio', t.id),
      d = a && (await pcm(a.buf));
    if (!d) return;
    const u = await onsets(d),
      y = fitTimes(
        w.map((l) => l.t),
        u,
      );
    if (t.lrc !== src || !byId(t.id)) return;
    t.lrc = setOff(toLrc(w.map((l, i) => ({ t: y[i], w: l.w }))), offOf(src));
    t.fine = true;
    await put('tracks', t);
    if (UI.lyrics?.it && UI.lyrics.id === t.id) {
      const on = UI.lyrics.on,
        top = UI.lyrics.box.scrollTop,
        tm = !$('sheet').querySelector('.tm').hidden;
      lyrics(tm);
      if (!on) {
        UI.lyrics.on = false;
        UI.lyrics.box.scrollTop = top;
        arrow();
      }
      say('ضُبط توقيت الكلمات على الصوت');
    } else cue();
  } catch {}
}
