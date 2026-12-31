import { aiPage } from '../ai/assistant.js';
import { aiSheet } from '../ai/tagging.js';
import { $, COL, DOTS, NOTE, TICK, color, esc, fmt, norm, num } from '../base/dom.js';
import { bars } from '../base/pages.js';
import { LIB, S, byId, save } from '../base/store.js';
import { say } from '../base/ui.js';
import { clipMenu } from '../couplets/screen.js';
import { clipAsk } from '../couplets/suggest.js';
import { backupAt } from './backup.js';
import { editSheet, listPick, listSheet, remove, songSheet } from './songs.js';
import { modes } from '../player/bar.js';
import { playClips } from '../player/clips.js';
import { load, toggle } from '../player/engine.js';
import { dkey } from '../player/log.js';
import { cpc } from '../player/place.js';
import { resetQueue } from '../player/queue.js';

export const VIEW = { shown: 200, sel: null };

export const GK = { a: 'artist', b: 'album', g: 'genre', m: 'mood' };

export const HOME = { a: 'artists', b: 'albums', g: 'genres', m: 'genres' };

export const gkey = (t, k) => norm((t[GK[k]] || '').trim());

export const group = () => (/^[abgm]:/.test(S.view) ? [S.view[0], S.view.slice(2)] : null);

export const title = () => {
  const g = group();
  if (!g) return '';
  const t = LIB.songs.find((t) => gkey(t, g[0]) === g[1]);
  return t?.[GK[g[0]]] || 'فنان غير معروف';
};

export const FIX = ['top', 'mix', 'rec'];

/* 25 songs a day: favourites, much-played ones, new ones, and ones not heard for a while */
export function mixDay(fresh) {
  const k = dkey();
  if (fresh || S.mix?.k !== k || !S.mix.ids.some(byId)) {
    const n = Date.now();
    S.mix = {
      k,
      ids: LIB.songs
        .map((t) => {
          const away = t.last ? Math.min(30, (n - t.last) / 864e5) : 20,
            w =
              1 +
              (t.fav ? 3 : 0) +
              Math.min(3, Math.sqrt(t.plays)) +
              away / 8 +
              (n - t.added < 7 * 864e5 ? 1 : 0) -
              (away < 1 ? 2 : 0);
          return [Math.random() ** (1 / Math.max(0.2, w)), t.id];
        })
        .sort((a, b) => b[0] - a[0])
        .slice(0, 25)
        .map((x) => x[1]),
    };
    save();
  }
  return S.mix.ids.map(byId).filter(Boolean);
}

export function visible() {
  const l = LIB.lists.find((l) => l.id === S.view),
    q = norm($('q').value.trim()),
    g = group();
  let a = l
    ? l.ids.map(byId).filter(Boolean)
    : S.view === 'fav'
      ? LIB.songs.filter((t) => t.fav)
      : S.view === 'mix'
        ? LIB.songs.length
          ? mixDay()
          : []
        : S.view === 'rec'
          ? LIB.songs
              .filter((t) => t.last)
              .sort((a, b) => b.last - a.last)
              .slice(0, 100)
          : S.view === 'top'
            ? LIB.songs.filter((t) => t.plays).sort((a, b) => b.plays - a.plays)
            : g
              ? LIB.songs.filter((t) => gkey(t, g[0]) === g[1])
              : [...LIB.songs];
  if (!l && !FIX.includes(S.view))
    a.sort(
      S.sort === 'new'
        ? (a, b) => b.added - a.added
        : (a, b) =>
            (a[S.sort] || '\uffff').localeCompare(b[S.sort] || '\uffff', 'ar') || a.title.localeCompare(b.title, 'ar'),
    );
  if (g && g[0] === 'b') a.sort((a, b) => (a.no || 999) - (b.no || 999) || a.added - b.added);
  return q ? a.filter((t) => norm(t.title + ' ' + t.artist + ' ' + t.album).includes(q)) : a;
}

export function mark() {
  const c = cpc()?.id;
  for (const li of $('list').children)
    li.classList.toggle('cur', li.dataset.c ? li.dataset.c === c : li.dataset.id === S.cur);
}

