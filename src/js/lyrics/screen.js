import { explain } from '../ai/assistant.js';
import { $, DOTS, PAUSE, PLAY, au, esc } from '../base/dom.js';
import { S, byId, put } from '../base/store.js';
import { UI, act, dlg, say, sheet } from '../base/ui.js';
import { allClips } from '../couplets/screen.js';
import { text } from '../library/adding.js';
import { aiLyrics } from './listening.js';
import { fine, linesOf, offOf, setOff, toLrc } from './words.js';
import { bar2, fr, grab, skip, spotAt, tick } from '../player/bar.js';
import { start, toggle } from '../player/engine.js';
import { at, go2 } from '../player/place.js';

export const DOT3 = '<span class="gp"><i></i><i></i><i></i></span>';

/* Called at every tick, pause and seek. In between it sleeps until the very moment of the next line, so a line never waits for the next tick.
   Lines light up a quarter of a second early: the eye needs it to arrive with the voice. */
export const LEAD = 0.25;

export let cueT = 0;

export let shown1 = '';

export function cue() {
  clearTimeout(cueT);
  const t = byId(S.cur),
    n = S.page === 'play' || UI.lyrics ? linesOf(t) : null,
    box = $('line');
  if (!n?.it || S.page !== 'play' || dlg.open) shown1 = '';
  if (!n?.it) {
    box.hidden = true;
    return;
  }
  if (document.hidden) return;
  const c = at() + LEAD,
    it = n.it;
  let i = -1;
  while (i + 1 < it.length && it[i + 1].t <= c) i++;
  const x = it[i],
    f = x?.to ? Math.min(1, (c - x.t) / (x.to - x.t)) : 0;
  const dots = (e) =>
    e.querySelectorAll('i').forEach((d, k) => {
      d.style.opacity = 0.22 + 0.78 * Math.min(1, Math.max(0, f * 3 - k));
    });
  if (S.page === 'play' && !dlg.open) {
    const k = t.id + i + n.src.length;
    box.hidden = false;
    if (k !== shown1) {
      shown1 = k;
      const z = it.slice(i + 1).find((l) => l.w);
      box.innerHTML =
        (x?.w ? `<strong dir="auto">${esc(x.w)}</strong>` : DOT3) + `<small dir="auto">${esc(z?.w || '')}</small>`;
    }
    if (x?.to) dots(box);
  }
  if (UI.lyrics?.it === it) {
    if (i !== UI.lyrics.i) {
      const far = Math.abs(i - UI.lyrics.i) > 4;
      UI.lyrics.el.forEach((e, k) => {
        e.classList.toggle('now', k === i);
        e.classList.toggle('past', k < i);
      });
      if (UI.lyrics.i >= 0 && it[UI.lyrics.i]?.to)
        UI.lyrics.el[UI.lyrics.i].querySelectorAll('i').forEach((d) => (d.style.opacity = ''));
      UI.lyrics.i = i;
      if (UI.lyrics.on) home(!far && UI.lyrics.seen);
      UI.lyrics.seen = true;
      if (!UI.lyrics.on) arrow();
    }
    if (x?.to) dots(UI.lyrics.el[i]);
  }
  if (!au.paused && it[i + 1]) {
    const w = ((it[i + 1].t - c) / au.playbackRate) * 1000;
    if (w < 600) cueT = setTimeout(cue, Math.max(12, w));
  }
}

export const calm = matchMedia('(prefers-reduced-motion:reduce)');

export function home(smooth) {
  const b = UI.lyrics.box,
    e = UI.lyrics.el[Math.max(0, UI.lyrics.i)];
  if (!e) return;
  b.scrollTo({
    top: UI.lyrics.i < 0 ? 0 : e.offsetTop - b.clientHeight * 0.3,
    behavior: smooth && !calm.matches ? 'smooth' : 'auto',
  });
  $('bk1').hidden = true;
}

export function arrow() {
  const e = UI.lyrics.el[Math.max(0, UI.lyrics.i)],
    b = UI.lyrics.box;
  if (!e) return;
  $('bk1').hidden = false;
  $('bk1').textContent = (e.offsetTop < b.scrollTop ? '↑' : '↓') + ' السطر الحالي';
}

/* the screen stays on while lyrics are open and the song plays */
export let eye = null;

export function awake() {
  const want = !!UI.lyrics?.it && !au.paused && !document.hidden;
  if (want && !eye && navigator.wakeLock) {
    const me = (eye = {});
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        if (eye !== me) return l.release();
        me.l = l;
        l.onrelease = () => {
          if (eye === me) eye = null;
        };
      })
      .catch(() => {
        if (eye === me) eye = null;
      });
  } else if (!want && eye) {
    const l = eye.l;
    eye = null;
    l?.release().catch(() => {});
  }
}

