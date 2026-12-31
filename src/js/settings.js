import { AI } from './ai/gemini.js';
import { VERSION, alone, install, newer, offer } from './app.js';
import { $, num } from './base/dom.js';
import { LIB, S, save } from './base/store.js';
import { say } from './base/ui.js';
import { sugBar } from './couplets/suggest.js';
import { backup, backupAt, restore } from './library/backup.js';
import { tidySheet } from './library/tidy.js';
import { stats } from './player/log.js';

/* the settings page: everything that is set once, or needed now and then */
export function settingsPage() {
  const b = backupAt(),
    days = Math.floor((Date.now() - b) / 864e5),
    since = LIB.songs.filter((t) => t.added > b).length,
    note = (i, name, small) => {
      $(i).querySelector('strong').textContent = name;
      $(i).querySelector('small').textContent = small;
    };
  $('bk1').querySelector('p').textContent = !LIB.songs.length
    ? 'لا أغاني لحفظها بعد.'
    : !b
      ? 'لم تحفظ نسخة بعد، وحذف التطبيق يمحو أغانيك.'
      : `آخر نسخة: ${days < 1 ? 'اليوم' : days === 1 ? 'أمس' : 'قبل ' + days + ' يومًا'}. ` +
        (since ? `أضفت بعدها ${num(since)}.` : 'كل أغانيك محفوظة فيها.');
  note(
    'akey',
    AI.key ? 'Gemini مربوط' : 'اربط Gemini',
    AI.key ? 'تغيير المفتاح أو حذفه' : 'مفتاح مجاني من Google، تضيفه مرة واحدة',
  );
  $('aau').setAttribute('aria-pressed', S.auto !== false);
  $('acs').setAttribute('aria-pressed', S.sug !== false);
  $('sup').querySelector('small').textContent =
    `الإصدار ${VERSION}، وحجم أغانيك ${(LIB.songs.reduce((a, t) => a + t.size, 0) / 1048576).toFixed(0)} ميغابايت`;
  $('sin').hidden = !!alone;
}

export function init() {
  $('bks').onclick = backup;
  $('bkr').onclick = () => $('zip').click();
  $('zip').onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) restore(f);
  };
  $('aau').onclick = () => {
    S.auto = S.auto === false;
    save();
    settingsPage();
  };
  $('acs').onclick = () => {
    S.sug = S.sug === false;
    save();
    settingsPage();
    sugBar();
  };
  $('sst').onclick = () => stats(7);
  $('sti').onclick = tidySheet;
  $('sup').onclick = async () => {
    const x = await newer();
    if (x === null) say('تعذّر البحث، تحقّق من الاتصال');
    else x ? offer() : say('لديك آخر إصدار');
  };
  $('sin').onclick = install;
}
