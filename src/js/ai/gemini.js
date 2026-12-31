import { DB, S, del, put, save } from '../base/store.js';
import { say } from '../base/ui.js';

export const AI = { key: '', models: null, job: null };

export const API = 'https://generativelanguage.googleapis.com/v1beta/';

export const setKey = async (k) => {
  AI.key = k;
  AI.models = null;
  try {
    k ? localStorage.setItem('shareet-key', k) : localStorage.removeItem('shareet-key');
  } catch {}
  if (DB.open) await (k ? put('audio', { id: '_key', k }) : del('audio', '_key'));
};

export const fail = (code, wait) => Object.assign(new Error(code), { code, wait });

export const WHY = {
  key: 'رفض Gemini المفتاح. تأكد أنه منسوخ كاملًا، أو أنشئ مفتاحًا جديدًا',
  quota: 'وصلت إلى حد الاستخدام في Gemini. حاول لاحقًا',
  net: 'تعذّر الاتصال بخدمة Gemini. تأكد من الإنترنت',
  no: 'لم يُرجع Gemini نتيجة لهذه الأغنية',
  busy: 'خدمة Gemini مشغولة الآن. حاول بعد قليل',
  model: 'لا يوجد نموذج Gemini مناسب لهذا المفتاح',
  big: 'ملف الأغنية أكبر من الحد المسموح',
  match: 'لم تتطابق الكلمات مع الصوت. تأكد أنها كلمات هذه الأغنية نفسها',
};

export const trouble = (st, j) => {
  const m = JSON.stringify(j?.error || {});
  if (st === 401 || st === 403 || /API[_ ]key/i.test(m)) return fail('key');
  if (st === 429)
    return fail(
      'quota',
      /per ?day/i.test(m) ? 0 : Math.min(65, parseFloat(m.match(/"retryDelay":"([\d.]+)s/)?.[1]) || 20),
    );
  return fail(st === 404 ? 'model' : st >= 500 ? 'busy' : 'bad');
};

export async function gask(path, body, limit = 60) {
  let late = false;
  let x, j;
  const c = new AbortController();
  const mine = AI.job;
  mine?.ctl.add(c);
  const k = setTimeout(() => {
    late = true;
    c.abort();
  }, limit * 1000);
  try {
    x = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      signal: c.signal,
      headers: { 'x-goog-api-key': AI.key, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body && JSON.stringify(body),
    });
    j = await x.json().catch(() => ({}));
  } catch {
    throw fail(late ? 'busy' : 'net');
  } finally {
    clearTimeout(k);
    mine?.ctl.delete(c);
  }
  if (x.ok) return j;
  throw trouble(x.status, j);
}

/* the newest Flash first, whatever Google calls it by then, and lighter ones after it */
export async function pickModels() {
  if (AI.models) return AI.models;
  const j = await gask('models?pageSize=1000');
  const v = (n) => +(n.match(/gemini-(\d+(?:\.\d+)?)-/)?.[1] || 0);
  const n0 = (j.models || [])
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => m.name.replace('models/', '')),
    n1 = n0.filter((n) => /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n));
  const a = (
    n1.length ? n1 : n0.filter((n) => /^gemini-.*flash/.test(n) && !/image|tts|live|audio|embed/.test(n))
  ).sort((x, y) => /lite/.test(x) - /lite/.test(y) || v(y) - v(x));
  const f = a.filter((n) => !/lite/.test(n)).slice(0, 2),
    l = a.filter((n) => /lite/.test(n)).slice(0, 1);
  AI.models = [...f, ...l];
  if (!AI.models.length) {
    AI.models = null;
    throw fail('model');
  }
  return AI.models;
}