export function lyrics(tm) {
  const t = byId(S.cur);
  if (!t) return say('شغّل أغنية أولًا');
  const n = linesOf(t),
    has = !!n?.a.length,
    it = has && n.it;
  const head = `<div class="lh"><div><strong dir="auto" style="text-align:right">${esc(t.title)}</strong><small dir="auto" style="text-align:right">${esc(t.artist || 'فنان غير معروف')}</small></div>${has ? `<button data-a="more" aria-label="خيارات الكلمات">${DOTS}</button>` : ''}</div>`;
  const body = has
    ? `<div class="ly ${it ? '' : 'plain'}">${(it || n.a).map((l, i) => (l.to ? DOT3.replace('span', 'div').replace('span>', 'div>') : `<button dir="auto" data-a="go" data-v="${i}">${esc(l.w) || '♪'}</button>`)).join('')}${t.auto ? '<p>كتبها Gemini من الصوت، وقد تحتوي أخطاء.</p>' : ''}</div>`
    : `<div class="none"><h2>لا كلمات لهذه الأغنية بعد</h2><p>يستمع Gemini إلى الأغنية فيكتب كلماتها ويوقّت كل سطر، أو أضف كلماتها بنفسك.</p><button class="go" data-a="ai">كتابة الكلمات من الصوت</button>${act('ed', 'إضافتها بنفسي')}</div>`;
  const off = offOf(t.lrc),
    time = it
      ? `<div class="tm" ${tm === true ? '' : 'hidden'}><p><b>كيف تظهر الكلمات؟</b><span>${off ? (off > 0 ? 'مقدَّمة ' : 'مؤخَّرة ') + Math.abs(off) / 1000 + ' ث' : 'بلا تعديل'}</span></p><div class="two"><button data-a="sh" data-v="200">متأخرة، قدّمها</button><button data-a="sh" data-v="-200">مبكرة، أخّرها</button></div><div class="end"><button data-a="sh" data-v="0" ${off ? '' : 'style="visibility:hidden"'}>إلغاء التعديل</button><button data-a="tm">تم</button></div></div>`
      : has
        ? '<button class="go" data-a="al" style="margin:0 0 8px">مزامنة الكلمات مع الأغنية</button>'
        : '';
  sheet(
    head +
      body +
      `<div class="lc"><button class="bk" id="bk1" data-a="now" hidden></button>${time}<div dir="ltr"><div id="lk"><input type="range" id="ls" min="0" max="1000" value="0" aria-label="موضع التشغيل"></div><div class="t"><span id="ln">0:00</span><div><button data-a="sk" data-v="-10" aria-label="ترجيع 10 ثوانٍ"><svg class="i" viewBox="0 0 24 24"><path d="M11 6l-6 6 6 6M18 6l-6 6 6 6"/></svg>10</button><button class="pp" id="lp" data-a="pp" aria-label="${au.paused ? 'تشغيل' : 'إيقاف مؤقت'}">${au.paused ? PLAY : PAUSE}</button><button data-a="sk" data-v="10" aria-label="تقديم 10 ثوانٍ">10<svg class="i" viewBox="0 0 24 24"><path d="M13 6l6 6-6 6M6 6l6 6-6 6"/></svg></button></div><span id="ld" style="text-align:right">0:00</span></div></div></div>`,
    {
      go(i) {
        if (!it) return;
        UI.lyrics.on = true;
        go2(it[i].t, true);
        home(true);
      },
      now() {
        UI.lyrics.on = true;
        home(true);
      },
      pp: toggle,
      sk(d) {
        skip(+d);
      },
      ai() {
        aiLyrics([t]);
      },
      ed() {
        editLyrics(t);
      },
      al() {
        lyricMenu(t);
      },
      more() {
        lyricMenu(t);
      },
      tm() {
        $('sheet').querySelector('.tm').hidden = true;
      },
      async sh(v) {
        t.lrc = setOff(t.lrc, +v ? offOf(t.lrc) + +v : 0);
        await put('tracks', t);
        if (S.cur === t.id && UI.lyrics) lyrics(true);
      },
    },
    true,
  );
  UI.lyrics = {
    id: t.id,
    it: it || null,
    i: -1,
    on: true,
    box: $('sheet').querySelector('.ly'),
    el: has ? [...$('sheet').querySelectorAll('.ly>button,.ly>.gp')] : [],
  };
  grab($('lk'), (v) => bar2(v, v * fr().len, fr().len));
  $('ls').oninput = (e) => go2(spotAt(e.target.value / 1000));
  if (it)
    for (const e of ['touchmove', 'wheel'])
      UI.lyrics.box.addEventListener(
        e,
        () => {
          if (UI.lyrics?.it) {
            UI.lyrics.on = false;
            arrow();
          }
        },
        { passive: true },
      );
  tick();
  cue();
  awake();
  if (it && t.auto && !t.fine) fine(t);
}

