import { $, au, esc, fmt, rest } from '../base/dom.js';
import { S, get } from '../base/store.js';
import { UI, act, dlg, say, sheet } from '../base/ui.js';
import { keepClip, linesIn } from './parts.js';
import { pickClip } from './screen.js';
import { sugBar } from './suggest.js';
import { pcm } from '../lyrics/listening.js';
import { linesOf } from '../lyrics/words.js';
import { hearIt, inSheet, preview, pvs } from '../player/clips.js';
import { at, cpc } from '../player/place.js';

export let PK = null;

export async function peaks(t) {
  if (PK?.id === t.id) return PK.p;
  if (t.dur > 1800) return null;
  const a = await get('audio', t.id),
    d = a && (await pcm(a.buf));
  if (!d) return null;
  const x = d.getChannelData(0),
    w = Math.round(d.sampleRate / 10),
    n = Math.ceil(x.length / w),
    p = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) {
    let e = 0,
      m = Math.min(x.length, (i + 1) * w);
    for (let j = i * w; j < m; j += 4) e += x[j] * x[j];
    p[i] = Math.sqrt(e / (w / 4));
    if (p[i] > top) top = p[i];
    if (i % 1500 === 0) await rest();
  }
  for (let i = 0; i < n; i++) p[i] /= top || 1;
  PK = { id: t.id, p };
  return p;
}

/* the sound itself with two handles; a handle settles on the beginning of a line when it comes near one */
export function trimmer(t, c, set) {
  const box = $('tr'),
    cv = box.firstElementChild,
    g = cv.getContext('2d'),
    max = t.dur || c.b + 30,
    ls = linesIn(t).map((l) => Math.max(0, l.t - 0.3));
  let W = 1,
    p = null,
    w0,
    w1,
    h = null,
    raf = 0;
  const frame = () => {
      const pad = Math.max(6, (c.b - c.a) * 0.35);
      w0 = Math.max(0, c.a - pad);
      w1 = Math.min(max, c.b + pad);
    },
    X = (x) => ((x - w0) / (w1 - w0)) * W,
    Tm = (x) => w0 + (x / W) * (w1 - w0);
  const draw = () => {
    const k = devicePixelRatio || 1;
    W = box.clientWidth;
    if (!W) return;
    if (cv.width !== Math.round(W * k)) {
      cv.width = Math.round(W * k);
      cv.height = Math.round(104 * k);
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, 104);
    const a = X(c.a),
      b = X(c.b);
    g.fillStyle = '#0f5159';
    g.fillRect(a, 0, b - a, 104);
    for (let x = 2; x < W; x += 5) {
      const u = Tm(x + 1.5),
        v = p ? p[Math.min(p.length - 1, Math.floor(u * 10))] : 0.12,
        z = Math.max(3, v * 78);
      g.fillStyle = x + 1.5 >= a && x + 1.5 <= b ? '#ff8a72' : '#3f7378';
      g.fillRect(x, 52 - z / 2, 3, z);
    }
    g.fillStyle = '#ffd9cf';
    for (const l of ls)
      if (l > w0 && l < w1) {
        g.beginPath();
        g.arc(X(l), 98, 2.2, 0, 7);
        g.fill();
      }
    for (const [x, d] of [
      [a, 1],
      [b, -1],
    ]) {
      g.fillStyle = '#ff5a3c';
      g.fillRect(x - (d > 0 ? 0 : 4), 0, 4, 104);
      g.beginPath();
      g.arc(x + d * 2, 52, 13, 0, 7);
      g.fill();
      g.fillStyle = '#fff3ee';
      g.fillRect(x + d * 2 - 4, 46, 2, 12);
      g.fillRect(x + d * 2 + 2, 46, 2, 12);
    }
    if (inSheet() && S.cur === t.id && cpc()) {
      const x = X(at());
      if (x >= 0 && x <= W) {
        g.fillStyle = '#fff3ee';
        g.fillRect(x - 1, 0, 2, 104);
      }
    }
  };
  const run = () => {
    cancelAnimationFrame(raf);
    const f = () => {
      if (UI.trimmer !== me) return;
      draw();
      if (!au.paused && inSheet()) raf = requestAnimationFrame(f);
    };
    f();
  };
  const pt = (e) => e.clientX - cv.getBoundingClientRect().left;
  box.onpointerdown = (e) => {
    if (e.button) return;
    e.preventDefault();
    const x = pt(e),
      a = Math.abs(x - X(c.a)),
      b = Math.abs(x - X(c.b));
    if (Math.min(a, b) > 34) {
      if (x > X(c.a) && x < X(c.b)) preview(t, { ...c, a: Tm(x) }, 'ed');
      return;
    }
    h = a <= b ? 'a' : 'b';
    try {
      box.setPointerCapture(e.pointerId);
    } catch {}
    if (inSheet() && !au.paused) au.pause();
  };
  box.onpointermove = (e) => {
    if (!h) return;
    let x = Tm(Math.min(W, Math.max(0, pt(e))));
    const n = ls.find((l) => Math.abs(X(l) - X(x)) < 9);
    if (n !== undefined) x = n + (h === 'b' ? 0.2 : 0);
    set(h, x, true);
    draw();
  };
  box.onpointerup = box.onpointercancel = () => {
    if (!h) return;
    const k = h;
    h = null;
    frame();
    draw();
    preview(t, k === 'a' ? { ...c } : { ...c, a: Math.max(c.a, c.b - 3) }, 'ed');
  };
  const me = {
    run,
    draw: () => {
      frame();
      draw();
    },
  };
  UI.trimmer = me;
  frame();
  draw();
  peaks(t)
    .then((x) => {
      p = x;
      if (UI.trimmer === me) draw();
    })
    .catch(() => {});
}

