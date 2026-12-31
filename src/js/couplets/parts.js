import { norm } from '../base/dom.js';
import { S, put } from '../base/store.js';
import { render } from '../library/view.js';
import { linesOf } from '../lyrics/words.js';
import { prune, swapClip } from '../player/clips.js';

export const sung = (n) => (n?.it ? n.it.map((l, i) => ({ ...l, i })).filter((l) => l.w) : []);

export const linesIn = (t) => sung(linesOf(t)).filter((l) => !t.dur || l.t < t.dur - 1);

/* a couplet from sung line i to sung line j; it ends where the next line, or the music alone, begins */
export const cutOf = (t, i, j) => {
  const n = linesOf(t),
    l = linesIn(t),
    z = n.it[l[j].i + 1],
    end = t.dur || 1e9,
    a = Math.max(0, l[i].t - 0.3);
  return {
    a,
    b: Math.min(end, Math.max(a + 2, z ? z.t - 0.08 : l[j].t + 8)),
    w: l
      .slice(i, j + 1)
      .map((x) => x.w)
      .join('\n'),
  };
};

export const snap = (t, a, b) => {
  const l = linesIn(t);
  let i = -1,
    j = -1;
  l.forEach((x, k) => {
    if (x.t <= a + 1.5) i = k;
    if (x.t < b - 1) j = k;
  });
  if (i < 0 && l[0]?.t < b) i = 0;
  return i >= 0 && j >= i && l[i].t > a - 12
    ? cutOf(t, i, j)
    : {
        a: Math.max(0, a),
        b,
        w: l
          .filter((x) => x.t >= a && x.t < b)
          .map((x) => x.w)
          .join('\n'),
      };
};

export async function keepClip(t, c, old) {
  t.clips = (t.clips || []).filter((x) => x.id !== old?.id);
  const k = {
    id: old?.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    a: c.a,
    b: c.b,
    w: c.w || '',
    n: old?.n || Date.now(),
  };
  t.clips.push(k);
  if (old) swapClip(k);
  await put('tracks', t);
  if (S.view === 'clips' || S.page === 'ai') render();
  return k;
}

export const hasClip = (t, c) =>
  (t.clips || []).some((k) => Math.min(k.b, c.b) - Math.max(k.a, c.a) > 0.7 * Math.min(k.b - k.a, c.b - c.a));

/* The whole song as couplets, [first line, last line, name?]: lines that stand together, split where the music plays alone or the singer waits, and never too long. A division the listener or Gemini has made is kept in t.parts. */
export function partsOf(t) {
  const l = linesIn(t),
    n = l.length;
  if (!n) return [];
  if (t.parts?.n === n) return t.parts.p;
  const it = linesOf(t).it,
    d = l
      .slice(1)
      .map((z, i) => z.t - l[i].t)
      .sort((a, b) => a - b),
    usual = Math.max(1, d[d.length >> 1] || 5),
    f = l.map((x) =>
      norm(x.w)
        .replace(/[^\p{L}\p{N} ]/gu, '')
        .trim(),
    );
  const back = (i) =>
      f[i].length > 3 &&
      f.some(
        (x, j) =>
          j !== i && x === f[i] && f[j - 1] !== f[i - 1] && (f[j + 1] === f[i + 1] || i === n - 1 || j === n - 1),
      ),
    pause = (i) =>
      Math.min(3, Math.max(0, ((l[i].t - l[i - 1].t) / usual - 1) * 1.4)) +
      (it[l[i - 1].i + 1]?.to ? 1 : 0) +
      (back(i) ? 1.2 : 0);
  const size = [0, 2.4, 0.7, 0.6, 0, 0.5, 0.4, 1.2, 1.4],
    best = [0],
    from = [0];
  for (let e = 1; e <= n; e++) {
    best[e] = 1e9;
    for (let k = 1; k <= 8 && k <= e; k++) {
      const s = e - k,
        c = best[s] + size[k] + (s ? 0.6 - pause(s) : 0);
      if (c < best[e]) {
        best[e] = c;
        from[e] = s;
      }
    }
  }
  const o = [];
  for (let e = n; e > 0; e = from[e]) o.unshift([from[e], e - 1]);
  return o;
}

export function nameParts(t, p) {
  const l = linesIn(t),
    f = p.map((x) =>
      norm(l[x[0]].w)
        .replace(/[^\p{L}\p{N} ]/gu, '')
        .trim(),
    );
  let k = 0;
  return p.map((x, i) => x[2] || (f[i] && f.indexOf(f[i]) !== f.lastIndexOf(f[i]) ? 'اللازمة' : 'كوبليه ' + ++k));
}

export async function flip(t, c) {
  const o = savedAs(t, c);
  if (!o) return keepClip(t, c);
  prune((x) => x.c.id === o.id);
  t.clips = t.clips.filter((y) => y !== o);
  await put('tracks', t);
  if (S.view === 'clips' || S.page === 'ai') render();
}

export const savedAs = (t, c) =>
  (t.clips || []).find((k) => Math.min(k.b, c.b) - Math.max(k.a, c.a) > 0.7 * Math.max(k.b - k.a, c.b - c.a));