export function lyricMenu(t) {
  const n = linesOf(t);
  sheet(
    `<h2>خيارات الكلمات</h2>` +
      (n.it ? act('tm', 'تقديم الكلمات أو تأخيرها') : '') +
      act('al', n.it ? 'إعادة المزامنة مع Gemini' : 'مزامنة تلقائية مع Gemini') +
      act('sy', 'مزامنة كل سطر بيدي') +
      act('cl', 'كوبليهات الأغنية') +
      act('ex', 'شرح معنى الأغنية') +
      act('ed', 'تعديل الكلمات'),
    {
      x() {
        t.id === S.cur ? lyrics() : dlg.close();
      },
      tm() {
        lyrics(true);
      },
      al() {
        aiLyrics([t], true);
      },
      sy() {
        if (t.id !== S.cur) return dlg.close();
        syncLyrics(t, n.a.map((l) => l.w).filter(Boolean));
      },
      ex() {
        explain();
      },
      cl() {
        allClips(t);
      },
      ed() {
        editLyrics(t);
      },
    },
  );
}

export function editLyrics(t) {
  sheet(
    `<h2>كلمات الأغنية</h2><p>الصق الكلمات هنا، أو اختر ملف LRC. إن كانت بلا توقيت، فالمزامنة التلقائية بعد الحفظ.</p><textarea id="lt" dir="auto" aria-label="الكلمات">${esc(t.lrc)}</textarea><button class="go" data-a="ok" style="margin:8px 0 12px">حفظ</button>` +
      act('ai', 'كتابتها من الصوت بواسطة Gemini') +
      act('f', 'اختيار ملف LRC أو نص') +
      '<input type="file" id="lf" accept=".lrc,.txt,text/plain" hidden>',
    {
      f() {
        $('lf').click();
      },
      ai() {
        aiLyrics([t]);
      },
      async ok() {
        const v = $('lt').value.trim();
        if (v !== t.lrc) {
          t.auto = false;
          t.fine = true;
          t.about = null;
        }
        t.lrc = v;
        await put('tracks', t);
        if (t.lrc && t.id === S.cur) lyrics();
        else {
          dlg.close();
          say(t.lrc ? 'حُفظت الكلمات' : 'حُذفت الكلمات');
        }
      },
    },
  );
  $('lf').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const b = new Uint8Array(await f.arrayBuffer());
    $('lt').value = b[0] > 253 ? new TextDecoder(b[0] === 254 ? 'utf-16be' : 'utf-16le').decode(b) : text(b, 0);
  };
}

export function syncLyrics(t, w) {
  const at0 = [];
  sheet(
    `<h2>مزامنة الكلمات</h2><p>ستبدأ الأغنية من أولها. اضغط الزر الكبير لحظة بداية كل سطر.</p><div class="ly">${w.map((x) => `<button dir="auto" tabindex="-1">${esc(x)}</button>`).join('')}</div><div class="ft"><button data-a="bk">رجوع سطر</button><button class="go" data-a="hit">ابدأ</button></div>`,
    {
      async hit() {
        const b = $('sheet').querySelector('.go');
        if (!b.dataset.on) {
          b.dataset.on = 1;
          b.textContent = 'هذا السطر الآن';
          go2(0);
          start();
          return show();
        }
        at0.push(at());
        if (at0.length === w.length) {
          t.fine = true;
          t.lrc = toLrc(w.map((w, i) => ({ t: at0[i], w })));
          await put('tracks', t);
          lyrics();
          return say('تمت المزامنة');
        }
        show();
      },
      bk() {
        at0.pop();
        go2(Math.max(0, (at0.at(-1) ?? 0) - 2));
        show();
      },
    },
  );
  const el = [...$('sheet').querySelectorAll('.ly button')],
    show = () => {
      const i = at0.length;
      el.forEach((e, j) => e.classList.toggle('now', j === i));
      const e = el[i];
      if (e) dlg.scrollTo({ top: e.offsetTop - dlg.clientHeight / 2, behavior: 'smooth' });
    };
  UI.lyrics = { id: t.id };
}

export function init() {
  document.addEventListener('visibilitychange', () => {
    awake();
    if (!document.hidden) cue();
  });
  $('lyr').onclick = $('line').onclick = () => lyrics();
}