export const clips = () => {
  const q = norm($('q').value.trim());
  return LIB.songs
    .flatMap((k) => (k.clips || []).map((c) => ({ k, c })))
    .filter((x) => !q || norm(x.c.w + ' ' + x.k.title + ' ' + x.k.artist).includes(q))
    .sort(
      S.sort === 'title'
        ? (a, b) => a.k.title.localeCompare(b.k.title, 'ar') || a.c.a - b.c.a
        : S.sort === 'artist'
          ? (a, b) => (a.k.artist || '\uffff').localeCompare(b.k.artist || '\uffff', 'ar') || a.c.a - b.c.a
          : (a, b) => b.c.n - a.c.n,
    );
};

export const asQ = (v) => v.map((x) => ({ t: x.k.id, c: x.c }));

export function groups(k = S.view === 'lists' ? 'l' : S.view === 'artists' ? 'a' : S.view === 'albums' ? 'b' : '') {
  if (k === 'l') {
    const q = norm($('q').value.trim());
    return LIB.lists
      .filter((l) => norm(l.name).includes(q))
      .map((l) => {
        const a = l.ids.map(byId).filter(Boolean);
        return {
          i: l.id,
          name: l.name,
          sub: num(a.length),
          art: a.find((t) => t.art)?.art,
          c: COL[[...l.name].reduce((x, c) => x + c.charCodeAt(0), 0) % COL.length],
        };
      });
  }
  if (!k) return [...groups('g'), ...groups('m')];
  const m = new Map();
  for (const t of visible()) {
    if (k !== 'a' && !t[GK[k]]) continue;
    const i = gkey(t, k);
    m.has(i) ? m.get(i).push(t) : m.set(i, [t]);
  }
  return [...m]
    .map(([i, a]) => ({
      i: k + ':' + i,
      name: a[0][GK[k]] || 'فنان غير معروف',
      sub:
        k === 'b'
          ? [a[0].artist, num(a.length)].filter(Boolean).join('، ')
          : (k === 'm' ? 'مزاج، ' : k === 'g' ? 'نوع، ' : '') + num(a.length),
      art: /[ab]/.test(k) ? a.find((t) => t.art)?.art : '',
      c: /[ab]/.test(k) ? color(a[0]) : COL[[...i].reduce((x, c) => x + c.charCodeAt(0), 0) % COL.length],
      last: !i,
    }))
    .sort((a, b) => a.last - b.last || a.name.localeCompare(b.name, 'ar'));
}

export let lastTab = '';

