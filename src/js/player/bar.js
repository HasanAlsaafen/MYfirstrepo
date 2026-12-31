import { $, COL, NOTE, au, color, esc, fmt } from '../base/dom.js';
import { bars, page } from '../base/pages.js';
import { LIB, S, byId, save } from '../base/store.js';
import { UI, dlg, say, sheet } from '../base/ui.js';
import { setFav } from '../library/songs.js';
import { cue, lyrics } from '../lyrics/screen.js';
import { inSheet } from './clips.js';
import { next, prev, toggle } from './engine.js';
import { at, cpc, go2 } from './place.js';
import { nextSheet, prep, resetQueue } from './queue.js';
import { P } from './state.js';

export const fr = () => {
  const c = cpc();
  return c ? { a: c.a, len: c.b - c.a } : { a: 0, len: total() };
};

export const total = () => (!P.cut && isFinite(au.duration) && au.duration) || byId(S.cur)?.dur || 0;

export function tick() {
  const f = fr(),
    d = f.len,
    c = Math.max(0, at() - f.a),
    p = d ? Math.min(1, c / d) : 0;
  if (inSheet())
    for (const e of $('sheet').querySelectorAll('.pg'))
      e.style.width = e.parentNode.dataset.k === P.run?.key ? p * 100 + '%' : 0;
  if (!P.drag) {
    $('seek').value = p * 1000;
    $('seek').style.setProperty('--p', p * 100 + '%');
    $('now').textContent = fmt(c);
  }
  $('dur').textContent = fmt(d);
  $('mini').firstElementChild.style.width = p * 100 + '%';
  const r = (x) => Math.sqrt(24 * 24 + x * (62 * 62 - 24 * 24));
  $('r1').setAttribute('r', r(1 - p));
  $('r2').setAttribute('r', r(p));
  $('seek').setAttribute('aria-valuetext', fmt(c) + ' من ' + fmt(d));
  if ($('ls') && !P.drag) bar2(p, c, d);
  const t = byId(S.cur),
    x = at();
  $('qk').classList.toggle('on', !!t?.clips?.some((k) => x >= k.a - 0.5 && x < k.b));
}

export function bar2(p, c, d) {
  $('ls').value = p * 1000;
  $('ls').style.setProperty('--p', p * 100 + '%');
  $('ln').textContent = fmt(c);
  $('ld').textContent = fmt(d);
}

export function optLabel() {
  const s =
    P.sleep === 'end'
      ? 'نهاية الأغنية'
      : P.sleep
        ? `بعد ${Math.max(1, Math.ceil((P.sleep - Date.now()) / 60000))} د`
        : S.rate !== 1
          ? `×${S.rate}`
          : 'المؤقّت';
  if ($('optl').textContent !== s) $('optl').textContent = s;
  $('opt').classList.toggle('on', !!P.sleep);
}

export function fit(el, s, w) {
  const put = (x) => (el.textContent = '\u2068' + x + '\u2069'); // a name like «7 Rings» keeps its own direction
  put(s);
  let n = s.length;
  while (n > 1 && el.getComputedTextLength() > w) put(s.slice(0, --n).trim() + '…');
}

export function face() {
  const t = byId(S.cur),
    art = t?.art,
    x = art ? 304 : 364;
  $('art').toggleAttribute('hidden', !art);
  $('art').style.display = art ? '' : 'none';
  if (art) $('art').firstChild.setAttribute('href', art);
  $('tt').setAttribute('x', x);
  $('ta').setAttribute('x', x);
  fit($('tt'), t ? t.title : 'شريطك فارغ', x - 40);
  fit($('ta'), t ? t.artist || 'فنان غير معروف' : 'أضف أغانيك من الهاتف', x - 40);
  $('stripe').setAttribute('fill', t ? color(t) : COL[0]);
  $('fav').classList.toggle('on', !!t?.fav);
  $('fav').firstChild.classList.toggle('f', !!t?.fav);
  $('fav').setAttribute('aria-pressed', !!t?.fav);
  if (UI.lyrics && UI.lyrics.id !== S.cur) {
    t ? lyrics() : dlg.close();
  }
  cue();
  $('mt').innerHTML = t
    ? `<span class="th" style="background-color:${color(t)};${t.art ? `background-image:url(${t.art})` : ''}">${t.art ? '' : NOTE}</span><div><strong dir="auto" style="text-align:right">${esc(t.title)}</strong><small dir="auto" style="text-align:right">${esc(t.artist || 'فنان غير معروف')}</small></div>`
    : '';
  bars();
  tick();
  if (t && 'mediaSession' in navigator)
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: cpc()?.w?.split('\n')[0] || t.title,
        artist: cpc() ? [t.title, t.artist].filter(Boolean).join('، ') : t.artist,
        album: t.album,
        artwork: art ? [{ src: art, sizes: '300x300', type: 'image/jpeg' }] : [],
      });
    } catch {}
}

