import { $, PLAY, TICK, esc, fmt, secs } from '../base/dom.js';
import { page } from '../base/pages.js';
import { LIB, S, byId, put } from '../base/store.js';
import { act, dlg, say, sheet } from '../base/ui.js';
import { cutOf, flip, keepClip, linesIn, nameParts, partsOf, savedAs } from './parts.js';
import { splitAi, sugBar } from './suggest.js';
import { clipEdit } from './trimmer.js';
import { render } from '../library/view.js';
import { aiLyrics } from '../lyrics/listening.js';
import { linesOf } from '../lyrics/words.js';
import { tick } from '../player/bar.js';
import { hearIt, hush, inRun, prune, pvs, stay } from '../player/clips.js';
import { load } from '../player/engine.js';
import { at, cpc } from '../player/place.js';
import { resetQueue } from '../player/queue.js';

/* one card: tap the words to hear them, one button to keep */
export const cardOf = (key, i, { head, w, meta, on, more = '', keep = true }) =>
  `<div class="cc" data-k="${key}"><button class="hr" data-a="h" data-v="${i}" data-pv="${key}" aria-pressed="false"><span class="ic">${PLAY}</span><div>${head ? `<small>${head}</small>` : ''}<b dir="auto">${esc(w)}</b></div></button><p><span>${esc(meta)}</span>${keep ? `<button class="sv" data-a="k" data-v="${i}" aria-pressed="${on}">${on ? 'محفوظ' : 'حفظ'}</button>` : ''}</p>${more}<i class="pg"></i></div>`;

export const svs = (f) =>
  $('sheet')
    .querySelectorAll('.sv')
    .forEach((b, i) => {
      const on = f(i);
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'محفوظ' : 'حفظ';
    });

export function quickClip() {
  const t = byId(S.cur);
  if (!t) return say('شغّل أغنية أولًا');
  if (inRun()) {
    const c = cpc();
    return clipMenu({ k: t, c });
  }
  allClips(t);
}

export function allClips(t, top, ed) {
  const l = linesIn(t),
    x = at();
  if (!l.length) {
    const any = !!linesOf(t)?.a.length;
    return sheet(
      `<h2>كوبليهات الأغنية</h2><p>${any ? 'كلمات هذه الأغنية بلا توقيت، فلا يعرف التطبيق أين يبدأ كل كوبليه.' : 'تُقسَّم الأغنية من كلماتها، ولا كلمات لهذه الأغنية بعد.'}</p><button class="go" data-a="l" style="margin:4px 0 12px">${any ? 'توقيت الكلمات مع الصوت' : 'كتابة الكلمات من الصوت'}</button>` +
        act('m', 'تحديد مقطع بنفسي من الصوت'),
      {
        l() {
          aiLyrics([t], any, () => allClips(t));
        },
        m() {
          pickClip(t);
        },
      },
    );
  }
  const p = partsOf(t),
    nm = nameParts(t, p),
    cs = p.map((y) => cutOf(t, y[0], y[1]));
  let now = -1;
  if (S.cur === t.id && x > 1)
    cs.forEach((c, i) => {
      if (x >= c.a) now = i;
    });
  const has = (i) => !!savedAs(t, cs[i]);
  sheet(
    `<h2>كوبليهات الأغنية</h2><p>المس الكلمات لتسمعها، و«حفظ» ليُضاف الكوبليه إلى قائمتك.</p><div class="cards ${ed ? 'ed' : ''}">` +
      cs
        .map((c, i) =>
          cardOf('p' + i, i, {
            head: esc(nm[i]) + (i === now ? ' <em>وصلت إلى هنا</em>' : ''),
            w: c.w,
            meta: `${fmt(c.a)}، ${secs(c)}`,
            on: has(i),
            more: i < cs.length - 1 ? `<button class="jn" data-a="j" data-v="${i}">دمج مع الذي بعده</button>` : '',
          }),
        )
        .join('') +
      `</div>` +
      (ed
        ? '<h3>تعديل التقسيم</h3>' +
          act('g', 'تقسيم حسب المعنى بواسطة Gemini') +
          (t.parts ? act('z', 'العودة إلى التقسيم الأول') : '') +
          act('m', 'تحديد مقطع بنفسي') +
          act('al', 'حفظ كل الكوبليهات') +
          act('e', 'تم')
        : act('e', 'التقسيم غير مناسب؟ عدّله')),
    {
      async k(i) {
        const had = has(+i),
          o = savedAs(t, cs[+i]);
        await flip(t, cs[+i]);
        svs(has);
        tick();
        sugBar();
        had
          ? say('أُزيل من الكوبليهات', async () => {
              t.clips.push(o);
              await put('tracks', t);
              if (dlg.open) svs(has);
              render();
            })
          : say('حُفظ في الكوبليهات');
      },
      h(i) {
        hearIt(t, cs[+i], 'p' + i);
      },
      e() {
        allClips(t, ed ? 0 : dlg.scrollTop, !ed);
        if (!ed) $('sheet').querySelector('h3').scrollIntoView({ block: 'center' });
      },
      async j(i) {
        i = +i;
        const y = dlg.scrollTop,
          q = p.map((z) => [...z]);
        q.splice(i, 2, [q[i][0], q[i + 1][1]]);
        t.parts = { n: l.length, p: q };
        await put('tracks', t);
        hush();
        allClips(t, y, true);
      },
      async z() {
        t.parts = null;
        await put('tracks', t);
        hush();
        allClips(t, 0, true);
      },
      async al() {
        for (const c of cs) if (!savedAs(t, c)) await keepClip(t, c);
        svs(has);
        tick();
        sugBar();
        say('حُفظت كل الكوبليهات');
      },
      g() {
        splitAi(t);
      },
      m() {
        pickClip(t);
      },
    },
  );
  pvs();
  if (top !== undefined) dlg.scrollTop = top;
  else if (now > 0) dlg.scrollTop = $('sheet').querySelectorAll('.cc')[now].offsetTop - 64;
}