export function render() {
  const l = LIB.lists.find((l) => l.id === S.view),
    g = group(),
    cl = S.view === 'clips',
    gs = cl || ['artists', 'albums', 'genres', 'lists'].includes(S.view);
  if (g && !LIB.songs.some((t) => gkey(t, g[0]) === g[1])) {
    S.view = HOME[g[0]];
    return render();
  }
  if (
    !l &&
    !g &&
    !['all', 'fav', 'top', 'mix', 'rec', 'artists', 'albums', 'genres', 'lists', 'clips'].includes(S.view)
  ) {
    S.view = 'all';
    return render();
  }
  const tab = g ? HOME[g[0]] : l ? 'lists' : S.view,
    x = $('tabs').scrollLeft;
  $('tabs').innerHTML = [
    ['all', 'الكل'],
    ['fav', 'المفضلة'],
    ['lists', 'القوائم'],
    ['artists', 'الفنانون'],
    ['clips', 'الكوبليهات'],
    ['genres', 'الأنواع'],
    ['albums', 'الألبومات'],
    ['mix', 'مزيج اليوم'],
    ['rec', 'سُمعت مؤخرًا'],
    ['top', 'الأكثر سماعًا'],
  ]
    .map(([i, n]) => `<button data-v="${esc(i)}" aria-pressed="${i === tab}">${esc(n)}</button>`)
    .join('');
  $('tabs').scrollLeft = x;
  if (lastTab !== tab) {
    lastTab = tab;
    const b = $('tabs').querySelector('[aria-pressed=true]');
    if (b) {
      const a = b.getBoundingClientRect(),
        c = $('tabs').getBoundingClientRect();
      $('tabs').scrollLeft += a.left + a.width / 2 - c.left - c.width / 2;
    }
  }
  if (gs) VIEW.sel = null;
  const v = cl ? clips() : gs ? groups() : visible();
  $('grp').hidden = !g && !l;
  $('grp').lastElementChild.textContent = l ? l.name : title();
  $('newl').hidden = S.view !== 'lists' && !cl;
  $('newl').textContent = cl ? 'اقترح لي' : 'قائمة جديدة +';
  if (gs)
    $('count').textContent = v.length
      ? {
          artists: 'الفنانون: ',
          albums: 'الألبومات: ',
          genres: 'الأنواع والأمزجة: ',
          lists: 'القوائم: ',
          clips: 'الكوبليهات: ',
        }[S.view] + v.length
      : '';
  else {
    const s = v.reduce((a, t) => a + t.dur, 0);
    $('count').textContent = v.length
      ? num(v.length) + '، ' + (s < 3600 ? Math.max(1, Math.round(s / 60)) + ' دقيقة' : (s / 3600).toFixed(1) + ' ساعة')
      : '';
  }
  $('ledit').hidden = !l || !!VIEW.sel;
  $('pick').hidden = gs || !v.length;
  $('pick').textContent = VIEW.sel ? 'تحديد الكل' : 'تحديد';
  $('pall').hidden = !(cl || g || l || S.view === 'mix' || S.view === 'fav') || !!VIEW.sel || !v.length;
  $('shall').hidden = (S.view !== 'mix' && $('pall').hidden) || !v.length || !!VIEW.sel;
  $('shall').textContent = S.view === 'mix' ? 'مزيج جديد' : 'خلط';
  $('sort').disabled = !!l || FIX.includes(S.view) || (gs && !cl) || g?.[0] === 'b';
  $('list').innerHTML = v
    .slice(0, VIEW.shown)
    .map((t) =>
      cl
        ? `<li data-c="${esc(t.c.id)}"><button class="row"><span class="th" style="background-color:${color(t.k)};${t.k.art ? `background-image:url(${t.k.art})` : ''}">${t.k.art ? '' : NOTE}</span><div><strong dir="auto" style="text-align:right">${esc(t.c.w.split('\n').slice(0, 2).join('\n') || 'مقطع من ' + t.k.title)}</strong><small dir="auto" style="text-align:right">${esc([t.k.title, t.k.artist].filter(Boolean).join('، '))}</small></div><time>${fmt(t.c.b - t.c.a)}</time></button><button class="dots" aria-label="خيارات الكوبليه">${DOTS}</button></li>`
        : gs
          ? `<li class="g ${/albums|lists/.test(S.view) ? 'al' : ''}" data-g="${esc(t.i)}"><button class="row"><span class="th" style="background-color:${t.c};${t.art ? `background-image:url(${t.art})` : ''}">${t.art ? '' : esc([...t.name][0])}</span><div><strong>${esc(t.name)}</strong><small>${esc(t.sub)}</small></div></button></li>`
          : `<li data-id="${t.id}"><button class="row"><span class="th" style="background-color:${color(t)};${t.art ? `background-image:url(${t.art})` : ''}">${t.art ? '' : NOTE}</span><div><strong dir="auto" style="text-align:right">${esc(t.title)}</strong><small dir="auto" style="text-align:right">${esc(t.artist || 'فنان غير معروف')}</small></div><time>${fmt(t.dur)}</time></button>${VIEW.sel ? `<button class="dots" aria-label="تحديد ${esc(t.title)}" aria-pressed="${VIEW.sel.has(t.id)}">${TICK}</button>` : `<button class="dots" aria-label="خيارات ${esc(t.title)}">${DOTS}</button>`}</li>`,
    )
    .join('');
  mark();
  bars();
  if (S.page === 'ai') aiPage();
  $('more').hidden = v.length <= VIEW.shown;
  $('bulk').hidden = !VIEW.sel;
  if (VIEW.sel) $('bulk').querySelector('span').textContent = VIEW.sel.size || 'حدّد';
  $('set').lastElementChild.hidden = LIB.songs.filter((t) => t.added > backupAt()).length < 5;
  const e = $('empty');
  e.hidden = !!v.length;
  const m = $('q').value.trim()
    ? ['لا نتائج', 'جرّب كلمة أخرى من اسم الأغنية أو الفنان.']
    : !LIB.songs.length
      ? [
          'ابدأ بأول أغنية',
          'اضغط «إضافة» واختر ملفات صوت أو فيديو من هاتفك. يُحفظ من الفيديو صوته فقط ليعمل في الخلفية، ويبقى كل شيء على جهازك. إن كانت لديك نسخة احتياطية، فاستعدها من زر إدارة المكتبة في الأعلى.',
        ]
      : S.view === 'fav'
        ? ['لا مفضلة بعد', 'اضغط «مفضلة» أثناء تشغيل أغنية تحبها.']
        : S.view === 'top'
          ? ['لا إحصاء بعد', 'تظهر هنا الأغاني التي تستمع إليها أكثر من غيرها.']
          : S.view === 'rec'
            ? ['لم تسمع شيئًا بعد', 'تظهر هنا آخر الأغاني التي استمعت إليها.']
            : cl
              ? [
                  'لا كوبليهات بعد',
                  'عندما يعجبك مقطع أثناء الاستماع، اضغط «كوبليه» في المشغّل، فترى الأغنية مقسّمة وتختار منها. أو اضغط «اقترح لي» ليختار Gemini من كلمات أغانيك.',
                ]
              : S.view === 'lists'
                ? ['لا قوائم بعد', 'اضغط «قائمة جديدة»، أو اطلب من المساعد أن يجهّز لك قائمة.']
                : S.view === 'genres'
                  ? [
                      'لم تُصنَّف الأغاني بعد',
                      'افتح «المساعد» ليصنّف أغانيك حسب النوع والمزاج، أو اكتب النوع بنفسك من تعديل الأغنية.',
                    ]
                  : S.view === 'albums'
                    ? ['لا ألبومات بعد', 'اضغط «تحديد» في كل الأغاني، واختر أغاني الألبوم، ثم اكتب اسمه من «تعديل».']
                    : ['القائمة فارغة', 'افتح خيارات أي أغنية وأضفها إلى هذه القائمة.'];
  e.children[0].textContent = m[0];
  e.children[1].textContent = m[1];
}

