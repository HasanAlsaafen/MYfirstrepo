import { aiPage } from '../ai/assistant.js';
import { alone } from '../app.js';
import { $, esc, fmt } from './dom.js';
import { S, byId, save } from './store.js';
import { VIEW, render } from '../library/view.js';
import { cue } from '../lyrics/screen.js';
import { face } from '../player/bar.js';
import { settingsPage } from '../settings.js';

/* opening screen: at least a second, and gone as soon as the library is ready or it is tapped */
export const born = Date.now();

export const lift = () => $('splash').classList.add('off');

export const greet = () => {
  const h = new Date().getHours(),
    t = byId(S.cur);
  $('sl').innerHTML =
    (h < 4 ? 'ليلة هادئة' : h < 12 ? 'صباح الخير' : 'مساء الخير') +
    (t ? `<b dir="auto">${esc(t.title)}${S.pos > 1 ? ' · ' + fmt(S.pos) : ''}</b>` : '');
};

export const spot = {};

export function page(p, top) {
  if (S.page !== p) {
    spot[S.page] = $('main').scrollTop;
    S.page = p;
    save();
  }
  document.body.dataset.p = p;
  document.querySelector('h1').textContent = { play: 'شريط', lib: 'المكتبة', ai: 'المساعد', set: 'الإعدادات' }[p];
  for (const b of $('nav').querySelectorAll('button'))
    b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (p !== 'lib' && VIEW.sel) {
    VIEW.sel = null;
    render();
  }
  bars();
  cue();
  if (p === 'play') face();
  refresh();
  $('main').scrollTop = top ? 0 : spot[p] || 0;
}

/* the pages that only report how things stand */
export const refresh = () => {
  if (S.page === 'ai') aiPage();
  if (S.page === 'set') settingsPage();
};

export const bars = () => {
  $('mini').hidden = !S.cur || S.page === 'play' || !!VIEW.sel;
  $('nav').hidden = !!VIEW.sel;
};

export function init() {
  $('splash').onclick = lift;
  /* An installed iPhone app gets a page shorter than the screen by the status bar's height, which left an empty strip under the bottom bar. The screen's own height is used instead, and the page is kept from sliding by the difference. */
  if (alone && /iPhone/.test(navigator.userAgent)) {
    const R = document.documentElement,
      full = () => {
        const up = matchMedia('(orientation:portrait)').matches,
          a = Math.max(screen.width, screen.height),
          b = Math.min(screen.width, screen.height);
        R.classList.add('ip');
        R.style.setProperty('--full', (up ? a : b) + 'px');
      },
      still = () => {
        if (scrollY && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) scrollTo(0, 0);
      };
    full();
    addEventListener('resize', full);
    addEventListener('orientationchange', () => setTimeout(full, 300));
    addEventListener('scroll', still, { passive: true });
    addEventListener('focusout', () => setTimeout(still, 120));
  }
  $('nav').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) page(b.dataset.p, b.dataset.p === S.page);
  };
}
