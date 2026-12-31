import { au, esc, num, span } from '../base/dom.js';
import { DB, S, byId, put } from '../base/store.js';
import { sheet } from '../base/ui.js';

/* listening log: seconds per song per day, kept beside the songs */
export const LOG = { days: {} };

export let beat = 0;

export let heard = 0;

export const dkey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const keepLog = () => {
  heard = 0;
  if (DB.open) put('audio', { id: '_stats', d: LOG.days }).catch(() => {});
};

export const listen = () => {
  const n = Date.now(),
    x = (n - beat) / 1000;
  beat = n;
  if (au.paused || !S.cur || x <= 0 || x > 5) return;
  const d = (LOG.days[dkey()] ??= {});
  d[S.cur] = (d[S.cur] || 0) + x;
  heard += x;
  if (heard > 15) keepLog();
};

export function stats(n) {
  n = +n || 7;
  const days = [],
    by = {};
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(12);
    d.setDate(d.getDate() - i);
    days.push([d, LOG.days[dkey(d)] || {}]);
  }
  for (const [, o] of days) for (const k in o) by[k] = (by[k] || 0) + o[k];
  const tot = Object.values(by).reduce((a, b) => a + b, 0),
    sum = days.map(([d, o]) => Object.values(o).reduce((a, b) => a + b, 0)),
    max = Math.max(...sum, 1),
    art = {};
  for (const k in by) {
    const t = byId(k);
    if (t) {
      const a = t.artist || 'فنان غير معروف';
      art[a] = (art[a] || 0) + by[k];
    }
  }
  let run = 0;
  for (let i = 0; i < 999; i++) {
    const d = new Date();
    d.setHours(12);
    d.setDate(d.getDate() - i);
    if (Object.values(LOG.days[dkey(d)] || {}).reduce((a, b) => a + b, 0) >= 60) run++;
    else if (i) break;
  }
  const rank = (a) => {
      a = a.sort((x, y) => y[1] - x[1]).slice(0, 5);
      return `<div class="rk">${a.map(([k, v]) => `<div><span dir="auto">${esc(k)}</span><span>${span(v)}</span></div><i style="width:${(v / a[0][1]) * 100}%"></i>`).join('')}</div>`;
    },
    f = (d) => d.getDate() + '/' + (d.getMonth() + 1);
  sheet(
    `<h2>إحصاءات الاستماع</h2><div class="opts">${[
      [7, '7 أيام'],
      [30, '30 يومًا'],
      [365, 'سنة'],
    ]
      .map(([v, x]) => `<button data-a="n" data-v="${v}" aria-pressed="${v === n}">${x}</button>`)
      .join('')}</div>` +
      (tot < 1
        ? '<p style="margin-top:16px">لا يوجد استماع مسجّل في هذه المدة. يبدأ التسجيل من هذا التحديث، ويبقى على جهازك وحده.</p>'
        : `<strong class="big">${span(tot)}</strong><p>${num(Object.keys(by).length)} مختلفة${run > 1 ? `، وتستمع يوميًا منذ ${run === 2 ? 'يومين' : run < 11 ? run + ' أيام' : run + ' يومًا'}` : ''}</p>` +
          (n < 100
            ? `<div class="days" dir="ltr" role="img" aria-label="الاستماع في كل يوم">${sum.map((v) => `<i class="${v ? '' : 'z'}" style="height:${(v / max) * 100}%"></i>`).join('')}</div><div class="ax" dir="ltr"><span>${f(days[0][0])}</span><span>أعلى يوم: ${span(max)}</span><span>${f(days.at(-1)[0])}</span></div>`
            : '') +
          `<h3>أكثر الفنانين</h3>${rank(Object.entries(art))}<h3>أكثر الأغاني</h3>${rank(
            Object.entries(by)
              .filter(([k]) => byId(k))
              .map(([k, v]) => [byId(k).title, v]),
          )}`),
    { n: stats },
  );
}