export const playAll = (m) => {
  if (S.view === 'clips') {
    const v = asQ(clips());
    S.shuffle = m;
    modes();
    return playClips(v, m ? Math.floor(Math.random() * v.length) : 0);
  }
  const v = visible().map((t) => t.id);
  if (!v.length) return;
  S.shuffle = m;
  modes();
  const id = m ? v[Math.floor(Math.random() * v.length)] : v[0];
  resetQueue(id, v);
  load(id, true);
};

export function init() {
  $('back').onclick = () => {
    S.view = HOME[group()?.[0]] || 'lists';
    save();
    render();
  };
  $('pick').onclick = () => {
    if (!VIEW.sel) VIEW.sel = new Set();
    else for (const t of visible()) VIEW.sel.add(t.id);
    render();
  };
  $('pall').onclick = () => playAll(false);
  $('shall').onclick = () => {
    if (S.view === 'mix') {
      mixDay(true);
      render();
    } else playAll(true);
  };
  $('bulk').onclick = (e) => {
    const b = e.target.closest('button')?.dataset.b;
    if (!b) return;
    if (b === 'x') {
      VIEW.sel = null;
      return render();
    }
    const ts = LIB.songs.filter((t) => VIEW.sel.has(t.id));
    if (!ts.length) return say('حدّد أغنية واحدة على الأقل');
    b === 'ed' ? editSheet(ts) : b === 'ai' ? aiSheet(ts) : b === 'to' ? listPick(ts.map((t) => t.id)) : remove(ts);
  };
  $('newl').onclick = () => (S.view === 'clips' ? clipAsk() : listSheet());
  $('q').oninput = () => {
    VIEW.shown = 200;
    render();
  };
  $('sort').value = S.sort;
  $('sort').onchange = (e) => {
    S.sort = e.target.value;
    save();
    render();
  };
  $('more').onclick = () => {
    VIEW.shown += 200;
    render();
  };
  $('ledit').onclick = () => listSheet(LIB.lists.find((l) => l.id === S.view));
  $('tabs').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    S.view = b.dataset.v;
    VIEW.shown = 200;
    VIEW.sel = null;
    save();
    render();
  };
  $('list').onclick = (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    if (li.dataset.g) {
      S.view = li.dataset.g;
      $('q').value = '';
      VIEW.shown = 200;
      save();
      render();
      $('main').scrollTop = 0;
      return;
    }
    if (li.dataset.c) {
      const v = clips(),
        i = v.findIndex((x) => x.c.id === li.dataset.c);
      if (i < 0) return;
      if (e.target.closest('.dots')) return clipMenu(v[i]);
      return cpc()?.id === v[i].c.id ? toggle() : playClips(asQ(v), i);
    }
    const t = byId(li.dataset.id);
    if (VIEW.sel) {
      VIEW.sel.has(t.id) ? VIEW.sel.delete(t.id) : VIEW.sel.add(t.id);
      return render();
    }
    if (e.target.closest('.dots')) return songSheet(t);
    if (t.id === S.cur && !cpc()) return toggle();
    S.cur = t.id;
    resetQueue(t.id);
    load(t.id, true);
  };
}
