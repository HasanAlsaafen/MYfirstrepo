import { playLike } from '../ai/assistant.js';
import { GEN, MOOD } from '../ai/tagging.js';
import { $, esc, num } from '../base/dom.js';
import { DB, LIB, S, byId, del, mem, put, putAll, save, sweep, tx } from '../base/store.js';
import { UI, act, dlg, say, sheet } from '../base/ui.js';
import { allClips } from '../couplets/screen.js';
import { thumb } from './adding.js';
import { VIEW, gkey, render } from './view.js';
import { face } from '../player/bar.js';
import { clipOff, prune } from '../player/clips.js';
import { empty } from '../player/engine.js';
import { dequeue, enqueue, playNext, prep, resetQueue } from '../player/queue.js';

export function songSheet(t) {
  const l = LIB.lists.find((l) => l.id === S.view),
    more =
      act('li', 'تشغيل أغانٍ تشبهها') +
      (t.artist && S.view !== 'a:' + gkey(t, 'a') ? act('ar', 'كل أغاني ' + t.artist) : '') +
      (l ? act('up', 'نقل إلى أعلى في القائمة') + act('dn', 'نقل إلى أسفل في القائمة') : '') +
      act('del', 'حذف من الجهاز');
  sheet(
    `<h2>${esc(t.title)}</h2>` +
      act('nx', 'تشغيل بعد الحالية') +
      act('fav', t.fav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة') +
      act('to', 'إضافة إلى قائمة') +
      act('cl', 'كوبليهات الأغنية') +
      (l ? act('rm', 'إزالة من هذه القائمة') : '') +
      act('ed', 'تعديل الاسم والفنان والغلاف') +
      act('more', 'المزيد'),
    {
      more() {
        sheet(`<h2>${esc(t.title)}</h2>` + more, UI.acts);
      },
      nx() {
        dlg.close();
        if (!S.cur || S.cur === t.id) return;
        playNext(t.id);
        say('ستُشغَّل بعد الأغنية الحالية');
      },
      fav() {
        dlg.close();
        setFav(t);
      },
      to() {
        listPick([t.id]);
      },
      li() {
        dlg.close();
        playLike(t);
      },
      cl() {
        allClips(t);
      },
      up() {
        move(l, t.id, -1);
      },
      dn() {
        move(l, t.id, 1);
      },
      ar() {
        dlg.close();
        $('q').value = '';
        S.view = 'a:' + gkey(t, 'a');
        save();
        render();
      },
      async rm() {
        dlg.close();
        const old = [...l.ids];
        l.ids = l.ids.filter((i) => i !== t.id);
        await put('lists', l);
        render();
        say('أُزيلت من القائمة', async () => {
          l.ids = old;
          await put('lists', l);
          render();
        });
      },
      ed() {
        editSheet([t]);
      },
      del() {
        dlg.close();
        remove([t]);
      },
    },
  );
}

export const listPick = (ids) =>
  sheet(
    '<h2>إضافة إلى قائمة</h2>' +
      LIB.lists.map((l) => act('p', l.name + (ids.every((i) => l.ids.includes(i)) ? ' (مضافة)' : ''), l.id)).join('') +
      act('n', 'قائمة جديدة +'),
    {
      async p(id) {
        const l = LIB.lists.find((l) => l.id === id);
        dlg.close();
        l.ids.push(...ids.filter((i) => !l.ids.includes(i)));
        await put('lists', l);
        VIEW.sel = null;
        render();
        say('أُضيفت إلى ' + l.name);
      },
      n() {
        listSheet(null, ids);
      },
    },
  );

/* one song or many: with many, an empty field leaves that detail as it is */
export function editSheet(ts) {
  const one = ts.length === 1 && ts[0],
    same = (k) => (ts.every((t) => (t[k] || '') === (ts[0][k] || '')) ? ts[0][k] || '' : ''),
    f = (i, n, k) =>
      `<label for="${i}">${n}</label><input type="text" id="${i}" value="${esc(same(k))}" ${!one && !same(k) ? 'placeholder="بلا تغيير"' : ''} ${{ artist: 'list="arts"', genre: 'list="gens"', mood: 'list="mds"' }[k] || ''}>`;
  let art = null;
  const had = { a: same('artist'), b: same('album'), g: same('genre'), m: same('mood') };
  sheet(
    `<h2>${one ? 'تعديل الأغنية' : 'تعديل ' + num(ts.length)}</h2><label class="cov"><span style="${same('art') ? `background-image:url(${same('art')})` : ''}"></span>اختيار غلاف من الصور<input type="file" id="ec" accept="image/*"></label>` +
      (one ? f('et', 'الاسم', 'title') : '') +
      f('ea', 'الفنان', 'artist') +
      f('eb', 'الألبوم', 'album') +
      f('eg', 'النوع', 'genre') +
      f('em', 'المزاج', 'mood') +
      `<datalist id="gens">${GEN.map((a) => `<option value="${a}">`).join('')}</datalist><datalist id="mds">${MOOD.map((a) => `<option value="${a}">`).join('')}</datalist>` +
      `<datalist id="arts">${[...new Set(LIB.songs.map((t) => t.artist).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join('')}</datalist><button class="go" data-a="ok">حفظ</button>`,
    {
      async ok() {
        const a = $('ea').value.trim(),
          b = $('eb').value.trim(),
          g = $('eg').value.trim(),
          m = $('em').value.trim(),
          old = ts.map((t) => ({ ...t }));
        for (const t of ts) {
          if (one) t.title = $('et').value.trim() || t.title;
          if (one || a !== had.a) t.artist = a;
          if (one || b !== had.b) t.album = b;
          if (one || g !== had.g) t.genre = g;
          if (one || m !== had.m) t.mood = m;
          if (art) t.art = art;
        }
        dlg.close();
        await putAll(ts);
        VIEW.sel = null;
        render();
        face();
        if (!one) say('حُفظ التعديل', () => revert(old));
      },
    },
  );
  $('ec').onchange = async (e) => {
    const x = e.target.files[0];
    if (!x) return;
    art = await thumb(await x.arrayBuffer());
    if (art) $('sheet').querySelector('.cov span').style.backgroundImage = `url(${art})`;
    else say('تعذّرت قراءة الصورة');
  };
}

export const revert = async (old) => {
  for (const o of old) {
    const t = byId(o.id);
    if (t) Object.assign(t, o);
  }
  await putAll(old.map((o) => byId(o.id)).filter(Boolean));
  render();
  face();
};

export let swT;

export async function remove(ts) {
  const ids = new Set(ts.map((t) => t.id)),
    had = LIB.lists.filter((l) => l.ids.some((i) => ids.has(i))).map((l) => [l, [...l.ids]]);
  LIB.songs = LIB.songs.filter((t) => !ids.has(t.id));
  if (DB.open)
    await tx('tracks', 'readwrite', (x) => {
      for (const i of ids) x.objectStore('tracks').delete(i);
    });
  else ids.forEach((i) => mem.tracks.delete(i));
  for (const [l] of had) {
    l.ids = l.ids.filter((i) => !ids.has(i));
    await put('lists', l);
  }
  if (ids.has(S.cur)) clipOff(true);
  else prune((x) => ids.has(x.t));
  if (ids.has(S.cur)) {
    $('sg').hidden = true;
    empty();
  }
  dequeue(ids);
  VIEW.sel = null;
  render();
  face();
  clearTimeout(swT);
  swT = setTimeout(sweep, 8000);
  say(ts.length > 1 ? 'حُذفت ' + num(ts.length) : 'حُذفت الأغنية', async () => {
    clearTimeout(swT);
    await putAll(ts);
    LIB.songs.push(...ts);
    for (const [l, o] of had) {
      l.ids = o;
      await put('lists', l);
    }
    enqueue(...ids);
    prep();
    render();
  });
}

export async function move(l, id, d) {
  const a = l.ids,
    i = a.indexOf(id),
    j = i + d;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
  await put('lists', l);
  if (S.cur) resetQueue(S.cur);
  render();
}

export function listSheet(l, first) {
  sheet(
    `<h2>${l ? 'تعديل القائمة' : 'قائمة جديدة'}</h2><label for="ln">اسم القائمة</label><input type="text" id="ln" value="${esc(l?.name)}"><button class="go" data-a="ok">حفظ</button>` +
      (l ? act('del', 'حذف القائمة (تبقى الأغاني)') : ''),
    {
      async ok() {
        const n = $('ln').value.trim();
        if (!n) return $('ln').focus();
        if (!l) {
          l = { id: 'l' + Date.now().toString(36), name: n, ids: first || [] };
          LIB.lists.push(l);
          if (first) VIEW.sel = null;
          else S.view = l.id;
        } else l.name = n;
        dlg.close();
        await put('lists', l);
        save();
        render();
        if (first) say('أُضيفت إلى ' + l.name);
      },
      async del() {
        dlg.close();
        const old = l;
        LIB.lists = LIB.lists.filter((x) => x !== l);
        S.view = 'lists';
        save();
        await del('lists', l.id);
        render();
        say('حُذفت القائمة', async () => {
          LIB.lists.push(old);
          await put('lists', old);
          render();
        });
      },
    },
  );
  $('ln').focus();
}

export async function setFav(t) {
  t.fav = !t.fav;
  await put('tracks', t);
  face();
  render();
}
