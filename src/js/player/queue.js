import { $, esc, mix } from '../base/dom.js';
import { LIB, S, byId } from '../base/store.js';
import { act, dlg, sheet } from '../base/ui.js';
import { visible } from '../library/view.js';
import { clipGo, inRun } from './clips.js';
import { cutSound } from './cuts.js';
import { load, urlOf } from './engine.js';
import { P } from './state.js';

export function resetQueue(id, src) {
  P.source = src || visible().map((t) => t.id);
  if (id && !P.source.includes(id)) P.source = LIB.songs.map((t) => t.id);
  P.queue = S.shuffle ? [...(id ? [id] : []), ...mix(P.source.filter((x) => x !== id))] : [...P.source];
  prep();
}

/* an order made elsewhere: the assistant, or the one kept from last time */
export const setQueue = (queue, source = [...queue]) => {
  P.queue = queue;
  P.source = source;
  prep();
};

export const enqueue = (...ids) => {
  P.queue.push(...ids);
  P.source.push(...ids);
};

export const dequeue = (gone) => {
  P.queue = P.queue.filter((i) => !gone.has(i));
  P.source = P.source.filter((i) => !gone.has(i));
  prep();
};

export const playNext = (id) => {
  P.queue = P.queue.filter((i) => i !== id);
  P.queue.splice(P.queue.indexOf(S.cur) + 1, 0, id);
  prep();
};

const nextClip = () => P.run.q[P.run.i + 1] || (S.rep === 1 && !P.home ? P.run.q[0] : null);

export const nextId = () => {
  if (P.run) return nextClip()?.t || null;
  const i = P.queue.indexOf(S.cur);
  return P.queue[i + 1] || (S.rep === 1 ? P.queue[0] : null) || null;
};

export async function prep() {
  try {
    localStorage.setItem('shareet-q', JSON.stringify([P.queue, P.source]));
  } catch {}
  const id = nextId(),
    up1 = byId(id);
  $('nx').hidden = !up1;
  $('nx').firstElementChild.innerHTML = up1
    ? `التالي: <b>${esc(P.run ? (P.run.q[P.run.i + 1] || P.run.q[0]).c.w.split('\n')[0] || up1.title : up1.title)}</b>`
    : '';
  if (P.run) {
    const y = nextClip();
    if (y && !P.home && byId(y.t)) cutSound(y.t, y.c).catch(() => {});
    return;
  }
  if (P.ready?.id === id) return;
  if (P.ready) URL.revokeObjectURL(P.ready.url);
  P.ready = null;
  if (!id || id === S.cur) return;
  const url = await urlOf(id);
  if (!url) return;
  if (nextId() === id && !P.ready) P.ready = { id, url };
  else URL.revokeObjectURL(url);
}

export function nextSheet() {
  if (inRun()) {
    const u = P.run.q.slice(P.run.i + 1);
    return sheet(
      '<h2>الكوبليهات التالية</h2>' +
        (u.length
          ? u
              .map((x, i) =>
                act('g', (x.c.w.split('\n')[0] || 'مقطع') + ' · ' + (byId(x.t)?.title || ''), P.run.i + 1 + i),
              )
              .join('')
          : '<p>هذا آخر كوبليه في القائمة.</p>'),
      {
        g(i) {
          dlg.close();
          clipGo(+i);
        },
      },
    );
  }
  const i = P.queue.indexOf(S.cur),
    up = P.queue.slice(i + 1).filter(byId),
    t = byId(S.cur);
  sheet(
    `<h2>التالي</h2>${t ? `<p>تعمل الآن: ${esc(t.title)}</p>` : ''}` +
      (up.length
        ? `<ul class="q">${up
            .slice(0, 100)
            .map((id) => {
              const t = byId(id);
              return `<li data-id="${id}"><button class="hd" aria-label="نقل ${esc(t.title)}، استخدم السهمين">${'<svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg>'}</button><div data-a="go" data-v="${id}"><strong dir="auto" style="text-align:right">${esc(t.title)}</strong><small>${esc(t.artist || 'فنان غير معروف')}</small></div><button data-a="rm" data-v="${id}" aria-label="إزالة ${esc(t.title)}"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`;
            })
            .join('')}</ul>${up.length > 100 ? `<p>و${up.length - 100} بعدها</p>` : ''}` + act('mix', 'خلط القادم')
        : `<p>${S.rep === 1 ? 'ستُعاد القائمة من أولها.' : 'لا أغاني بعد الحالية.'}</p>`),
    {
      go(id) {
        dlg.close();
        load(id, true);
      },
      rm(id) {
        P.queue = P.queue.filter((x, j) => j <= i || x !== id);
        prep();
        $('sheet').querySelector(`li[data-id="${id}"]`).remove();
      },
      mix() {
        const i = P.queue.indexOf(S.cur);
        P.queue = [...P.queue.slice(0, i + 1), ...mix(P.queue.slice(i + 1))];
        prep();
        nextSheet();
      },
    },
  );
  const ul = $('sheet').querySelector('.q');
  if (!ul) return;
  const keep = () => {
    const o = [...ul.children].map((x) => x.dataset.id),
      i = P.queue.indexOf(S.cur),
      rest = P.queue.slice(i + 1);
    P.queue = [...P.queue.slice(0, i + 1), ...o.filter((x) => rest.includes(x)), ...rest.filter((x) => !o.includes(x))];
    prep();
  };
  let li = null,
    y = 0,
    raf = 0;
  const place = () => {
    for (;;) {
      const p = li.previousElementSibling,
        n = li.nextElementSibling;
      if (p && y < p.getBoundingClientRect().top + p.offsetHeight / 2) ul.insertBefore(li, p);
      else if (n && y > n.getBoundingClientRect().top + n.offsetHeight / 2) ul.insertBefore(n, li);
      else break;
    }
  };
  const roll = () => {
    if (!li) return;
    const b = dlg.getBoundingClientRect(),
      s = y < b.top + 70 ? -7 : y > b.bottom - 70 ? 7 : 0;
    if (s) {
      dlg.scrollTop += s;
      place();
    }
    raf = requestAnimationFrame(roll);
  };
  ul.onpointerdown = (e) => {
    const h = e.target.closest('.hd');
    if (!h || e.button) return;
    e.preventDefault();
    li = h.closest('li');
    li.classList.add('mv');
    y = e.clientY;
    ul.setPointerCapture(e.pointerId);
    cancelAnimationFrame(raf);
    roll();
  };
  ul.onpointermove = (e) => {
    if (li) {
      y = e.clientY;
      place();
    }
  };
  ul.onpointerup = ul.onpointercancel = () => {
    if (!li) return;
    li.classList.remove('mv');
    li = null;
    keep();
  };
  ul.onkeydown = (e) => {
    const h = e.target.closest('.hd');
    if (!h) return;
    const l = h.closest('li');
    if (e.key === 'ArrowUp' && l.previousElementSibling) ul.insertBefore(l, l.previousElementSibling);
    else if (e.key === 'ArrowDown' && l.nextElementSibling) ul.insertBefore(l.nextElementSibling, l);
    else return;
    e.preventDefault();
    h.focus();
    keep();
  };
}
