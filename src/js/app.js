import { AI } from './ai/gemini.js';
import { $, PLAY, au } from './base/dom.js';
import { born, greet, lift, page } from './base/pages.js';
import { before, reload } from './base/pull.js';
import { DB, LIB, S, all, byId, get, openDb, save2, sweep } from './base/store.js';
import { dlg, say, sheet } from './base/ui.js';
import { render } from './library/view.js';
import { face, modes, optLabel, skip } from './player/bar.js';
import { load, toggle } from './player/engine.js';
import { LOG, heard, keepLog } from './player/log.js';
import { at } from './player/place.js';
import { resetQueue, setQueue } from './player/queue.js';

export const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

export let ask = null;

/* written into the page by build.mjs, from package.json; an open app reads the same line on the server to learn of an update */
export const VERSION = +VER;

export let asked = 0;

/* true, false, or null when the server cannot be reached */
export const newer = async () => {
  try {
    const x = (await (await fetch('index.html', { cache: 'no-store' })).text()).match(/const VER='(\d+)'/);
    return x ? +x[1] > VERSION : null;
  } catch {
    return null;
  }
};

export const offer = () => say('وصل تحديث جديد', reload, true, 'تحديث');

export const news = async () => {
  if (AI.job || document.hidden || Date.now() - asked < 6e5) return;
  asked = Date.now();
  if (await newer()) offer();
};

export const leave = () => {
  if (S.cur) {
    S.pos = at();
    save2();
  }
  if (heard) keepLog();
};

export const install = () => {
  if (ask) {
    ask.prompt();
    ask = null;
    return;
  }
  sheet(
    '<h2>تثبيت التطبيق</h2><p>على iPhone: افتح هذه الصفحة في Safari، واضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».</p><p>على Android: افتح قائمة Chrome، ثم اختر «تثبيت التطبيق».</p><p>ثبّته قبل إضافة أغانيك، لأن التطبيق المثبّت على iPhone له مكتبة منفصلة عن Safari.</p>',
    {},
  );
};

export function init() {
  $('inst').hidden = !!alone;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ask = e;
  });
  addEventListener('appinstalled', () => {
    $('inst').hidden = true;
  });
  $('inst').onclick = install;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {}
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  document.addEventListener('visibilitychange', news);
  setInterval(news, 36e5);
  setTimeout(news, 2e4); // the page may have come from the phone's own copy
  addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|BUTTON/.test(e.target.tagName) || dlg.open) return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggle();
    } else if (e.key === 'ArrowRight') skip(10);
    else if (e.key === 'ArrowLeft') skip(-10);
  });
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
  {
    const p = S.page;
    S.page = 'play';
    page('play');
    S.page = p;
  }
  $('pp').innerHTML = $('mp').innerHTML = PLAY;
  modes();
  optLabel();
  au.volume = S.vol;
  render();
  face();
  (async () => {
    const t0 = S.t || 0;
    DB.open = await openDb();
    try {
      LIB.songs = await all('tracks');
      LIB.lists = await all('lists');
      LOG.days = (await get('audio', '_stats'))?.d || {};
      if (!AI.key) AI.key = (await get('audio', '_key'))?.k || '';
      const k = (await get('audio', '_state'))?.s;
      if (k && (k.t || 0) > t0) {
        Object.assign(S, k);
        modes();
        optLabel();
        au.volume = S.vol;
        $('sort').value = S.sort;
      }
    } catch {}
    if (!DB.open) say('المتصفح لا يسمح بالحفظ هنا، ستبقى الأغاني حتى إغلاق الصفحة');
    if (S.cur && !byId(S.cur)) S.cur = null;
    render();
    page(before?.page || (!LIB.songs.length ? 'lib' : S.cur ? (S.page === 'lib' ? 'lib' : 'play') : 'lib'), true);
    if (S.cur) {
      let sq = null;
      try {
        sq = JSON.parse(localStorage.getItem('shareet-q'));
      } catch {}
      resetQueue(S.cur);
      try {
        const [a, b] = sq.map((x) => x.filter(byId));
        if (a.includes(S.cur)) {
          setQueue(a, b);
        }
      } catch {}
      DB.booted = true;
      const d = byId(S.cur).dur;
      greet();
      await load(S.cur, !!before?.on, d && S.pos > d - 2 && S.pos < d + 3 ? 0 : S.pos);
    } else greet();
    DB.booted = true;
    // a phone may refuse to go on playing without a tap
    if (before?.on)
      setTimeout(() => {
        if (au.paused) say('اضغط زر التشغيل للمتابعة من المكان نفسه');
      }, 1500);
    setTimeout(lift, before ? 0 : Math.max(0, 1300 - (Date.now() - born)));
    if (DB.open) sweep();
    document.fonts?.ready.then(face);
  })();
}