export function clipEdit(t, c, old) {
  c = { a: c.a, b: c.b, w: c.w || '' };
  const max = t.dur || 1e9,
    side = (k, n) =>
      `<div><button data-a="mv" data-v="${k}-0.5" aria-label="${n}: أبكر نصف ثانية"><svg class="i" viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button><b><small>${n}</small><span id="c${k}">${fmt(c[k])}</span></b><button data-a="mv" data-v="${k}0.5" aria-label="${n}: أبعد نصف ثانية"><svg class="i" viewBox="0 0 24 24"><path d="M6 12h12M12 6v12"/></svg></button></div>`;
  const set = (k, x, soft) => {
    x = Math.min(max, Math.max(0, x));
    if (k === 'a' ? x > c.b - 2 : x < c.a + 2) return soft ? 0 : say('أقصر كوبليه ثانيتان');
    c[k] = x;
    $('c' + k).textContent = fmt(x);
    $('cd').textContent = Math.round(c.b - c.a) + ' ثانية';
    const l = linesIn(t).filter((z) => z.t >= c.a - 0.5 && z.t < c.b - 0.5);
    if (linesOf(t)?.it) {
      c.w = l.map((z) => z.w).join('\n');
      $('cw').hidden = !c.w;
      $('cw').textContent = c.w;
    }
  };
  sheet(
    `<h2>${old ? 'تعديل الكوبليه' : 'كوبليه جديد'}</h2><p>${esc(t.title)}، <span id="cd">${Math.round(c.b - c.a)} ثانية</span></p><p class="vs" id="cw" dir="auto" ${c.w ? '' : 'hidden'}>${esc(c.w)}</p><div class="tr" id="tr" dir="ltr"><canvas></canvas></div><div class="two2" dir="ltr">${side('a', 'البداية')}<button class="pp" data-a="h" data-pv="ed"></button>${side('b', 'النهاية')}</div><p style="font-size:14px;color:var(--dim)">اسحب المقبضين لتحديد المقطع. تسمع النتيجة عند رفع إصبعك.</p>` +
      (linesOf(t)?.it ? act('l', 'اختياره بالأسطر') : '') +
      '<button class="go st" data-a="ok">حفظ</button>',
    {
      mv(v) {
        set(v[0], c[v[0]] + +v.slice(1));
        UI.trimmer?.draw();
      },
      h() {
        hearIt(t, { ...c }, 'ed');
      },
      l() {
        pickClip(t, old);
      },
      async ok() {
        await keepClip(t, c, old);
        dlg.close();
        sugBar();
        say(old ? 'حُفظ التعديل' : 'حُفظ الكوبليه');
      },
    },
  );
  trimmer(t, c, set);
  pvs();
}