export async function gemini(parts, again = true) {
  let err,
    lvl = 0;
  const list = await pickModels();
  for (let i = 0; i < list.length; i++)
    try {
      const j = await gask(
        `models/${list[i]}:generateContent`,
        {
          contents: [{ role: 'user', parts }],
          ...(lvl > 1
            ? {}
            : {
                generationConfig: {
                  responseMimeType: 'application/json',
                  ...(lvl ? {} : { thinkingConfig: { thinkingLevel: 'low' } }),
                },
              }),
        },
        60,
      );
      const c = j.candidates?.[0],
        x = (c?.content?.parts || [])
          .filter((p) => !p.thought)
          .map((p) => p.text || '')
          .join('');
      if (!x || (c.finishReason && !['STOP', 'MAX_TOKENS'].includes(c.finishReason))) throw fail('no');
      const q = x.replace(/^\s*```(?:json)?|```\s*$/g, '');
      try {
        return JSON.parse(q);
      } catch {
        throw fail('no');
      }
    } catch (e) {
      if (!e.code) throw e;
      if (e.code === 'key' || e.code === 'net') throw e;
      if (AI.job?.stop) throw e;
      if (e.code === 'bad' && lvl < 2) {
        lvl++;
        i--;
        continue;
      }
      if (!err || e.code !== 'model') err = e;
    }
  if (err.code === 'quota' && err.wait && again) {
    for (let n = err.wait * 2; n > 0 && !AI.job?.stop; n--) await new Promise((r) => setTimeout(r, 500));
    if (AI.job?.stop) throw err;
    return gemini(parts, false);
  }
  throw err.code === 'bad' ? fail('no') : err;
}

export const busy = () => AI.job && (say('انتظر حتى ينتهي العمل الحالي', null), true);

export const stopJob = () => {
  if (AI.job) {
    AI.job.stop = true;
    for (const c of AI.job.ctl) c.abort();
  }
};

/* reads the answer as it is written; `S.lv` remembers how little thinking this key's models accept */
export async function stream(parts, each) {
  let err;
  const list = await pickModels();
  for (let i = 0, tries = 0; i < list.length && tries < 7; tries++) {
    const lv = S.lv || 0,
      c = new AbortController(),
      mine = AI.job;
    let late = false,
      k;
    const wait = (s) => {
      clearTimeout(k);
      k = setTimeout(() => {
        late = true;
        c.abort();
      }, s * 1000);
    };
    mine?.ctl.add(c);
    wait(90);
    try {
      const th = ['minimal', 'low'][lv];
      let x;
      x = await fetch(API + `models/${list[i]}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        signal: c.signal,
        headers: { 'x-goog-api-key': AI.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          ...(th ? { generationConfig: { thinkingConfig: { thinkingLevel: th } } } : {}),
        }),
      });
      if (!x.ok) throw trouble(x.status, await x.json().catch(() => ({})));
      const rd = x.body.getReader(),
        de = new TextDecoder();
      let raw = '',
        all = '',
        end = '';
      for (;;) {
        const { value, done: fin } = await rd.read();
        if (!fin) wait(45);
        raw += fin ? '\n' : de.decode(value, { stream: true });
        const ls = raw.split('\n');
        raw = ls.pop();
        for (const l of ls) {
          if (!l.startsWith('data:')) continue;
          let j;
          try {
            j = JSON.parse(l.slice(5));
          } catch {
            continue;
          }
          if (j.error) throw trouble(j.error.code, j);
          const q = j.candidates?.[0];
          all += (q?.content?.parts || [])
            .filter((p) => !p.thought)
            .map((p) => p.text || '')
            .join('');
          end = q?.finishReason || end;
          if (j.promptFeedback?.blockReason) end = 'SAFETY';
        }
        each(all);
        if (fin) break;
      }
      if (!all.trim() || (end && !['STOP', 'MAX_TOKENS'].includes(end))) throw fail('no');
      return all;
    } catch (e) {
      if (mine?.stop) throw e.code ? e : fail('no');
      if (!e.code) e = fail(late ? 'busy' : 'net');
      if (e.code === 'key' || e.code === 'net') throw e;
      if (e.code === 'bad' && lv < 2) {
        S.lv = Math.max(S.lv || 0, lv + 1);
        save();
        continue;
      }
      if (e.code === 'quota' && e.wait && !err) {
        err = e;
        for (let n = e.wait * 2; n > 0 && !mine?.stop; n--) await new Promise((r) => setTimeout(r, 500));
        if (mine?.stop) throw e;
        continue;
      }
      if (!err || e.code !== 'model') err = e;
      i++;
    } finally {
      clearTimeout(k);
      mine?.ctl.delete(c);
    }
  }
  throw !err || err.code === 'bad' ? fail('no') : err;
}

export function init() {
  try {
    AI.key = localStorage.getItem('shareet-key') || '';
  } catch {}
}
