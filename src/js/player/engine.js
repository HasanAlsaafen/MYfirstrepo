import { $, PAUSE, PLAY, au } from '../base/dom.js';
import { S, byId, get, put, save, save2 } from '../base/store.js';
import { UI, say } from '../base/ui.js';
import { autoClip } from '../couplets/suggest.js';
import { mark, visible } from '../library/view.js';
import { awake, cue } from '../lyrics/screen.js';
import { face, fr, optLabel, tick, total } from './bar.js';
import { clipBar, clipCue, clipEnd, clipGo, clipOff, pvs } from './clips.js';
import { dropCut } from './cuts.js';
import { listen } from './log.js';
import { at, cpc, go2, jump, regain, settle } from './place.js';
import { nextId, prep, resetQueue } from './queue.js';
import { P } from './state.js';

export const urlOf = async (id) => {
  const a = await get('audio', id),
    t = byId(id);
  return a && t ? URL.createObjectURL(new Blob([a.buf], { type: t.type })) : null;
};

/* The next song is fetched early (prep), so that the change happens at once with the screen locked. */
export async function load(id, go, pos = 0, keep) {
  if (!keep) clipOff(true);
  const turn = ++P.turn;
  let url;
  if (P.ready?.id === id) {
    url = P.ready.url;
    P.ready = null;
  } else {
    url = await urlOf(id);
    if (turn !== P.turn) {
      url && URL.revokeObjectURL(url);
      return;
    }
  }
  if (!url) return say('ملف هذه الأغنية غير موجود');
  putSound(id, url, { go, pos, seek: !!pos });
}

/* The one place where the player is given a new sound: a whole song, or a couplet's own (`cut`), which begins `off` seconds into the song. */
export function putSound(id, url, { go, pos, seek, off = 0, cut = false }) {
  const old = P.url;
  Object.assign(P, {
    url: cut ? null : url,
    cut,
    off,
    want: seek ? pos : null,
    tries: 0,
    slips: 0,
    second: -1,
    counted: !!P.run,
  });
  S.cur = id;
  S.pos = pos;
  save2();
  au.src = url;
  au.defaultPlaybackRate = au.playbackRate = S.rate;
  if (go) start();
  if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
  face();
  mark();
  prep();
  clipBar();
}

export const start = () =>
  au.play().catch((e) => {
    if (e.name === 'NotSupportedError') say('هذا النوع من الملفات لا يعمل على جهازك');
  });

export const toggle = () => {
  if (!S.cur) {
    const v = visible();
    if (v[0]) {
      resetQueue(v[0].id);
      load(v[0].id, true);
    } else say('أضف أغنية أولًا');
    return;
  }
  au.paused ? start() : au.pause();
};

export const next = () => {
  if (P.run) {
    if (P.home || P.run.q.length < 2) return clipOff();
    return clipGo((P.run.i + 1) % P.run.q.length);
  }
  const id = nextId() || P.queue[0];
  if (id) load(id, true);
};

export const prev = () => {
  if (P.run) {
    const c = cpc();
    return at() > c.a + 4 || !P.run.i ? jump(c.a) : clipGo(P.run.i - 1);
  }
  const i = P.queue.indexOf(S.cur);
  if (at() > 4 || i < 1) {
    go2(0);
    return;
  }
  load(P.queue[i - 1], true);
};

/* after a long sleep the phone may have dropped the song: load it again once, at the same place */
export let revived = 0;

/* the first sound after opening must be allowed by the tap itself, before the cutting starts */
export let sounded = false;

export const allow = () => {
  if (!sounded && au.paused && au.getAttribute('src')) au.load();
};

/* nothing in the player */
export const empty = () => {
  P.turn++;
  P.want = null;
  au.pause();
  au.removeAttribute('src');
  au.load();
  S.cur = null;
  S.pos = 0;
  save2();
};

export const snooze = () => {
  if (typeof P.sleep === 'number' && Date.now() >= P.sleep) {
    P.sleep = null;
    if (P.home) P.home.on = false;
    au.pause();
    say('انتهى المؤقّت وتوقّف التشغيل');
  }
  optLabel();
};

export function init() {
  au.onended = () => {
    if (P.run) return clipEnd();
    if (P.sleep === 'end') {
      P.sleep = null;
      optLabel();
      tick();
      return;
    }
    if (S.rep === 2) {
      jump(0);
      start();
      return;
    }
    const id = nextId();
    if (id === S.cur && id) {
      jump(0);
      start();
    } else if (id) load(id, true);
    else {
      S.pos = 0;
      P.slips = 0;
      save2();
    }
  };
  au.onplay = au.onpause = () => {
    const p = !au.paused;
    if (p) regain();
    document.body.classList.toggle('playing', p);
    $('pp').innerHTML = $('mp').innerHTML = p ? PAUSE : PLAY;
    if ($('lp')) {
      $('lp').innerHTML = p ? PAUSE : PLAY;
      $('lp').setAttribute('aria-label', p ? 'إيقاف مؤقت' : 'تشغيل');
    }
    cue();
    clipCue();
    awake();
    pvs();
    if (UI.trimmer) UI.trimmer.run();
    $('pp').setAttribute('aria-label', p ? 'إيقاف مؤقت' : 'تشغيل');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'playing' : 'paused';
    S.pos = at();
    save2();
  };
  au.onerror = () => {
    if (!au.getAttribute('src')) return;
    if (S.cur && Date.now() - revived > 2e4) {
      revived = Date.now();
      if (P.run && P.cut) {
        dropCut(S.cur, cpc());
        return clipGo(P.run.i, at(), document.body.classList.contains('playing'));
      }
      return load(S.cur, document.body.classList.contains('playing'), at(), !!P.run);
    }
    say('تعذّر تشغيل هذا الملف');
  };
  au.addEventListener('playing', () => {
    sounded = true;
  });
  au.ontimeupdate = () => {
    listen();
    settle();
    if (!au.paused) regain();
    clipCue();
    tick();
    cue();
    const t = byId(S.cur),
      c = at();
    if (t && !P.counted && !au.paused && c > Math.min(30, total() / 2)) {
      P.counted = true;
      t.plays++;
      t.last = Date.now();
      put('tracks', t).catch(() => {});
      autoClip(t);
    }
    if (S.cur && Math.floor(c) !== P.second) {
      P.second = Math.floor(c);
      S.pos = c;
      P.second % 5 ? save() : save2();
      try {
        navigator.mediaSession.setPositionState({
          duration: fr().len,
          position: Math.min(Math.max(0, c - fr().a), fr().len),
          playbackRate: au.playbackRate,
        });
      } catch {}
    }
    snooze();
  };
  au.onloadedmetadata = tick;
  setInterval(() => {
    if (typeof P.sleep === 'number') snooze();
  }, 5000);
  if ('mediaSession' in navigator)
    for (const [a, f] of [
      ['play', start],
      ['pause', () => au.pause()],
      ['nexttrack', next],
      ['previoustrack', prev],
      ['seekto', (e) => go2(fr().a + e.seekTime)],
    ])
      try {
        navigator.mediaSession.setActionHandler(a, f);
      } catch {}
}
