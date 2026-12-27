{
const $ = id => document.getElementById(id), app = $('app'), nav = $('nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const dirOf = s => /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr';
// اليوم رقم صحيح محسوب من التاريخ المحلي
const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const dayText = (n, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(n * 864e5).toLocaleDateString('ar-PS-u-nu-latn', { ...o, timeZone: 'UTC' });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
const days = n => plural(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا');
const LV = { 1: 'سهلة', 2: 'متوسطة', 3: 'صعبة' };
const QBOX = [1, 3, 7, 16, 35, 90], PBOX = [2, 7, 21, 60];

// ---------- الحفظ: نسخة على الهاتف ونسخة في قاعدة البيانات، والأحدث لكل عنصر يفوز ----------
const KEY = 'durba-v1', PARTS = ['q', 'p', 'd', 'x', 's'];
const S = { q: {}, p: {}, d: {}, x: {}, s: {} };
const mergeIn = o => { let changed = false; for (const k of PARTS) for (const [id, v] of Object.entries(o?.[k] || {})) if (v && typeof v === 'object' && (v.t || 0) > (S[k][id]?.t || 0)) { S[k][id] = structuredClone(v); changed = true; } return changed; };
let full = false;
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); full = false; } catch { full = true; } };
try { mergeIn(JSON.parse(localStorage.getItem(KEY))); } catch {}
const save = write;
const put = (k, id, patch) => { S[k][id] = { ...S[k][id], ...patch, t: Date.now() }; save(); return S[k][id]; };
// نافذتان مفتوحتان معًا تتبادلان التقدم
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { if (mergeIn(JSON.parse(e.newValue)) && ['today', 'problems', 'basics', 'progress'].includes(route())) render(false); } catch {} } });
navigator.storage?.persist?.().catch(() => {});

// ---------- المنطق ----------
const goal = () => S.s.main?.goal || 5;
const offTopics = () => S.s.main?.off || [];
const ALL = Object.keys(QS).flatMap(t => QS[t].map((_, i) => t + i));
const qOf = id => { const [, t, i] = id.match(/^([a-z]+)(\d+)$/); return { t, q: QS[t][i] }; };
const prob = id => PROBS.find(p => p.id === id);
const day = (n = dayNo()) => S.d[n] || { q: 0, ok: 0, p: 0, a: 0, x: 0 };
const PXP = { 1: 30, 2: 50, 3: 80 }, DAY_XP = 20, WEEK_XP = 100;
const addXp = n => { const k = dayNo(); put('d', k, { q: 0, ok: 0, p: 0, a: 0, x: 0, ...S.d[k], xp: Math.max(0, (S.d[k]?.xp || 0) + n) }); };
const bump = (f, n = 1, xp = 0) => {
  const k = dayNo(), d = { q: 0, ok: 0, p: 0, a: 0, x: 0, xp: 0, ...S.d[k] }, was = d.done;
  d[f] = Math.max(0, d[f] + n);
  d.done = d.q >= goal() || d.p + d.a + d.x > 0;
  d.xp = Math.max(0, d.xp + xp + (d.done && !was ? DAY_XP : !d.done && was ? -DAY_XP : 0));
  put('d', k, d);
  if (d.done && !was) toast(`اكتمل يومك وأُضيفت عقدة إلى الشجرة. +${DAY_XP} نقطة`);
  if (d.done !== was) remSync();
  settle();
};
const streak = () => {
  const list = Object.keys(S.d).filter(k => S.d[k].done).map(Number).sort((a, b) => a - b);
  let run = 0, best = 0, prev = -99, rest = -99;
  const step = n => n - prev === 1 || (n - prev === 2 && n - 1 - rest >= 7);
  for (const n of list) {
    if (step(n)) { if (n - prev === 2) rest = n - 1; run++; } else { run = 1; rest = -99; }
    prev = n; best = Math.max(best, run);
  }
  const t = dayNo();
  return { now: prev === t || step(t) ? run : 0, best, total: list.length };
};
const dueQ = () => ALL.filter(id => S.q[id]?.due <= dayNo() && !offTopics().includes(qOf(id).t)).sort((a, b) => S.q[a].due - S.q[b].due);
const pick = (n, topic) => {
  const pool = topic ? ALL.filter(id => qOf(id).t === topic) : ALL.filter(id => !offTopics().includes(qOf(id).t));
  const due = pool.filter(id => S.q[id]?.due <= dayNo()).sort((a, b) => S.q[a].due - S.q[b].due);
  const byT = {};
  for (const id of shuffle(pool.filter(id => !S.q[id]))) (byT[qOf(id).t] ||= []).push(id);
  const fresh = [], groups = shuffle(Object.values(byT));
  while (groups.some(g => g.length)) for (const g of groups) if (g.length) fresh.push(g.pop());
  const later = pool.filter(id => S.q[id] && S.q[id].due > dayNo()).sort((a, b) => S.q[a].due - S.q[b].due);
  return [...due, ...fresh, ...later].slice(0, n);
};
const solved = id => !!S.p[id]?.solved;
const probDue = id => solved(id) && S.p[id].due <= dayNo();
const todaysProblem = () => PROBS.find(p => S.p[p.id]?.on === dayNo()) || PROBS.find(p => S.p[p.id]?.due <= dayNo()) || PROBS.find(p => !solved(p.id) && !(S.p[p.id]?.due > dayNo())) || PROBS.find(p => !solved(p.id)) || PROBS[0];
const mastered = t => QS[t].filter((_, i) => (S.q[t + i]?.b || 0) >= 3).length;

