import { AI } from '../ai/gemini.js';
import { leave } from '../app.js';
import { $, au } from './dom.js';
import { S } from './store.js';
import { JOBS, dlg, say } from './ui.js';
import { VIEW } from '../library/view.js';

/* Pulling a page down from its top reloads the app. The installed app has no such gesture of its own, because only #main scrolls. */
const FULL = 64, // how far the page must come down
  MAX = 104;

/* what the next opening should bring back: the page, and whether a song was playing */
export const before = (() => {
  try {
    const x = JSON.parse(sessionStorage.getItem('shareet-before'));
    sessionStorage.removeItem('shareet-before');
    return x;
  } catch {
    return null;
  }
})();

export const reload = () => {
  const on = !!S.cur && !au.paused;
  leave();
  try {
    sessionStorage.setItem('shareet-before', JSON.stringify({ page: S.page, on }));
  } catch {}
  location.reload();
};

export function init() {
  const m = $('main'),
    box = $('pull'),
    reel = box.querySelector('svg'),
    word = box.querySelector('span');
  let from = null, // where the finger came down, while it may still become a pull
    on = false,
    far = 0,
    going = false;
  const put = (y) => {
      far = y;
      m.style.transform = y ? `translateY(${y}px)` : '';
      reel.style.transform = `rotate(${y * 4}deg)`;
      word.textContent = going ? 'يُعاد التحميل' : y >= FULL ? 'أفلت لإعادة التحميل' : 'اسحب لإعادة التحميل';
    },
    back = () => {
      from = null;
      on = false;
      if (box.hidden || going) return;
      m.classList.add('ease');
      put(0);
      setTimeout(() => {
        if (on || going) return;
        m.classList.remove('ease');
        box.hidden = true;
      }, 220);
    };
  m.addEventListener(
    'touchstart',
    (e) => {
      if (going) return;
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      if (
        e.touches.length > 1 ||
        m.scrollTop > 0 ||
        dlg.open ||
        VIEW.sel ||
        typing ||
        e.target.closest('input, textarea, select, #sk')
      )
        return back();
      from = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    { passive: true },
  );
  m.addEventListener(
    'touchmove',
    (e) => {
      if (!from || going) return;
      const x = e.touches[0].clientX - from.x,
        y = e.touches[0].clientY - from.y;
      if (!on) {
        if (Math.abs(x) < 5 && Math.abs(y) < 5) return;
        // sideways, upwards, or the page is already being scrolled by the phone
        if (y < Math.abs(x) || !e.cancelable) return void (from = null);
        on = true;
        m.classList.remove('ease');
        box.hidden = false;
      }
      e.preventDefault();
      put(Math.min(MAX, Math.max(0, y - 5) / 2));
    },
    { passive: false },
  );
  m.addEventListener('touchend', () => {
    if (!on || far < FULL) return back();
    if (JOBS.size || AI.job) {
      say('انتظر حتى تكتمل العملية الجارية');
      return back();
    }
    going = true;
    m.classList.add('ease');
    box.classList.add('go');
    put(FULL);
    setTimeout(reload, 350);
  });
  m.addEventListener('touchcancel', back);
}