export function optSheet() {
  const m = typeof P.sleep === 'number' ? Math.ceil((P.sleep - Date.now()) / 60000) : 0;
  au.volume = S.vol < 1 ? S.vol : 0.99;
  const canVol = au.volume < 1;
  au.volume = S.vol;
  const o = (a, v, n, on) => `<button data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${n}</button>`;
  sheet(
    `<h2>المؤقّت والسرعة</h2><h3>إيقاف التشغيل بعد${m ? ` (بقي ${m} دقيقة)` : ''}</h3><div class="opts">${[15, 30, 45, 60].map((x) => o('s', x, x + ' دقيقة')).join('')}${o('s', 'end', 'نهاية الأغنية', P.sleep === 'end')}${o('s', 0, 'بلا مؤقّت', !P.sleep)}</div><h3>سرعة التشغيل</h3><div class="opts" dir="ltr">${[0.75, 1, 1.25, 1.5, 2].map((x) => o('r', x, x + '×', S.rate === x)).join('')}</div>${canVol ? `<h3>مستوى الصوت</h3><div dir="ltr"><input type="range" id="vol" min="0" max="100" value="${S.vol * 100}" style="--p:${S.vol * 100}%" aria-label="مستوى الصوت"></div>` : ''}<h3 id="used"></h3>`,
    {
      s(v) {
        P.sleep = v === 'end' ? 'end' : +v ? Date.now() + v * 60000 : null;
        dlg.close();
        optLabel();
        if (P.sleep) say('ضُبط المؤقّت');
      },
      r(v) {
        S.rate = +v;
        au.defaultPlaybackRate = au.playbackRate = S.rate;
        save();
        optLabel();
        optSheet();
      },
    },
  );
  if ($('vol'))
    $('vol').oninput = (e) => {
      S.vol = e.target.value / 100;
      au.volume = S.vol;
      e.target.style.setProperty('--p', e.target.value + '%');
      save();
    };
  $('used').textContent =
    `حجم أغانيك على الجهاز: ${(LIB.songs.reduce((a, t) => a + t.size, 0) / 1048576).toFixed(0)} ميغابايت`;
}

export const modes = () => {
  $('shuf').classList.toggle('on', S.shuffle);
  $('shuf').setAttribute('aria-pressed', S.shuffle);
  $('rep').classList.toggle('on', !!S.rep);
  $('rep').lastChild.hidden = S.rep !== 2;
  $('rep').setAttribute('aria-label', ['التكرار متوقف', 'تكرار الكل', 'تكرار الأغنية'][S.rep]);
};

export const peek = (v) => {
  $('seek').value = v * 1000;
  $('seek').style.setProperty('--p', v * 100 + '%');
  $('now').textContent = fmt(v * fr().len);
};

export const spotAt = (v) => {
  const f = fr();
  return f.a + v * f.len - (P.run && v > 0.99 ? 0.4 : 0);
};

export const grab = (k, peek) => {
  let v = 0;
  const put = (e) => {
    const b = k.getBoundingClientRect();
    v = Math.min(1, Math.max(0, (e.clientX - b.left - 10) / (b.width - 20)));
    peek(v);
  };
  const end = () => {
    if (!P.drag) return;
    P.drag = false;
    k.classList.remove('drag');
    go2(spotAt(v));
  };
  k.onpointerdown = (e) => {
    if (!S.cur || e.button) return;
    e.preventDefault();
    P.drag = true;
    k.classList.add('drag');
    try {
      k.setPointerCapture(e.pointerId);
    } catch {}
    put(e);
  };
  k.onpointermove = (e) => {
    if (P.drag) put(e);
  };
  k.onpointerup = k.onpointercancel = k.onlostpointercapture = end;
};

export const skip = (d) => {
  if (!S.cur) return;
  const c = cpc();
  go2(c ? Math.max(c.a, Math.min(at() + d, c.b - 0.4)) : Math.min(at() + d, Math.max(0, total() - 1)));
};

export function init() {
  $('pp').onclick = $('mp').onclick = toggle;
  $('next').onclick = $('mn').onclick = next;
  $('prev').onclick = prev;
  $('shuf').onclick = () => {
    S.shuffle = !S.shuffle;
    save();
    modes();
    resetQueue(S.cur, P.source);
    say(S.shuffle ? 'التشغيل العشوائي يعمل' : 'التشغيل بالترتيب');
  };
  $('rep').onclick = () => {
    S.rep = (S.rep + 1) % 3;
    save();
    modes();
    prep();
    say(['التكرار متوقف', 'تكرار الكل', 'تكرار الأغنية الحالية'][S.rep]);
  };
  $('fav').onclick = () => {
    const t = byId(S.cur);
    if (t) setFav(t);
  };
  $('opt').onclick = optSheet;
  grab($('sk'), peek);
  $('seek').oninput = (e) => {
    if (S.cur) go2(spotAt(e.target.value / 1000));
  };
  $('bk').onclick = () => skip(-10);
  $('fw').onclick = () => skip(10);
  $('up').onclick = nextSheet;
  $('mt').onclick = () => page('play');
  $('nx').onclick = nextSheet;
}