// ---------- النقاط والرتب والشارات ----------
// الرتبة تعقيد زمني يتحسن كلما تدربت
const RANKS = [['O(n!)', 0], ['O(2ⁿ)', 150], ['O(n³)', 450], ['O(n²)', 900], ['O(n log n)', 1600], ['O(n)', 2600], ['O(√n)', 4000], ['O(log n)', 6000], ['O(α(n))', 9000], ['O(1)', 13000]];
const xpAll = () => Object.values(S.d).reduce((s, d) => s + (d.xp || 0), 0);
const rankOf = x => RANKS.findLastIndex(r => x >= r[1]);
const weekOf = (n = dayNo()) => Math.floor((n + 4) / 7), weekDays = w => Array.from({ length: 7 }, (_, i) => S.d[w * 7 - 4 + i]).filter(Boolean);
const WEEKLY = [
  { t: 'حل 3 مسائل هذا الأسبوع', n: 3, f: d => d.p + d.x },
  { t: 'أجب عن 25 سؤالًا إجابة صحيحة', n: 25, f: d => d.ok },
  { t: 'أكمل 5 أيام من الأسبوع', n: 5, f: d => d.done ? 1 : 0 },
  { t: 'اجمع 500 نقطة هذا الأسبوع', n: 500, f: d => d.xp || 0 }
];
const weekly = () => { const w = weekOf(), c = WEEKLY[w % WEEKLY.length], v = weekDays(w).reduce((s, d) => s + (c.f(d) || 0), 0); return { ...c, w, v: Math.min(v, c.n), done: !!S.s['w' + w] || v >= c.n }; };
const exts = () => Object.values(S.x).filter(x => !x.del).length;
const BADGES = [
  ['first', 'أول حل', 'حل أول مسألة', 1, () => PROBS.filter(p => solved(p.id)).length + exts()],
  ['s7', 'أسبوع كامل', 'سلسلة من 7 أيام', 7, () => streak().best],
  ['tree', 'شجرة مكتملة', '15 يومًا مكتملًا', 15, () => streak().total],
  ['s30', 'شهر متصل', 'سلسلة من 30 يومًا', 30, () => streak().best],
  ['p10', 'عشر مسائل', 'حل 10 مسائل', 10, () => PROBS.filter(p => solved(p.id)).length + exts()],
  ['p50', 'خمسون مسألة', 'حل 50 مسألة', 50, () => PROBS.filter(p => solved(p.id)).length + exts()],
  ['solo', 'دون مساعدة', '5 مسائل صعبة دون تلميح', 5, () => Object.values(S.p).filter(p => p.solo).length],
  ['eye', 'عين خبيرة', 'تمييز 10 أنماط', 10, () => Object.values(S.p).filter(p => p.eye).length],
  ['again', 'ذاكرة راسخة', 'إعادة حل 5 مسائل', 5, () => Object.values(S.p).reduce((s, p) => s + (p.redo || 0), 0)],
  ['q100', 'مئة إجابة', '100 إجابة صحيحة', 100, () => Object.values(S.q).reduce((s, q) => s + (q.ok || 0), 0)],
  ['topic', 'إتقان موضوع', 'إتقان كل أسئلة موضوع', 1, () => Object.keys(TOPICS).filter(t => mastered(t) === QS[t].length).length],
  ['w4', 'أربعة تحديات', 'إنجاز 4 تحديات أسبوعية', 4, () => Object.keys(S.s).filter(k => /^w\d+$/.test(k)).length]
];
const cheers = [];
const badgeSvg = (n, on) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 56 18v28L32 60 8 46V18Z" fill="${on ? '#ff5a36' : 'none'}" stroke="${on ? '#ff5a36' : 'var(--line)'}" stroke-width="3" stroke-linejoin="round"/>${on ? '<path d="m21 33 8 8 15-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : `<text x="32" y="38" text-anchor="middle" font-size="${String(n).length > 4 ? 12 : 15}" fill="var(--mute)" font-family="IBM Plex Mono,monospace">${n}</text>`}</svg>`;
const cheer = () => {
  const el = $('cheer'), c = cheers[0]; if (!c) { el.hidden = true; return; }
  el.innerHTML = `<div>${c.big ? `<p class="big">${esc(c.big)}</p>` : badgeSvg(0, true)}<h2>${esc(c.t)}</h2><p>${esc(c.d)}</p><button class="btn" id="cheer-ok">متابعة</button></div>`;
  el.hidden = false; $('cheer-ok').focus();
  $('cheer-ok').onclick = () => { cheers.shift(); cheer(); };
};
// يفحص ما استحقه المستخدم بعد كل حركة، ويسجله مرة واحدة
const settle = () => {
  const w = weekly();
  if (w.done && !S.s['w' + w.w]) { put('s', 'w' + w.w, { on: dayNo() }); addXp(WEEK_XP); cheers.push({ t: 'أنجزت تحدي الأسبوع', d: `${w.t}. أضيفت ${WEEK_XP} نقطة.` }); }
  for (const [id, t, d, n, f] of BADGES) if (!S.s['b-' + id] && f() >= n) { put('s', 'b-' + id, { on: dayNo() }); cheers.push({ t: `شارة جديدة: ${t}`, d }); }
  const r = rankOf(xpAll()), top = S.s.rank?.r || 0;
  if (r > top) { put('s', 'rank', { r }); cheers.push({ big: RANKS[r][0], t: 'ارتقيت إلى رتبة جديدة', d: 'تعقيدك يتحسن مع كل يوم تدريب.' }); }
  if (cheers.length && $('cheer').hidden) setTimeout(cheer, 500);
};

// ---------- الإشعارات ----------
const PUSH = 'https://raff-push.onrender.com', VKEY = 'BPsBQAjoRlrtQUITDEKuN0FF2lcTrZ2Xs5bFsdTXLPXYDIhqgddmtNtiRnZr7AsOimJCkQtoreb1nANDhytlIpw';
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent), installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const rem = () => ({ on: false, h: [18], skip: false, ...S.s.rem });
let remMsg = '', remBusy = false, installEvt = null;
const post = async (p, b, ms = 70000) => { const r = await fetch(PUSH + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms), keepalive: true }); if (!r.ok) throw Error(r.status); };
const subNow = async () => { const g = await navigator.serviceWorker.ready; return await g.pushManager.getSubscription() || g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(VKEY.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) }); };
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const pack = sub => { const r = rem(), last = Object.keys(S.d).filter(k => S.d[k].done).map(Number).sort((a, b) => b - a)[0]; return { app: 'durba', sub: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, h: r.h, skip: r.skip, done: last ? iso(last) : '', n: streak().now }; };
let syncT = 0;
const remSync = () => { if (!rem().on || !canPush || Notification.permission !== 'granted') return; clearTimeout(syncT); syncT = setTimeout(async () => { try { await post('/subscribe', pack(await subNow())); } catch {} }, 1200); };
const remSay = m => { remMsg = m; if (route() === 'options' && $('rem-msg')) $('rem-msg').textContent = m; };
const remSet = async patch => {
  if (remBusy) return; remBusy = true;
  const before = rem();
  try {
    if (patch.on && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') { remSay('لم يُمنح إذن الإشعارات. فعّله لتطبيق دُربة من إعدادات الهاتف ثم أعد المحاولة.'); return; }
    remSay('جارٍ الاتصال بخادم التذكير. قد يستغرق ذلك دقيقة.');
    put('s', 'rem', { ...before, ...patch });
    if (!before.on && !patch.on) { remSay(''); return; }
    const sub = await subNow();
    if (rem().on) { await post('/subscribe', pack(sub)); remSay('التذكير مفعّل. جرّب الإشعار التجريبي للتأكد.'); }
    else if (before.on) { await post('/unsubscribe', pack(sub)).catch(() => {}); await sub.unsubscribe(); remSay('أُوقف التذكير.'); }
    else remSay('');
  } catch { put('s', 'rem', before); remSay('تعذر الوصول إلى خادم التذكير. تحقق من الاتصال وأعد المحاولة.'); }
  finally { remBusy = false; if (route() === 'options') render(false); }
};
const remHtml = () => {
  const r = rem();
  if (isIOS && !installed()) return '<p>على iPhone تعمل الإشعارات بعد تثبيت التطبيق. من Safari اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»، وافتح دُربة من أيقونته.</p>';
  if (!canPush) return '<p>هذا المتصفح لا يدعم الإشعارات.</p>';
  const hours = [''].concat(Array.from({ length: 17 }, (_, i) => i + 7)), sel = (i, v) => `<select id="rem-h${i}" data-h="${i}">${hours.slice(i ? 0 : 1).map(h => `<option value="${h}" ${h === v ? 'selected' : ''}>${h === '' ? 'دون موعد ثانٍ' : String(h).padStart(2, '0') + ':00'}</option>`).join('')}</select>`;
  return `<button class="btn ${r.on ? 'alt' : ''}" data-act="rem" >${r.on ? 'أوقف التذكير' : 'فعّل التذكير اليومي'}</button>
    <div class="row"><label style="flex:1">الموعد الأول${sel(0, r.h[0])}</label><label style="flex:1">موعد ثانٍ${sel(1, r.h[1] ?? '')}</label></div>
    <label class="ck"><input type="checkbox" id="rem-skip" ${r.skip ? 'checked' : ''}>لا ترسل إذا أنجزت يومي</label>
    ${r.on ? '<button class="btn alt" data-act="remtest">أرسل إشعارًا تجريبيًا</button>' : ''}<p class="mute" id="rem-msg" role="status">${esc(remMsg)}</p>`;
};

// ---------- الحالة المؤقتة ----------
let ses = null, filter = 'all', ext = { title: '', src: 'LeetCode', lv: '2' }, results = null, runner = null;
const toast = (msg, label, fn) => {
  const el = $('toast');
  el.textContent = msg;
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { el.hidden = true; fn(); }; el.append(b); }
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.hidden = true, label ? 6000 : 3500);
};

// ---------- الشاشات ----------
const tree = total => {
  const n = total ? ((total - 1) % 15) + 1 : 0, full = n === 15 && day().done, W = 360;
  const next = day().done ? -1 : n % 15, filled = !day().done && n === 15 ? 0 : n;
  const pos = i => { const lv = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** lv; return [W - (k + .5) * W / 2 ** lv, 24 + lv * 47]; };
  let s = '';
  for (let i = 1; i < 15; i++) { const [a, b] = pos(i), [c, d] = pos((i - 1) >> 1); s += `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#fff" stroke-width="2" opacity="${i < filled ? 1 : .35}"/>`; }
  for (let i = 0; i < 15; i++) {
    const [x, y] = pos(i);
    s += `<circle cx="${x}" cy="${y}" r="${i === next ? 17 : 14}" fill="${i < filled ? '#fff' : i === next ? '#ff5a36' : 'var(--hero)'}" stroke="#fff" stroke-width="2" ${i > filled || (i === filled && next < 0) ? 'stroke-opacity=".5"' : ''}/>`;
    if (i < filled) s += `<path d="m${x - 6} ${y} 4.500 4.500 7.500-9" fill="none" stroke="#1240e0" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<svg class="tree" viewBox="0 0 360 190" role="img" aria-label="شجرة الأيام: ${filled} من 15">${s}</svg><p>${full ? 'اكتملت الشجرة. غدًا تبدأ شجرة جديدة.' : next >= 0 ? `العقدة البرتقالية هي يومك هذا. اكتمل ${filled} من 15.` : `اكتمل يومك. في الشجرة ${filled} من 15.`}</p>`;
};
const rankBar = () => { const x = xpAll(), i = rankOf(x), a = RANKS[i][1], b = RANKS[i + 1]?.[1]; return `<div class="rank"><code>${RANKS[i][0]}</code><div class="xp"><i style="width:${b ? (x - a) / (b - a) * 100 : 100}%"></i></div><span>${b ? `بقي ${b - x} نقطة` : `${x} نقطة`}</span></div>`; };
const installHtml = () => installed() ? '' : installEvt ? '<div class="card"><h3>ثبّت دُربة على هاتفك</h3><p class="mute">يفتح كتطبيق مستقل ويعمل دون اتصال.</p><button class="btn" data-act="install">تثبيت</button></div>' : isIOS ? '<div class="card"><h3>ثبّت دُربة قبل أن تبدأ</h3><p>من Safari اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». التقدم في المتصفح منفصل عن التقدم في التطبيق المثبت، والإشعارات تعمل بعد التثبيت فقط.</p></div>' : '';
const remOffer = () => canPush && !rem().on && !S.s.remno && (!isIOS || installed()) ? '<div class="card"><h3>تذكير يومي عند 18:00؟</h3><p class="mute">يمكنك تغيير الموعد من الإعدادات.</p><div class="row"><button class="btn" data-act="rem">فعّل</button><button class="btn alt" data-act="remno">ليس الآن</button></div></div>' : '';
const V = {
  today() {
    const st = streak(), d = day(), p = todaysProblem(), sp = S.p[p.id], due = dueQ().length, doneP = d.p + d.a > 0, wk = weekly();
    return `<div class="hero"><div><div class="top"><div><h1>دُربة</h1><span>${dayText(dayNo())}</span></div><div><b>${st.now}</b><span>${st.now === 2 ? 'يومان متتاليان' : st.now >= 3 && st.now <= 10 ? 'أيام متتالية' : 'يوم متتالٍ'}</span></div></div>${rankBar()}${tree(st.total)}</div></div>
    <div class="wrap">${installHtml()}<div>
      <div class="step"><h2>أسئلة اليوم</h2><p class="mute">${d.q >= goal() ? `أجبت عن ${d.q}، منها ${d.ok} صحيحة` : `${d.q} من ${goal()}${due ? `، وللمراجعة ${due}` : ''}`}</p><button class="btn go ${d.q >= goal() ? 'alt' : ''}" data-act="start">${d.q >= goal() ? 'المزيد' : d.q ? 'أكمل' : 'ابدأ'}</button></div>
      <div class="step"><h2>${esc(p.title)}</h2><p class="mute">مسألة اليوم، ${LV[p.lv]}${doneP ? '، أنجزتها' : sp?.solved ? '، إعادة حل' : ''}</p><button class="btn go ${doneP ? 'alt' : ''}" data-go="p-${p.id}">${doneP ? 'راجعها' : 'افتح'}</button></div>
    </div>
    <section><div class="tl"><h2>تحدي الأسبوع</h2><span>${wk.done ? 'أُنجز' : `${wk.v} من ${wk.n}`}</span></div><div class="bar"><i style="width:${wk.done ? 100 : wk.v / wk.n * 100}%"></i></div><p class="mute" style="margin-top:8px">${wk.t}. المكافأة ${WEEK_XP} نقطة.</p></section>
    ${remOffer()}
    <p class="mute">يُحسب اليوم بإنهاء الأسئلة أو بمسألة واحدة. ويوم راحة واحد كل أسبوع لا يكسر السلسلة.</p>
    <section><h2>مسألة حللتها خارج التطبيق</h2><p class="mute">من LeetCode أو Codeforces أو غيرهما. تُحسب ليومك.</p>
      <form id="extf" style="display:grid;gap:12px;margin-top:12px"><label>اسم المسألة<input id="ext-title" autocomplete="off" maxlength="120" value="${esc(ext.title)}"></label>
      <div class="row"><label style="flex:1">الموقع<select id="ext-src">${['LeetCode', 'Codeforces', 'موقع آخر'].map(o => `<option ${o === ext.src ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      <label style="flex:1">المستوى<select id="ext-lv">${[1, 2, 3].map(o => `<option value="${o}" ${String(o) === ext.lv ? 'selected' : ''}>${LV[o]}</option>`).join('')}</select></label></div>
      <button class="btn alt">أضفها إلى اليوم</button></form></section></div>`;
  },
  problems() {
    const F = { all: 'الكل', new: 'لم تُحل', due: 'للمراجعة', done: 'محلولة' };
    const list = PROBS.filter(p => filter === 'all' || (filter === 'new' ? !solved(p.id) : filter === 'due' ? probDue(p.id) : solved(p.id)));
    return `<div class="wrap"><div><h1>المسائل</h1><p class="mute">حللت ${PROBS.filter(p => solved(p.id)).length} من ${PROBS.length}. اسم النمط مخفي حتى تكتشفه.</p></div>
    <div class="chips">${Object.entries(F).map(([k, v]) => `<button data-filter="${k}" class="${k === filter ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div>${list.map(p => { const s = S.p[p.id]; return `<a class="item" href="#p-${p.id}"><span><h3>${esc(p.title)}</h3><span class="mute">${LV[p.lv]}${solved(p.id) ? `، <bdi>${p.pat}</bdi>` : ''}</span></span><span class="tag ${probDue(p.id) ? 'due' : solved(p.id) ? 'ok' : ''}">${probDue(p.id) ? 'أعد حلها' : solved(p.id) ? 'محلولة' : (s?.code && s.lang === 'py') || s?.note ? 'بدأتها' : ''}</span></a>`; }).join('') || `<p>${filter === 'due' ? 'لا توجد مسائل مستحقة للمراجعة اليوم.' : filter === 'done' ? 'لم تحل مسألة بعد. ابدأ بمسألة اليوم.' : 'حللت كل المسائل المتاحة.'}</p>`}</div></div>`;
  },
  basics() {
    return `<div class="wrap"><div><h1>الأساسيات</h1><p class="mute">اختر موضوعًا لجولة من خمسة أسئلة. السؤال الذي تخطئ فيه يعود غدًا، والذي تتقنه يتباعد.</p></div>
    <div>${Object.entries(TOPICS).map(([t, n]) => { const m = mastered(t), seen = QS[t].filter((_, i) => S.q[t + i]).length; return `<button class="item" data-topic="${t}"><span><h3>${n}</h3><span class="mute">رأيت ${seen} من ${QS[t].length}، وأتقنت ${m}</span></span><span class="tag">ابدأ</span></button>`; }).join('')}</div></div>`;
  },
  progress() {
    const st = streak(), t = dayNo(), wd = new Date().getDay(), start = t - wd - 14 * 7;
    const cells = Array.from({ length: 105 }, (_, i) => { const n = start + i, d = S.d[n]; return `<i class="${n > t ? 'f' : d?.done ? 'h2' : d?.q ? 'h1' : ''} ${n === t ? 'now' : ''}"></i>`; }).join('');
    const guesses = Object.values(S.p).filter(p => p.guess), right = Object.entries(S.p).filter(([id, p]) => p.guess && p.guess === prob(id)?.pat).length;
    const acc = Object.keys(TOPICS).map(k => { let n = 0, ok = 0; QS[k].forEach((_, i) => { n += S.q[k + i]?.n || 0; ok += S.q[k + i]?.ok || 0; }); return { k, n, r: n ? Math.round(ok / n * 100) : 0 }; }).sort((a, b) => (b.n > 0) - (a.n > 0) || a.r - b.r);
    const xs = Object.entries(S.x).filter(([, x]) => !x.del).sort((a, b) => b[1].day - a[1].day);
    return `<div class="wrap"><h1>التقدم</h1>
    <section><h2>الشارات</h2><p class="mute">${BADGES.filter(b => S.s['b-' + b[0]]).length} من ${BADGES.length}</p><div class="badges">${BADGES.map(([id, t, h, n, f]) => { const on = !!S.s['b-' + id], v = Math.min(f(), n); return `<div class="${on ? '' : 'lock'}">${badgeSvg(`${v}/${n}`, on)}${t}<small>${h}</small></div>`; }).join('')}</div></section>
    <section><h2>الرتب</h2><p class="mute">لديك ${xpAll()} نقطة. رتبتك تعقيد زمني يتحسن كلما تدربت.</p><ol class="ladder">${RANKS.map(([n, x], i) => { const k = rankOf(xpAll()); return `<li class="${i === k ? 'on' : i > k ? 'next' : ''}"><code>${n}</code><span>${x} نقطة</span></li>`; }).join('')}</ol></section>
    <div class="stats"><div><b>${st.now}</b>السلسلة الحالية</div><div><b>${st.best}</b>أطول سلسلة</div><div><b>${PROBS.filter(p => solved(p.id)).length + xs.length}</b>مسائل محلولة</div><div><b>${Object.keys(TOPICS).reduce((a, k) => a + mastered(k), 0)}</b>أسئلة متقنة من ${ALL.length}</div></div>
    <section><h2>آخر 15 أسبوعًا</h2><p class="mute" style="margin-bottom:10px">كل عمود أسبوع يبدأ بالأحد. الأغمق يوم مكتمل، والفاتح يوم بدأته.</p><div class="heat">${cells}</div></section>
    <section><h2>الدقة حسب الموضوع</h2><p class="mute" style="margin-bottom:12px">الأضعف أولًا، فهو الأولى بوقتك.</p><div style="display:grid;gap:14px">${acc.map(a => `<div><div class="tl"><span>${TOPICS[a.k]}</span><span>${a.n ? a.r + '%' : 'لم تبدأ'}</span></div><div class="bar"><i style="width:${a.r}%"></i></div></div>`).join('')}</div></section>
    <section><h2>تمييز النمط من أول قراءة</h2><p>${guesses.length ? `أصبت في ${right} من ${guesses.length}.` : 'خمّن النمط في أي مسألة ليظهر معدلك هنا.'}</p></section>
    ${xs.length ? `<section><h2>مسائل من خارج التطبيق</h2>${xs.slice(0, 40).map(([id, x]) => `<div class="item"><span><h3><bdi>${esc(x.title)}</bdi></h3><span class="mute">${esc(x.src)}، ${LV[x.lv] || ''}، ${dayText(Number(x.day) || t, { day: 'numeric', month: 'long' })}</span></span><button class="tag" style="min-height:44px;padding:0 6px" data-delx="${esc(id)}">حذف</button></div>`).join('')}</section>` : ''}
    <button class="btn alt" data-go="options">الإعدادات</button></div>`;
  },
  options() {
    return `<div class="wrap"><div class="head"><button class="x" data-go="progress">رجوع</button><h2>الإعدادات</h2></div>
    <section class="card"><h2>التذكير اليومي</h2>${remHtml()}</section>
    <label>عدد أسئلة اليوم<select id="set-goal">${[3, 5, 8, 10, 15].map(n => `<option ${n === goal() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <section><h2>مواضيع الأسئلة اليومية</h2>${Object.entries(TOPICS).map(([k, n]) => `<label class="ck"><input type="checkbox" id="set-${k}" data-tog="${k}" ${offTopics().includes(k) ? '' : 'checked'}>${n}</label>`).join('')}</section>
    <section style="display:grid;gap:12px"><h2>نسخة احتياطية</h2><p class="mute">${full ? 'تعذر الحفظ على هذا الهاتف لأن مساحة التخزين ممتلئة. انسخ تقدمك الآن.' : 'تقدمك محفوظ على هذا الهاتف وحده. انسخه من حين إلى آخر واحفظ النص في ملاحظاتك.'}</p>
      <button class="btn alt" data-act="copy">انسخ تقدمي</button><label>استعادة: الصق النسخة هنا<textarea id="restore" rows="3" dir="ltr"></textarea></label><button class="btn alt" data-act="restore">استعد التقدم</button></section></div>`;
  },
  quiz() {
    if (!ses) { location.replace('#today'); return ''; }
    if (ses.i >= ses.ids.length) return `<div class="wrap"><h1>انتهت الجولة</h1><p>أصبت في ${ses.ok} من ${ses.first} من المحاولة الأولى.</p>${ses.wrong.length ? `<section><h2>تعود إليك غدًا</h2>${ses.wrong.map(id => `<p style="margin-top:10px">${fmt(qOf(id).q[0])}</p>`).join('')}</section>` : ''}
      <div class="row"><button class="btn" data-go="${day().p + day().a ? 'today' : 'p-' + todaysProblem().id}">${day().p + day().a ? 'العودة إلى اليوم' : 'إلى مسألة اليوم'}</button><button class="btn alt" data-go="today">إنهاء</button></div></div>`;
    const id = ses.ids[ses.i], { t, q } = qOf(id), a = ses.ans;
    return `<div class="wrap"><div class="head"><button class="x" data-go="today">خروج</button><div style="flex:1"><div class="bar"><i style="width:${ses.i / ses.ids.length * 100}%"></i></div></div><span class="mute">${ses.i + 1} من ${ses.ids.length}</span></div>
    <div><p class="mute">${TOPICS[t]}${ses.i >= ses.first ? '، إعادة سؤال أخطأت فيه' : ''}</p><h2>${fmt(q[0])}</h2>${q[3] ? `<pre style="margin-top:14px">${esc(q[3])}</pre>` : ''}
    ${ses.ord.map(o => `<button class="opt ${a != null ? o === 0 ? 'good' : o === a ? 'bad' : '' : ''}" dir="${dirOf(q[1][o])}" data-ans="${o}" ${a != null ? 'disabled' : ''}>${fmt(q[1][o])}</button>`).join('')}</div>
    ${a != null ? `<div class="why" id="why"><p class="${a === 0 ? 'good-t' : 'bad-t'}">${a === 0 ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}${ses.gain ? `، +${ses.gain} نقطة` : ''}${a === 0 && ses.run > 2 ? `، ${ses.run} متتالية` : ''}</p><p>${fmt(q[2])}</p></div>
    <div class="row"><button class="btn" data-act="next">التالي</button>${a === 0 && ses.i < ses.first && !ses.guessed ? '<button class="btn alt" data-act="guess">كنت أخمّن</button>' : ''}</div>` : ''}</div>`;
  },
  problem(id) {
    const p = prob(id); if (!p) { location.replace('#problems'); return ''; }
    const s = S.p[id] || {}, hints = s.hints || 0;
    let seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7);
    const opts = [p.pat], pool = PATTERNS.filter(x => x !== p.pat);
    while (opts.length < 4) { seed = (seed * 1103515245 + 12345) >>> 0; opts.push(pool.splice((seed >>> 8) % pool.length, 1)[0]); }
    opts.sort();
    const names = p.args.split(', ');
    const ex = p.t.slice(0, 2).map(t => names.map((n, i) => `${n} = ${py(t[i])}`).join('\n') + `\n=> ${py(t.at(-1))}`);
    return `<div class="wrap"><div class="head"><button class="x" data-act="back">رجوع</button><span class="mute">${LV[p.lv]}${solved(id) ? '، حللتها سابقًا' : ''}</span></div>
    <div><h1>${esc(p.title)}</h1><p style="margin-top:10px">${fmt(p.d)}</p></div>
    ${ex.map(e => `<pre>${esc(e)}</pre>`).join('')}
    <section><h2>ما النمط المناسب؟</h2><p class="mute">قرر قبل أن تكتب.</p>${opts.map(o => `<button class="opt ${s.guess ? o === p.pat ? 'good' : o === s.guess ? 'bad' : '' : ''}" dir="ltr" data-pat="${o}" ${s.guess ? 'disabled' : ''}>${o}</button>`).join('')}</section>
    <section><label for="note"><h2>خطتك بكلماتك</h2></label><p class="mute">سطران يكفيان: الفكرة، ثم التعقيد المتوقع.</p><textarea id="note" rows="3" style="margin-top:8px">${esc(s.note)}</textarea></section>
    <section><h2>الحل بلغة Python</h2><p class="mute">جاهزة دون استيراد: <code>deque</code> و<code>Counter</code> و<code>defaultdict</code> و<code>heappush</code> و<code>bisect_left</code> و<code>inf</code> وغيرها.</p><div style="margin-top:10px"><textarea class="code" id="code" aria-label="محرر الكود" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off">${esc(codeOf(p))}</textarea>
      <div class="keys">${['Tab', '⇤', '←', '→', ':', '(', ')', '[', ']', '=', '_', ',', '.', '"', '+', '-', '*', '/', '%', '<', '>', '!', '{', '}', '#', 'for ', 'if ', 'while ', 'return ', 'range(', 'len('].map(k => `<button data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>
      <div class="row" style="margin-top:14px"><button class="btn" data-act="run" id="run">شغّل الاختبارات</button><button class="btn alt" data-act="reset">ابدأ الكود من جديد</button></div>
      <div id="results" aria-live="polite">${resultsHtml()}</div></section>
    <section><h2>تلميحات</h2>${p.h.slice(0, hints).map(h => `<p style="margin-top:10px">${fmt(h)}</p>`).join('')}
      <div class="row" style="margin-top:12px">${hints < 3 ? `<button class="btn alt" data-act="hint">${hints ? 'التلميح التالي' : 'أعطني تلميحًا'} (${hints + 1} من 3)</button>` : ''}${s.seen ? '' : '<button class="btn alt" data-act="reveal">اعرض الحل</button>'}</div></section>
    ${s.seen ? `<section id="sol" style="display:grid;gap:12px"><h2>الحل المرجعي</h2><p>${fmt(p.c)}</p><pre>${esc(p.s)}</pre>${s.on === dayNo() ? '<p class="mute">سُجلت محاولتك اليوم.</p>' : '<button class="btn" data-act="attempt">درست الحل، أعدها لي بعد يومين</button><p class="mute">تُحسب ليومك محاولة، ولا تُحسب المسألة محلولة حتى تحلها بنفسك.</p>'}</section>` : ''}</div>`;
  }
};
const starter = p => `def ${p.fn}(${p.args}):\n    `;
// كود محفوظ من نسخة JavaScript السابقة يبقى في `old` ولا يظهر في محرر Python
const codeOf = p => { const s = S.p[p.id]; return s?.code != null && s.lang === 'py' ? s.code : starter(p); };
const setCode = (id, code) => { const s = S.p[id]; put('p', id, { ...(s?.code && s.lang !== 'py' ? { old: s.code } : {}), code, lang: 'py' }); };
const py = v => v === null ? 'None' : v === true ? 'True' : v === false ? 'False' : Array.isArray(v) ? `[${v.map(py).join(', ')}]` : typeof v === 'object' ? `Node(${v.l || v.r ? [v.v, v.l, v.r].map(py).join(', ') : py(v.v)})` : JSON.stringify(v);
const resultsHtml = () => {
  if (!results) return '';
  if (results.wait) return `<p style="margin-top:14px">${pyReady ? 'جارٍ التشغيل' : 'جارٍ تجهيز Python. أول مرة تنزّل نحو 6 MB، وبعدها يعمل دون اتصال.'}</p>`;
  const { list, err, logs, note } = results, ok = list.filter(r => r.ok).length;
  return `<div style="margin-top:16px"><p class="${results.pass ? 'good-t' : 'bad-t'}">${results.pass ? 'نجحت كل الاختبارات' : err ? '' : `نجح ${ok} من ${results.total}`}</p>${note ? `<p>${note}</p>` : ''}${err ? `<p class="bad-t">${esc(err.title)}</p>${err.msg ? `<pre>${esc(err.msg)}</pre>` : ''}` : ''}
  ${list.filter(r => !r.ok).slice(0, 2).map(r => `<div class="res"><span class="mute">الاختبار ${r.i + 1}</span><pre>${esc(`input:    ${r.input}\nexpected: ${r.want}\n${r.error ? `error:    ${r.error}${r.line ? ` (line ${r.line})` : ''}` : 'got:      ' + r.got}`)}</pre></div>`).join('')}
  ${logs.length ? `<div class="res"><span class="mute">مخرجات print</span><pre>${esc(logs.slice(0, 30).join('\n'))}</pre></div>` : ''}</div>`;
};

// ---------- تشغيل Python داخل Worker معزول ومحدد بزمن ----------
let pyReady = false, job = null;
const stopPy = () => { runner?.terminate(); runner = null; pyReady = false; };
const warm = () => {
  if (runner) return;
  try { runner = new Worker('pyworker.js'); } catch { job?.({ broken: 'worker' }); return; }
  runner.onmessage = ({ data }) => { if (data.ready) { pyReady = true; if (results?.wait && $('results')) $('results').innerHTML = resultsHtml(); } if (data.broken) stopPy(); job?.(data); };
  runner.onerror = e => { e.preventDefault(); stopPy(); job?.({ broken: e.message }); };
};
const tidy = s => s.replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019\u201a]/g, "'").replace(/\u2014/g, '--').replace(/\u2013/g, '-').replace(/\u2026/g, '...').replace(/\u00a0/g, ' ').replace(/\t/g, '    ');
const run = p => {
  const code = tidy($('code').value), list = [];
  let logs = '', timer;
  const finish = err => {
    clearTimeout(timer); job = null;
    const pass = !err && list.length === p.t.length && list.every(r => r.ok);
    results = { list, logs: logs ? logs.trimEnd().split('\n') : [], err, pass, total: p.t.length, note: pass ? recordSolve(p) : '' };
    if (route() !== 'p-' + p.id) return;
    $('results').innerHTML = resultsHtml(); $('run').disabled = false;
    $('results').scrollIntoView({ block: 'nearest' });
  };
  job = m => {
    if (m.started) timer = setTimeout(() => { stopPy(); finish({ title: `توقف التشغيل بعد 6 ثوانٍ عند الاختبار ${list.length + 1}. تحقق من حلقة لا تنتهي أو تعقيد مرتفع.` }); warm(); }, 6000);
    else if (m.log != null) logs += m.log;
    else if (m.r) { const t = p.t[m.r.i]; list.push({ ...m.r, want: py(t.at(-1)), input: t.slice(0, -1).map(py).join(', ') }); }
    else if (m.broken) finish({ title: 'تعذر تجهيز Python. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.' });
    else if (m.missing) finish({ title: `لم أجد دالة باسم ${p.fn}. أبقِ الاسم كما هو.` });
    else if (m.fail) finish({ title: m.line ? `خطأ في السطر ${m.line}` : 'خطأ في الكود', msg: m.fail });
    else if (m.end) finish(null);
  };
  results = { wait: true }; $('results').innerHTML = resultsHtml(); $('run').disabled = true;
  warm();
  runner?.postMessage({ code, fn: p.fn, tests: JSON.stringify(p.t) });
};
const recordSolve = p => {
  const s = S.p[p.id] || {}, t = dayNo();
  if (s.solved && s.on === t) return 'سُجل حلك اليوم من قبل.';
  if (s.solved && s.due > t) return `المراجعة القادمة بعد ${days(s.due - t)}.`;
  const helped = s.seen || (s.hints || 0) >= 2, b = helped ? 0 : s.solved ? Math.min(3, (s.b || 0) + 1) : 1;
  const xp = helped ? Math.round(PXP[p.lv] / 2) : PXP[p.lv];
  put('p', p.id, { solved: true, b, due: t + PBOX[b], on: t, redo: (s.redo || 0) + (s.solved ? 1 : 0), solo: s.solo || (p.lv === 3 && !s.seen && !s.hints) });
  bump('p', 1, xp);
  return `+${xp} نقطة. ${helped ? 'حُسبت بمساعدة. ' : ''}تعود للمراجعة بعد ${days(PBOX[b])}. التعقيد المرجعي: ${fmt(p.c)}.`;
};

// ---------- التنقل والأحداث ----------
const route = () => decodeURIComponent(location.hash.slice(1)) || 'today';
let shown = '';
const render = (top = true) => {
  const r = route(), isP = r.startsWith('p-');
  if (r !== shown) {
    results = null; if (job) { job = null; stopPy(); }
    // إعادة حل مسألة مستحقة تبدأ بمحرر فارغ ودون تلميحات ظاهرة
    if (isP && prob(r.slice(2))) { const id = r.slice(2), s = S.p[id]; if (s?.due <= dayNo() && s.on < dayNo() && s.fresh !== dayNo()) put('p', id, { code: starter(prob(id)), lang: 'py', old: s.code || '', hints: 0, seen: false, guess: '', note: '', fresh: dayNo() }); }
  }
  shown = r;
  const y = app.scrollTop;
  app.innerHTML = isP ? V.problem(r.slice(2)) : (Object.hasOwn(V, r) && r !== 'problem' ? V[r] : V.today)();
  app.scrollTop = top ? 0 : y;
  if (isP) warm();
  nav.hidden = isP || r === 'quiz';
  for (const a of nav.children) a.classList.toggle('on', a.hash === '#' + (r === 'options' ? 'progress' : r));
};
const setQ = () => { ses.ord = shuffle([0, 1, 2, 3]); ses.ans = null; ses.guessed = false; };
const start = (n, topic) => {
  const ids = pick(n, topic);
  if (!ids.length) return toast('فعّل موضوعًا واحدًا على الأقل من الإعدادات.');
  ses = { ids, first: ids.length, i: 0, ok: 0, wrong: [] };
  setQ(); location.hash = 'quiz'; if (shown === 'quiz') render();
};
const grade = (id, right) => {
  const s = S.q[id] || { b: 0, n: 0, ok: 0 }, early = s.due > dayNo();
  const b = right ? early ? s.b : Math.min(5, s.n ? s.b + 1 : 1) : 0;
  put('q', id, { b, n: s.n + 1, ok: s.ok + (right ? 1 : 0), due: right && early ? s.due : dayNo() + QBOX[b] });
};
const type = txt => { const c = $('code'); c.focus(); if (!document.execCommand('insertText', false, txt)) { c.setRangeText(txt, c.selectionStart, c.selectionEnd, 'end'); c.dispatchEvent(new Event('input', { bubbles: true })); } };
const copyBackup = () => {
  let bin = ''; for (const b of new TextEncoder().encode(JSON.stringify(S))) bin += String.fromCharCode(b);
  const txt = 'DURBA1:' + btoa(bin);
  (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => toast('نُسخ تقدمك. الصقه في مكان آمن.'), () => { $('restore').value = txt; $('restore').select(); toast('تعذر النسخ التلقائي. انسخ النص من المربع.'); });
};
const keepScroll = id => { render(false); if (id) $(id)?.scrollIntoView({ block: 'nearest' }); };

app.addEventListener('mousedown', e => { if (e.target.closest('[data-key]')) e.preventDefault(); });
app.addEventListener('click', e => {
  const el = e.target.closest('button'); if (!el) return;
  const d = el.dataset, id = route().slice(2), p = route().startsWith('p-') ? prob(id) : null;
  if (d.go) location.hash = d.go;
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.topic) start(5, d.topic);
  else if (d.ans) {
    if (ses.ans != null) return;
    const q = ses.ids[ses.i], a = +d.ans, right = a === 0;
    ses.ans = a;
    if (ses.i < ses.first) {
      ses.prev = S.q[q] ? { ...S.q[q] } : null;
      ses.run = right ? (ses.run || 0) + 1 : 0;
      const early = S.q[q]?.due > dayNo();
      // المراجعة قبل موعدها لا تُكافأ إلا بنقطتين، حتى لا يصبح التكرار طريقًا للنقاط
      ses.gain = right ? early ? 2 : 10 + 2 * Math.min(5, ses.run - 1) : early ? 0 : 3;
      grade(q, right); bump('q', 1, ses.gain); if (right) { ses.ok++; bump('ok'); } else { ses.wrong.push(q); ses.ids.push(q); }
    } else { ses.gain = 0; if (!right) ses.ids.push(q); }
    keepScroll('why');
  }
  else if (d.pat) { { const hit = d.pat === p.pat; put('p', id, { guess: d.pat, eye: S.p[id]?.eye || hit }); if (hit && !S.p[id].eyeXp) { put('p', id, { eyeXp: true }); addXp(5); toast('أصبت النمط. +5 نقاط'); } settle(); } keepScroll(); }
  else if (d.key) {
    const c = $('code');
    if (d.key === '←' || d.key === '→') { const n = Math.max(0, c.selectionStart + (d.key === '→' ? 1 : -1)); c.focus(); c.setSelectionRange(n, n); }
    else if (d.key === '⇤') {
      // يحذف حتى أربع مسافات من بداية السطر الحالي
      const at = c.selectionStart, from = c.value.lastIndexOf('\n', at - 1) + 1, n = Math.min(4, c.value.slice(from).match(/^ */)[0].length);
      if (n) { c.focus(); c.setSelectionRange(from, from + n); if (!document.execCommand('delete')) { c.setRangeText('', from, from + n, 'end'); c.dispatchEvent(new Event('input', { bubbles: true })); } const to = Math.max(from, at - n); c.setSelectionRange(to, to); }
    }
    else type(d.key === 'Tab' ? '    ' : d.key);
  }
  else if (d.delx) {
    const x = S.x[d.delx]; if (!x) return;
    const set = del => { put('x', d.delx, { del }); if (x.day === dayNo()) bump('x', del ? -1 : 1, (del ? -1 : 1) * PXP[x.lv]); render(false); };
    set(true); toast('حُذفت المسألة.', 'تراجع', () => set(false));
  }
  else switch (d.act) {
    case 'start': start(Math.max(goal() - day().q, 0) || 5); break;
    case 'next': ses.i++; if (ses.i < ses.ids.length) setQ(); render(); break;
    case 'guess': { const q = ses.ids[ses.i]; ses.guessed = true; put('q', q, { b: 0, due: dayNo() + 1 }); ses.wrong.push(q); keepScroll(); toast('سيعود هذا السؤال غدًا.'); break; }
    case 'rem': if (route() !== 'options') location.hash = 'options'; remSet({ on: !rem().on }); break;
    case 'remno': put('s', 'remno', { on: dayNo() }); render(false); break;
    case 'remtest': remSay('جارٍ الإرسال.'); subNow().then(s => post('/test', pack(s))).then(() => remSay('أُرسل. يظهر خلال ثوانٍ.'), () => remSay('لم يُرسل. انتظر عشر ثوانٍ وأعد المحاولة.')); break;
    case 'install': installEvt.prompt(); installEvt = null; render(false); break;
    case 'copy': copyBackup(); break;
    case 'restore': { let ok = false; try { const b = $('restore').value.trim(); if (!b.startsWith('DURBA1:')) throw 0; mergeIn(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.slice(7)), c => c.charCodeAt(0))))); write(); ok = true; } catch {} toast(ok ? 'استُعيد تقدمك.' : 'النص غير صالح. الصق النسخة كاملة كما نُسخت.'); if (ok) render(false); break; }
    case 'back': location.hash = 'problems'; break;
    case 'run': run(p); break;
    case 'hint': put('p', id, { hints: (S.p[id]?.hints || 0) + 1 }); keepScroll(); break;
    case 'reveal': put('p', id, { seen: true }); keepScroll(); $('sol')?.scrollIntoView(); break;
    case 'attempt': put('p', id, { on: dayNo(), due: dayNo() + 2, b: 0 }); bump('a', 1, 15); keepScroll(); break;
    case 'reset': { const old = $('code').value; setCode(id, starter(p)); keepScroll(); toast('أُعيد الكود إلى البداية.', 'تراجع', () => { setCode(id, old); if (route() === 'p-' + id) keepScroll(); }); break; }
  }
});
app.addEventListener('input', e => {
  const el = e.target, id = route().slice(2);
  if (el.id === 'code') {
    // مسافة بادئة تلقائية بعد السطر الجديد، وتعمل مع لوحات مفاتيح Android
    // لوحة مفاتيح iPhone تستبدل علامات الاقتباس بأخرى مائلة ترفضها Python
    if (/[\u201c\u201d\u2018\u2019]/.test(el.value)) { const at = el.selectionStart; el.value = el.value.replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'"); el.setSelectionRange(at, at); }
    if (/^insert(LineBreak|Paragraph)$/.test(e.inputType) || (e.inputType === 'insertText' && e.data === '\n')) {
      const before = el.value.slice(0, el.selectionStart).split('\n'), line = before.at(-2) || '';
      const pad = line.match(/^\s*/)[0] + (/[:{([]\s*(#.*)?$/.test(line) ? '    ' : '');
      if (pad && !before.at(-1)) type(pad);
    }
    setCode(id, el.value);
  }
  if (el.id === 'note') put('p', id, { note: el.value });
  if (el.id === 'ext-title') ext.title = el.value;
});
app.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'ext-src') ext.src = el.value;
  if (el.id === 'ext-lv') ext.lv = el.value;
  if (el.dataset.h != null) { const h = [0, 1].map(i => $('rem-h' + i).value).filter(v => v !== '').map(Number); remSet({ h: [...new Set(h)] }); }
  if (el.id === 'rem-skip') remSet({ skip: el.checked });
  if (el.id === 'set-goal') put('s', 'main', { goal: +el.value });
  if (el.dataset.tog) put('s', 'main', { off: el.checked ? offTopics().filter(k => k !== el.dataset.tog) : [...offTopics(), el.dataset.tog] });
});
app.addEventListener('submit', e => {
  e.preventDefault();
  const title = ext.title.trim(); if (!title) { $('ext-title').focus(); return toast('اكتب اسم المسألة أولًا.'); }
  put('x', 'x' + Date.now(), { title, src: ext.src, lv: +ext.lv, day: dayNo() });
  ext.title = ''; const was = day().done; bump('x', 1, PXP[ext.lv]); if (was) toast(`أُضيفت المسألة. +${PXP[ext.lv]} نقطة`); render(false);
});
addEventListener('hashchange', () => render());
// العودة إلى التطبيق في يوم جديد تحدّث شاشة اليوم
let seenDay = dayNo();
document.addEventListener('visibilitychange', () => { if (!document.hidden && dayNo() !== seenDay) { seenDay = dayNo(); if (route() === 'today') render(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (route() === 'today') render(false); });
addEventListener('appinstalled', () => { installEvt = null; if (route() === 'today') render(false); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
remSync();
}
