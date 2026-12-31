import { $, PAUSE, PLAY, au, mix } from '../base/dom.js';
import { S, byId, get, save } from '../base/store.js';
import { dlg, say } from '../base/ui.js';
import { sugBar } from '../couplets/suggest.js';
import { mark } from '../library/view.js';
import { modes, optLabel, tick } from './bar.js';
import { CUTS, ckey, cutSound } from './cuts.js';
import { allow, load, putSound, start } from './engine.js';
import { at, cpc, jump, real } from './place.js';
import { prep } from './queue.js';
import { P } from './state.js';

/* couplets are being played from a list, not just tried */
export const inRun = () => !!P.run && !P.home;

/* couplets are being tried inside an open sheet; closing it returns to what was playing */
export const inSheet = () => P.home?.until === 'sheet';

/* leaves the couplet; unless `quiet`, the whole song goes on from the same moment */
export function clipOff(quiet) {
  if (!P.run) return;
  const on = !au.paused,
    p = at();
  P.run = null;
  if (!inSheet()) P.home = null;
  clearTimeout(P.timer);
  if (!quiet && S.cur) return load(S.cur, on, p);
  clipBar();
}

export async function clipGo(i, pos, go = true) {
  const me = P.run,
    x = me.q[i];
  if (!byId(x.t)) return clipOff();
  me.i = i;
  const turn = ++P.turn;
  let v = CUTS.get(ckey(x.t, x.c));
  if (P.cut && S.cur === x.t && v && au.src === v.url) {
    me.wait = false;
    jump(pos ?? x.c.a);
    go ? start() : au.pause();
    prep();
    return clipBar();
  }
  if (!v) {
    me.wait = true;
    au.pause();
    clipBar();
    v = await cutSound(x.t, x.c).catch(() => null);
    if (turn !== P.turn || P.run !== me) return;
    me.wait = false;
  }
  if (v) return putSound(x.t, v.url, { go, pos: pos ?? x.c.a, seek: !!pos, off: v.off, cut: true });
  if (await get('audio', x.t)) return load(x.t, go, pos ?? x.c.a, true);
  clipOff(true);
  say('ملف هذه الأغنية غير موجود');
}

/* couplets that are gone (deleted, or their song was) leave the running list; the one playing gives way to its whole song */
export function prune(gone) {
  const z = P.home ? P.home.run : P.run;
  if (!z) return;
  const cur = z.q[z.i];
  if (gone(cur)) {
    if (P.home) P.home.run = null;
    else clipOff();
    return;
  }
  z.q = z.q.filter((x) => !gone(x));
  z.i = z.q.indexOf(cur);
  if (!P.home) {
    prep();
    clipBar();
  }
}

/* an edited couplet takes the place of the old one wherever it is waiting to be played */
export const swapClip = (k) => {
  for (const z of [P.run, P.home?.run]) for (const y of z?.q || []) if (y.c.id === k.id) y.c = k;
};

/* back to what was playing before a couplet was tried, as it was */
export function goHome() {
  const h = P.home;
  P.home = null;
  if (!h) return;
  P.turn++;
  if (!byId(h.id)) {
    clipOff(true);
    return au.pause();
  }
  if (h.run) {
    P.run = h.run;
    return clipGo(h.run.i, h.pos, h.on);
  }
  load(h.id, h.on, h.pos);
}

export const leaveSheet = () => {
  if (inSheet()) goHome();
};

/* the person chose something else to play: nothing to return to */
export const stay = () => {
  P.home = null;
  P.turn++;
};

export function clipEnd() {
  const { a } = cpc(),
    rest = () => {
      au.pause();
      jump(a);
    };
  if (inSheet()) {
    rest();
    return clipBar();
  }
  if (P.sleep === 'end') {
    P.sleep = null;
    optLabel();
    return rest();
  }
  if (P.home) return goHome();
  if (S.rep === 2) return clipGo(P.run.i);
  if (P.run.i + 1 < P.run.q.length) return clipGo(P.run.i + 1);
  if (S.rep === 1) return clipGo(0);
  rest();
}

/* stops at the end of the couplet itself; ticks come four times a second, so a timer covers the last stretch */
export function clipCue() {
  clearTimeout(P.timer);
  const c = cpc();
  if (!c || P.cut || P.run.wait || au.paused || P.want !== null || real() > c.b + 1) return;
  const l = c.b - at();
  if (l <= 0.03) return clipEnd();
  if (l < 0.7) P.timer = setTimeout(clipCue, Math.max(15, (l / au.playbackRate) * 1000));
}

export function clipBar() {
  const c = cpc();
  $('cp').hidden = !c || inSheet();
  document.body.classList.toggle('clip', !!c);
  $('cl1').classList.toggle('on', S.rep === 2);
  $('cl1').setAttribute('aria-pressed', S.rep === 2);
  if (c)
    $('cp').querySelector('span').textContent = P.home
      ? 'معاينة كوبليه'
      : P.run.q.length > 1
        ? `كوبليه ${P.run.i + 1} من ${P.run.q.length}`
        : 'كوبليه من الأغنية';
  sugBar();
  mark();
  tick();
  pvs();
}

/* play buttons inside sheets follow what is really playing */
export const pvs = () => {
  for (const b of $('sheet').querySelectorAll('[data-pv]')) {
    const on = inSheet() && P.run?.key === b.dataset.pv && (!au.paused || !!P.run.wait);
    if (b.dataset.on === String(on)) continue;
    b.dataset.on = on;
    const ic = b.querySelector('.ic');
    if (ic) {
      ic.innerHTML = on ? PAUSE : PLAY;
      b.setAttribute('aria-pressed', on);
    } else {
      b.innerHTML = (on ? PAUSE : PLAY) + (b.classList.contains('pp') ? '' : on ? 'إيقاف' : 'استمع');
      b.setAttribute('aria-label', on ? 'إيقاف' : 'استمع');
    }
  }
};

/* trying a couplet inside a sheet; the same button again pauses it */
export const hearIt = (t, c, key) => {
  if (!inSheet() || P.run?.key !== key) return preview(t, c, key);
  if (P.run.wait) return;
  au.paused ? start() : au.pause();
};

/* the cards are about to change under the one being tried */
export const hush = () => {
  if (!inSheet() || !P.run?.key) return;
  P.run.key = '';
  P.run.wait = false;
  P.turn++;
  au.pause();
};

export const playClips = (q, i = 0) => {
  allow();
  if (S.shuffle && q.length > 1) {
    const f = q[i];
    q = [f, ...mix(q.filter((x) => x !== f))];
    i = 0;
  }
  P.home = null;
  P.run = { q, i };
  clipGo(i);
};

export const preview = (t, c, key = '') => {
  allow();
  P.home ??= S.cur || dlg.open ? { id: S.cur, pos: at(), on: !au.paused, run: P.run } : null;
  if (P.home) P.home.until = dlg.open ? 'sheet' : 'end';
  P.run = { q: [{ t: t.id, c }], i: 0, key };
  clipGo(0);
};

export function init() {
  $('cl2').onclick = () => {
    if (S.rep === 2) {
      S.rep = 0;
      modes();
    }
    clipOff();
    save();
  };
  $('cl1').onclick = () => {
    S.rep = S.rep === 2 ? 0 : 2;
    save();
    modes();
    prep();
    clipBar();
    say(S.rep === 2 ? 'يتكرر هذا الكوبليه' : 'توقف التكرار');
  };
}
