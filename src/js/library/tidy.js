import { $, TICK, esc, norm, num } from '../base/dom.js';
import { LIB, putAll } from '../base/store.js';
import { dlg, say, sheet } from '../base/ui.js';
import { revert } from './songs.js';
import { render } from './view.js';
import { face } from '../player/bar.js';

export const JUNK =
  /\s*[([{][^)\]}]*(official|video|audio|lyrics?|clip|visuali[sz]er|\bHD\b|\bHQ\b|\b4K\b|remaster(ed)?|كليب|فيديو|حصري|كلمات|رسمي|جودة)[^)\]}]*[)\]}]/gi;

export const AR = /[\u0600-\u06ff]/;

export function tidy(t, known) {
  let n = t.title
    .replace(JUNK, '')
    .replace(/_/g, ' ')
    .replace(/\s*[|｜].*$/, (x) => (x.length < t.title.length * 0.6 ? '' : x))
    .replace(/\s+(official (music )?(video|audio)|lyrics?( video)?|HD|HQ|4K)$/i, '')
    .replace(/\.(mp3|m4a|mp4)$/i, '');
  let a = t.artist
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/^(\S+\s+\S.*?)\s+\d{1,3}$/, '$1');
  n = n.replace(/^\d{1,3}\s*[-._)]+\s*(?=\D)/, '').replace(/^\d{1,3}\s+(?=[\u0600-\u06ff])/, '');
  const m = n.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m && (!a || norm(a) === norm(m[1]) || AR.test(a) !== AR.test(m[1]))) {
    a = m[1];
    n = m[2];
  } else if (!a) {
    const k = known.find((k) => norm(n).startsWith(norm(k) + ' ') && n.length > k.length + 1);
    if (k) {
      a = k;
      n = n.slice(k.length);
    }
  }
  n = n.replace(/\s+/g, ' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g, '');
  a = a.replace(/\s+/g, ' ').trim();
  return n && (n !== t.title || a !== t.artist) ? { t, n, a } : null;
}

export function tidySheet() {
  const known = [...new Set(LIB.songs.flatMap((t) => [t.artist, tidy(t, [])?.a]).filter((a) => a?.length > 3))].sort(
      (a, b) => b.length - a.length,
    ),
    f = LIB.songs.map((t) => tidy(t, known)).filter(Boolean),
    on = new Set(f.keys());
  if (!f.length)
    return sheet(
      '<h2>الأسماء مرتبة</h2><p>لم أجد أسماء تحتاج إلى تنظيف. لإضافة فنان أو غلاف لعدة أغانٍ معًا، اضغط «تحديد» فوق قائمة الأغاني.</p>',
      {},
    );
  sheet(
    `<h2>ترتيب الأسماء</h2><p>هذه اقتراحات. ألغِ تحديد ما لا يناسبك، ثم اضغط «تطبيق».</p>` +
      f
        .map(
          (x, i) =>
            `<button class="fix" data-a="k" data-v="${i}" aria-pressed="true">${TICK}<div><s>${esc(x.t.title)}${x.t.artist ? ' · ' + esc(x.t.artist) : ''}</s><b>${esc(x.n)}</b>${x.a ? ' · ' + esc(x.a) : ''}</div></button>`,
        )
        .join('') +
      '<button class="go st" data-a="ok">تطبيق</button>',
    {
      k(i) {
        i = +i;
        on.has(i) ? on.delete(i) : on.add(i);
        $('sheet').querySelector(`.fix[data-v="${i}"]`).setAttribute('aria-pressed', on.has(i));
      },
      async ok() {
        const c = [...on].map((i) => f[i]),
          old = c.map((x) => ({ ...x.t }));
        for (const x of c) {
          x.t.title = x.n;
          x.t.artist = x.a;
        }
        dlg.close();
        await putAll(c.map((x) => x.t));
        render();
        face();
        if (c.length) say('رُتّبت أسماء ' + num(c.length), () => revert(old));
      },
    },
  );
}
