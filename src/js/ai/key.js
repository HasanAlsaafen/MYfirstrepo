import { AI, WHY, pickModels, setKey } from './gemini.js';
import { $ } from '../base/dom.js';
import { refresh } from '../base/pages.js';
import { act, dlg, say, sheet } from '../base/ui.js';

export const needKey = (then) => (AI.key ? true : (keySheet(then), false));

export function keySheet(then) {
  sheet(
    `<h2>ربط Gemini</h2><p>أنشئ مفتاحًا مجانيًا من <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--pink)">Google AI Studio</a>، ثم الصقه هنا مرة واحدة. يُحفظ على هذا الجهاز وحده، ولا يدخل في النسخة الاحتياطية.</p><p>بعد الربط تُرسل أسماء الأغاني الجديدة إلى Gemini لتصنيفها تلقائيًا، ويمكنك إيقاف ذلك من الإعدادات.</p><label for="gk">مفتاح API</label><input type="password" id="gk" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="go" data-a="ok">تحقّق واحفظ</button><p id="ge" role="alert" style="margin:12px 0;color:#ff9d88"></p>`,
    {
      async ok() {
        const v = $('gk').value.trim(),
          old = AI.key,
          b = $('sheet').querySelector('.go');
        if (!v || b.disabled) return;
        b.disabled = true;
        b.textContent = 'يُتحقّق من المفتاح';
        AI.key = v;
        AI.models = null;
        try {
          await pickModels();
          await setKey(v);
          say('حُفظ المفتاح');
          dlg.close();
          then ? then() : refresh();
        } catch (e) {
          AI.key = old;
          AI.models = null;
          if ($('ge')) {
            $('ge').textContent = WHY[e.code] || WHY.net;
            b.disabled = false;
            b.textContent = 'تحقّق واحفظ';
          }
        }
      },
    },
  );
  $('gk').focus();
}

export const keyMenu = () =>
  AI.key
    ? sheet(
        '<h2>مفتاح Gemini</h2><p>المفتاح محفوظ على هذا الجهاز وحده.</p>' +
          act('k', 'تغيير المفتاح') +
          act('d', 'حذف المفتاح من الجهاز'),
        {
          k() {
            keySheet();
          },
          async d() {
            await setKey('');
            dlg.close();
            refresh();
            say('حُذف المفتاح');
          },
        },
      )
    : keySheet();

export function init() {
  $('akey').onclick = keyMenu;
  $('akn').onclick = () => keySheet();
}