export function clipMenu({ k: t, c }) {
  sheet(
    `<h2>كوبليه من ${esc(t.title)}</h2>` +
      cardOf('mn', 0, { w: c.w || 'مقطع من ' + t.title, meta: `${fmt(c.a)}، ${secs(c)}`, keep: false }) +
      act('ed', 'تعديل البداية والنهاية') +
      act('all', 'باقي كوبليهات الأغنية') +
      act('f', 'تشغيل الأغنية من هنا') +
      act('d', 'حذف من الكوبليهات'),
    {
      h() {
        hearIt(t, c, 'mn');
      },
      ed() {
        clipEdit(t, c, c);
      },
      all() {
        allClips(t);
      },
      f() {
        stay();
        dlg.close();
        resetQueue(
          t.id,
          LIB.songs.map((x) => x.id),
        );
        load(t.id, true, c.a);
        page('play');
      },
      async d() {
        prune((x) => x.c.id === c.id);
        dlg.close();
        t.clips = t.clips.filter((x) => x.id !== c.id);
        await put('tracks', t);
        render();
        say('حُذف الكوبليه', async () => {
          t.clips.push(c);
          await put('tracks', t);
          render();
        });
      },
    },
  );
  pvs();
}

/* by hand: tap the first line, then the last; without timed words, by the playing position */
export function pickClip(t, old) {
  const l = linesIn(t);
  if (!l.length) {
    const a = S.cur === t.id ? Math.max(0, at() - 15) : 0;
    return clipEdit(t, { a, b: Math.min(t.dur || a + 30, a + 30), w: '' }, old);
  }
  let i = -1,
    j = -1;
  const show = () => {
    $('sheet')
      .querySelectorAll('.fix')
      .forEach((b, k) => b.setAttribute('aria-pressed', i >= 0 && k >= i && k <= Math.max(i, j)));
    $('sheet').querySelector('.go').textContent =
      i < 0 ? 'اختر أول سطر' : j < 0 ? 'اختر آخر سطر، أو تابع بسطر واحد' : 'متابعة';
  };
  sheet(
    `<h2>اختيار كوبليه</h2><p>اضغط أول سطر، ثم آخر سطر.</p>` +
      l
        .map(
          (x, k) =>
            `<button class="fix" data-a="k" data-v="${k}" aria-pressed="false">${TICK}<div><b dir="auto">${esc(x.w)}</b></div></button>`,
        )
        .join('') +
      '<button class="go st" data-a="ok"></button>',
    {
      k(k) {
        k = +k;
        if (i < 0 || j >= 0 || k < i) {
          i = k;
          j = -1;
        } else j = k;
        show();
      },
      ok() {
        if (i >= 0) clipEdit(t, cutOf(t, i, Math.max(i, j)), old);
      },
    },
  );
  show();
}

export function init() {
  $('qk').onclick = quickClip;
}
