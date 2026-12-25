{
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => Math.max(0, Math.round(Number(v) || 0));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const east = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const isEn = s => (s.match(/[A-Za-z]/g) || []).length > (s.match(/[\u0621-\u064a]/g) || []).length;
const CLOTH = ['#0f6f7c', '#a8413a', '#365a9c', '#8a5a14', '#7a3f8c', '#3d6b3a', '#b0476f', '#4a4f5c'];
const cloth = id => CLOTH[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % CLOTH.length];
const pct = b => b.total ? clamp(Math.round(num(b.page) / b.total * 100), 0, 100) : 0;
const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

/* ---------- storage: db when signed in, this browser otherwise ---------- */
const COLS = ['books', 'days', 'words', 'quotes', 'texts', 'prog', 'state'];
const D = Object.fromEntries(COLS.map(c => [c, new Map()]));
let db = null, assets = null, sample = null, ready = false;
const pend = new Map(), busy = new Set();
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const all = c => [...D[c]].map(([id, d]) => ({ ...d, id }));
const one = (c, id) => D[c].has(id) ? { ...D[c].get(id), id } : null;
const dump = () => Object.fromEntries(COLS.map(k => [k, [...D[k]]]));
function save(c, id, data) {
  if (!ready) return;
  if (data) { data = { ...data }; delete data.id; D[c].set(id, data); } else D[c].delete(id);
  if (!db) { try { localStorage.setItem('raff', JSON.stringify(dump())); } catch { toast('تعذّر الحفظ: مساحة التخزين في المتصفح ممتلئة أو معطلة'); } return; }
  pend.set(c + '/' + id, data); flush(c + '/' + id);
}
async function flush(k) {
  if (busy.has(k) || !pend.has(k)) return;
  busy.add(k);
  const v = pend.get(k);
  try {
    if (v) await db.doc(k).set(v); else await db.doc(k).delete();
    if (pend.get(k) === v) pend.delete(k);
    busy.delete(k);
    if (pend.has(k)) flush(k);
  } catch {
    busy.delete(k);
    toast('تعذّر حفظ آخر تغيير', 'إعادة المحاولة', () => [...pend.keys()].forEach(flush));
  }
}
const note = t => { $('#note').textContent = t || ''; $('#note').hidden = !t; };
async function boot() {
  db = window.claude?.use ? await claude.use('db').catch(() => null) : null;
  if (!db) {
    const s = ls('raff') || {};
    COLS.forEach(c => (s[c] || []).forEach(([i, d]) => D[c].set(i, d)));
    navigator.storage?.persist?.().catch(() => {});
    ready = true; return start();
  }
  const got = new Set();
  const late = setTimeout(() => { if (!ready && $('#boot')) $('#boot').textContent = 'التحميل يستغرق وقتاً أطول من المعتاد. تحقّق من الاتصال بالإنترنت.'; }, 10000);
  COLS.forEach(c => db.collection(c).onSnapshot(s => {
    if (s.metadata?.fromCache && !got.has(c)) return;
    const m = new Map(s.docs.map(d => [d.id, d.data()]));
    for (const k of [...pend.keys(), ...busy]) { const [cc, id] = k.split('/'); if (cc === c) D[c].has(id) ? m.set(id, D[c].get(id)) : m.delete(id); }
    const diff = JSON.stringify([...m].sort()) !== JSON.stringify([...D[c]].sort());
    D[c] = m; got.add(c);
    if (!ready && got.size === COLS.length) { clearTimeout(late); ready = true; start(); }
    else if (ready && diff && $('#rd').hidden && !$('#dlg').open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render();
  }, () => { if (!ready && $('#boot')) $('#boot').textContent = 'تعذّر تحميل بياناتك. أعد فتح الصفحة للمحاولة من جديد.'; }));
}
if (window.claude?.use) {
  claude.use('assets').then(a => assets = a).catch(() => {});
  claude.use('sample').then(s => sample = s).catch(() => {});
}
const set = () => ({ gb: 10, gq: 4, ge: 10, ...(D.state.get('settings') || {}) });
const qst = () => ({ done: 0, k: 0, ...(D.state.get('quran') || {}) });
function log(f, n) {
  const k = dayKey(), d = { ...(D.days.get(k) || {}) };
  d[f] = Math.max(0, (d[f] || 0) + n); save('days', k, d);
}

/* file bytes: this device first, then the stored upload */
const mem = new Map();
const idb = new Promise(r => { try { const q = indexedDB.open('raff', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const idbDo = async (mode, fn) => { const d = await idb; if (!d) return null; return new Promise(r => { try { const q = fn(d.transaction('f', mode).objectStore('f')); q.onsuccess = () => r(q.result ?? null); q.onerror = () => r(null); } catch { r(null); } }); };
const keep = (id, blob) => { mem.set(id, blob); return idbDo('readwrite', s => s.put(blob, id)); };
async function bytes(b) {
  let f = mem.get(b.id) || await idbDo('readonly', s => s.get(b.id));
  if (!f && b.asset) { const r = await fetch('/_blob/' + encodeURIComponent(b.asset)); if (!r.ok) throw Error('fetch'); f = await r.blob(); keep(b.id, f); }
  if (!f) throw Error('missing');
  return f;
}
const libs = {};
const lib = u => libs[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete libs[u]; no(Error('lib')); }; document.head.append(s); });
const CDN = 'vendor/';
async function pdfDoc(blob) {
  await lib(CDN + 'pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.js';
  return pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
}
async function epubText(file) {
  await lib(CDN + 'jszip.min.js');
  const z = await JSZip.loadAsync(file), px = t => new DOMParser().parseFromString(t, 'application/xml');
  const read = async p => { const f = z.file(p) || z.file(decodeURIComponent(p)); return f ? f.async('string') : ''; };
  const opfP = px(await read('META-INF/container.xml')).getElementsByTagNameNS('*', 'rootfile')[0]?.getAttribute('full-path');
  if (!opfP) throw Error('epub');
  const opf = px(await read(opfP)), dir = opfP.replace(/[^/]*$/, ''), tag = n => [...opf.getElementsByTagNameNS('*', n)];
  const items = Object.fromEntries(tag('item').map(i => [i.getAttribute('id'), i.getAttribute('href')]));
  const ch = [];
  for (const r of tag('itemref')) {
    const href = items[r.getAttribute('idref')]; if (!href) continue;
    const path = new URL(href.split('#')[0], 'http://x/' + dir).pathname.slice(1), src = await read(path);
    let doc = new DOMParser().parseFromString(src, 'application/xhtml+xml');
    if (doc.querySelector('parsererror')) doc = new DOMParser().parseFromString(src, 'text/html');
    const B = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,div,td', body = doc.querySelector('body'); if (!body) continue;
    let p = [...body.querySelectorAll(B)].filter(e => !e.querySelector(B)).map(e => [/^h/i.test(e.localName) ? 1 : 0, e.textContent.replace(/\s+/g, ' ').trim()]).filter(x => x[1]);
    if (!p.length && body.textContent.trim()) p = [[0, body.textContent.replace(/\s+/g, ' ').trim()]];
    if (p.length) ch.push({ t: p.find(x => x[0])?.[1].slice(0, 80) || `القسم ${ch.length + 1}`, p });
  }
  if (!ch.length) throw Error('epub');
  return { ch, title: tag('title')[0]?.textContent.trim(), author: tag('creator')[0]?.textContent.trim() };
}
async function plainText(file) {
  const b = await file.arrayBuffer(); let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1256').decode(b); }
  let p = t.split(/\r?\n\s*\r?\n/); if (p.length < 4) p = t.split(/\r?\n/);
  p = p.map(x => [0, x.replace(/\s+/g, ' ').trim()]).filter(x => x[1]);
  if (!p.length) throw Error('empty');
  const ch = []; for (let i = 0; i < p.length; i += 50) ch.push({ t: `القسم ${ch.length + 1}`, p: p.slice(i, i + 50) });
  return { ch };
}
const wc = c => c.p.reduce((a, x) => a + x[1].split(' ').length, 0);

/* ---------- navigation ---------- */
let R = { v: 'today' }, F = { st: 'all', q: '', tab: 's', w: '' }, dl = null;
const TABS = [['today', 'اليوم', '<path d="M4 20V7l8-4 8 4v13M9 20v-6h6v6"/>'], ['lib', 'المكتبة', '<path d="M5 4h4v16H5zM9 4h4v16H9zM14 5l4-1 3 15-4 1z"/>'], ['quran', 'القرآن', '<path d="M12 7c-3-2-6-2-9-1v12c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zM12 7v12"/>'], ['en', 'الإنجليزية', '<path d="M4 18l5-12 5 12M6 14h6M20 11v7M20 14.500a3 3 0 1 0 0 1"/>']];
function go(v, id) { R = { v, id }; render(); $('#main').scrollTop = 0; }
function render() {
  const cur = { book: 'lib', review: 'en' }[R.v] || R.v;
  $('#nav').innerHTML = TABS.map(t => `<button data-a="go" data-v="${t[0]}" ${cur === t[0] ? 'aria-current="page"' : ''}>${ic(t[2])}${t[1]}</button>`).join('');
  $('#main').innerHTML = V[R.v]();
}
let tt;
function toast(msg, act, fn) {
  const t = $('#toast'); t.textContent = ''; const s = document.createElement('span'); s.className = 'sp'; s.textContent = msg; t.append(s);
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, act ? 7000 : 3500);
}
const words = () => all('words'), due = () => words().filter(w => (w.due || '') <= dayKey());
function streak() { let n = 0, i = 0; const on = k => { const d = D.days.get(k); return d && (d.b || d.q || d.s >= 60 || d.w); }; if (!on(dayKey())) i = -1; while (on(dayKey(plus(i)))) { n++; i--; } return n; }
const dayN = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n > 2 && n < 11 ? n + ' أيام' : n + ' يوماً';
const STAT = { read: 'أقرأ الآن', want: 'أريد قراءتها', done: 'أنهيتها' };

/* ---------- views ---------- */
const V = {
  today() {
    const s = set(), d = D.days.get(dayKey()) || {}, q = qst(), st = streak();
    const bs = all('books').filter(b => b.status !== 'done').sort((a, b) => (b.up || 0) - (a.up || 0));
    const spine = (w, hh, c, t, p, a) => `<button class="spine" style="width:${w}px;height:${hh}px;background:${c}" ${a} aria-label="${esc(t)}، ${p}٪"><i style="height:${p}%"></i><b>${esc(t.length > 34 ? t.slice(0, 32) + '…' : t)}</b><small>${p}%</small></button>`;
    const goals = [['صفحات من الكتب', d.b || 0, s.gb], ['صفحات القرآن', d.q || 0, s.gq], ['دقائق القراءة بالإنجليزية', Math.floor((d.es || 0) / 60), s.ge]];
    const wk = Array.from({ length: 7 }, (_, i) => plus(i - 6)), mins = wk.map(x => Math.round((D.days.get(dayKey(x))?.s || 0) / 60)), mx = Math.max(10, ...mins);
    return `<div class="hero big"><div><div class="in"><div class="row"><h1 class="sp">رفّ القراءة</h1><button data-a="settings" aria-label="الأهداف اليومية" style="background:#ffffff24">الأهداف</button></div>
      <p class="mut">${st ? `تقرأ بانتظام منذ ${dayN(st)}` : 'ابدأ بصفحة واحدة اليوم'}</p>
      <div class="shelf">${spine(58, 226, '#14574f', 'القرآن الكريم', Math.round(q.done / 604 * 100), 'data-a="wird"')}${bs.map(b => spine(clamp(34 + (b.total || 200) / 14, 38, 74), clamp(150 + (b.total || 200) / 7, 158, 236), cloth(b.id), b.title, pct(b), `data-a="go" data-v="book" data-id="${esc(b.id)}"`)).join('')}<button class="spine add" style="width:76px;height:170px" data-a="add">أضف كتاباً</button></div></div>
      <div class="board"></div></div></div>
    <div class="wrap"><section><h2>هدف اليوم</h2>${goals.map(g => `<div class="goal"><b style="font-weight:500">${g[0]}</b><span class="mut">${g[1]} من ${g[2]}</span><div class="bar"><i style="width:${clamp(g[1] / (g[2] || 1) * 100, 0, 100)}%"></i></div></div>`).join('')}</section>
    ${due().length ? `<section class="empty"><h2>${due().length} من الكلمات تنتظر المراجعة</h2><button class="pri" data-a="go" data-v="review">ابدأ المراجعة</button></section>` : ''}
    <section><h2 style="margin-bottom:8px">دقائق القراءة هذا الأسبوع</h2><div class="week">${wk.map((x, i) => `<div class="${i === 6 ? 'now' : ''}"><span>${mins[i]}</span><i style="height:${mins[i] / mx * 110}px"></i>${x.toLocaleDateString('ar', { weekday: 'short' }).replace('يوم ', '')}</div>`).join('')}</div></section></div>`;
  },
  lib() {
    const bs = all('books'), q = F.q.trim().toLowerCase();
    const list = bs.filter(b => (F.st === 'all' || b.status === F.st) && (!q || (b.title + ' ' + (b.author || '')).toLowerCase().includes(q))).sort((a, b) => (b.up || 0) - (a.up || 0));
    const qs = all('quotes').sort((a, b) => b.at - a.at);
    return `<div class="wrap"><div class="row"><h1 class="sp">المكتبة</h1><button class="pri" data-a="add">أضف كتاباً</button></div>
    <div class="chips">${[['all', 'الكل'], ...Object.entries(STAT), ['quotes', 'الاقتباسات']].map(([k, t]) => `<button data-a="filt" data-v="${k}" aria-pressed="${F.st === k}">${t}</button>`).join('')}</div>
    ${F.st === 'quotes' ? (qs.map(quoteH).join('') || '<div class="empty"><p>لا توجد اقتباسات بعد. حدّد نصاً أثناء القراءة لحفظه هنا.</p></div>')
      : `${bs.length > 5 ? `<input id="libq" type="search" placeholder="ابحث بالعنوان أو المؤلف" aria-label="بحث في المكتبة" value="${esc(F.q)}">` : ''}<div>${list.map(b => `<button class="li" data-a="go" data-v="book" data-id="${esc(b.id)}"><span class="cov" style="background:${cloth(b.id)}"></span><div><b>${esc(b.title)}</b><span class="mut">${esc(b.author || 'مؤلف غير محدد')}</span><div class="bar" style="height:6px;margin-top:6px"><i style="width:${pct(b)}%"></i></div></div><span class="mut">${pct(b)}%</span></button>`).join('') || `<div class="empty"><h2>${bs.length ? 'لا كتب في هذا التصنيف' : 'الرف فارغ'}</h2><p>أضف ملف PDF أو EPUB أو TXT لتقرأه هنا، أو سجّل كتاباً ورقياً لمتابعة صفحاته.</p></div>`}</div>`}</div>`;
  },
  book() {
    const b = one('books', R.id); if (!b) return V.lib();
    const qs = all('quotes').filter(q => q.book === b.id).sort((a, c) => c.at - a.at);
    return `<div class="wrap"><button class="sec" style="justify-self:start" data-a="go" data-v="lib">المكتبة</button>
    <div style="display:flex;gap:18px;align-items:flex-end"><div style="flex:none;width:118px;height:168px;border-radius:4px 9px 9px 4px;background:${cloth(b.id)};color:#fff;padding:16px 12px;box-shadow:inset -9px 0 9px #0003;overflow:hidden;font-size:15px;line-height:1.5;font-weight:500">${esc(b.title.slice(0, 60))}</div>
    <div><h1 style="font-size:24px;overflow-wrap:anywhere">${esc(b.title)}</h1><p class="mut">${esc(b.author || '')}</p><p class="num" style="margin-top:8px">${pct(b)}%</p><p class="mut">صفحة ${num(b.page)} من ${num(b.total)}</p></div></div>
    <div class="bar"><i style="width:${pct(b)}%"></i></div>
    <div class="row">${b.kind !== 'paper' ? `<button class="pri" data-a="open" data-id="${esc(b.id)}">${b.page ? 'أكمل القراءة' : 'ابدأ القراءة'}</button>` : `<button class="pri" data-a="dlg" data-v="page">سجّل الصفحة التي وصلت إليها</button>`}<button class="sec" data-a="dlg" data-v="quote">أضف اقتباساً</button><button class="sec" data-a="dlg" data-v="edit">تعديل</button><button class="dan" data-a="dlg" data-v="del">حذف</button></div>
    <section><h2>الاقتباسات</h2>${qs.map(quoteH).join('') || '<p class="mut">لم تحفظ اقتباساً من هذا الكتاب بعد.</p>'}</section></div>`;
  },
  quran() {
    const q = qst(), s = set(), left = 604 - q.done, days = Math.ceil(left / Math.max(1, s.gq));
    const jz = i => { const a = Q ? Q.j[i] : i ? i * 20 + 2 : 1, z = i < 29 ? (Q ? Q.j[i + 1] : (i + 1) * 20 + 2) : 605; return clamp((q.done + 1 - a) / (z - a), 0, 1) * 100; };
    if (!Q) loadQ().then(() => R.v === 'quran' && $('#rd').hidden && render()).catch(() => { if ($('#ql')) $('#ql').textContent = 'تعذّر تحميل نص المصحف. تحقّق من الاتصال وأعد فتح القسم.'; });
    const f = F.sq || '';
    return `<div class="hero big"><div><div class="in" style="padding-bottom:22px"><h1>ورد القرآن</h1><p class="mut">${q.k ? `ختمات مكتملة: ${q.k}. ` : ''}بهدفك اليومي الحالي تختم في ${plus(days).toLocaleDateString('ar-PS-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <div class="juz" role="img" aria-label="أنجزت ${q.done} صفحة من 604">${Array.from({ length: 30 }, (_, i) => `<i style="--p:${jz(i)}%"></i>`).join('')}</div>
      <div class="row"><div class="sp"><span class="num">${q.done}</span> <span class="mut">من 604 صفحات</span></div><button class="pri" data-a="wird">${q.done ? 'أكمل الورد' : 'ابدأ الختمة'}</button></div></div></div></div>
    <div class="wrap"><div class="chips"><button data-a="qtab" data-v="s" aria-pressed="${F.tab === 's'}">السور</button><button data-a="qtab" data-v="j" aria-pressed="${F.tab === 'j'}">الأجزاء</button><button data-a="dlg" data-v="qpage">الانتقال إلى صفحة</button></div>
    ${!Q ? '<p id="ql">جارٍ تحميل المصحف…</p>' : F.tab === 'j' ? `<div>${Q.j.map((p, i) => `<button class="li" data-a="mus" data-p="${p}"><div><b>الجزء ${i + 1}</b></div><span class="mut">صفحة ${p}</span></button>`).join('')}</div>`
      : `<input id="sq" type="search" placeholder="ابحث عن سورة" aria-label="ابحث عن سورة" value="${esc(f)}"><div id="sl">${surahs()}</div>`}
    <p class="mut">النص برواية حفص، من مشروع quran-json (رخصة CC BY 4.0)، وترقيم الصفحات وفق مصحف المدينة.</p></div>`;
  },
  en() {
    const w = words().sort((a, b) => b.at - a.at), n = due().length, f = F.w.trim().toLowerCase();
    const ts = [...all('texts').sort((a, b) => b.at - a.at), ...TEXTS];
    return `<div class="wrap"><div class="row"><h1 class="sp">الإنجليزية</h1><button class="pri" data-a="dlg" data-v="newtext">نص جديد</button></div>
    <section class="empty"><p class="num">${n}</p><p>${w.length ? 'كلمات حان وقت مراجعتها' : 'المس أي كلمة أثناء القراءة لتحفظها، ثم تظهر هنا للمراجعة.'}</p>${n ? '<button class="pri" data-a="go" data-v="review">ابدأ المراجعة</button>' : ''}</section>
    <section><h2>نصوص للقراءة</h2>${ts.map(t => { const p = D.prog.get(t.id); return `<button class="li" data-a="text" data-id="${esc(t.id)}"><div><b class="en">${esc(t.title)}</b><span class="mut">${esc(t.level || 'نص خاص بك')}، ${t.body.join(' ').split(/\s+/).length} كلمة</span></div><span class="mut">${p ? (p.of ? `${num(p.score)} من ${num(p.of)}` : 'مقروء') : ''}</span></button>`; }).join('')}</section>
    <section><h2 style="margin-bottom:8px">كلماتي (${w.length})</h2>${w.length > 6 ? `<input id="wq" type="search" placeholder="ابحث في كلماتك" aria-label="ابحث في كلماتك" value="${esc(F.w)}">` : ''}<div id="wl">${wordRows(w, f)}</div></section></div>`;
  },
  review() {
    const l = due().sort((a, b) => (a.box || 0) - (b.box || 0)), w = l[0];
    if (!w) return `<div class="wrap"><h1>انتهت المراجعة</h1><p>لا توجد كلمات أخرى مستحقة اليوم.</p><button class="pri" style="justify-self:start" data-a="go" data-v="en">العودة إلى الإنجليزية</button></div>`;
    return `<div class="wrap"><div class="row"><button class="sec" data-a="go" data-v="en">إنهاء</button><span class="mut">المتبقي: ${l.length}</span></div>
    <section class="empty" style="justify-items:center;text-align:center;padding:36px 20px;gap:18px"><p class="en" style="font-size:36px;font-weight:600;overflow-wrap:anywhere">${esc(w.w)}</p><p class="en" style="text-align:center">${esc(w.c || '')}</p>
    ${R.show ? `<p style="font-size:20px">${esc(w.m || 'لم تُسجّل معنى لهذه الكلمة')}</p>${w.en ? `<p class="en mut">${esc(w.en)}</p>` : ''}<div class="row"><button style="background:var(--bg)" data-a="rate" data-id="${esc(w.id)}" data-v="0">لم أتذكرها</button><button class="pri" data-a="rate" data-id="${esc(w.id)}" data-v="1">تذكرتها</button></div>` : '<button class="pri" data-a="show">أظهر المعنى</button>'}</section></div>`;
  }
};
const quoteH = q => `<blockquote dir="auto">${esc(q.text)}<div class="row" style="font:14px Alexandria,sans-serif;direction:rtl"><span class="mut sp">${esc(one('books', q.book)?.title || 'كتاب محذوف')}${q.page ? `، صفحة ${num(q.page)}` : ''}</span><button data-a="copy" data-id="${esc(q.id)}">نسخ</button><button class="dan" data-a="delq" data-id="${esc(q.id)}">حذف</button></div></blockquote>`;
const wordRows = (w, f) => w.filter(x => !f || (x.w + ' ' + (x.m || '')).toLowerCase().includes(f)).slice(0, 200).map(x => `<button class="li" data-a="word" data-id="${esc(x.id)}"><div><b class="en">${esc(x.w)}</b><span class="mut">${esc(x.m || 'أضف المعنى')}</span></div></button>`).join('');
const bare = s => s.replace(/[\u064b-\u0655\u0670]/g, '').replace(/[أإآٱ]/g, 'ا');
const surahs = () => Q.s.map((s, i) => [s, i]).filter(([s]) => bare(s[0]).includes(bare((F.sq || '').trim()))).map(([s, i]) => `<button class="li" data-a="mus" data-p="${s[3]}"><span class="mut" style="width:28px">${i + 1}</span><div><b>${esc(s[0])}</b><span class="mut">${s[1] ? 'مدنية' : 'مكية'}، عدد الآيات ${s[2]}</span></div><span class="mut">صفحة ${s[3]}</span></button>`).join('') || '<p>لا توجد سورة بهذا الاسم.</p>';

/* ---------- reading clock ---------- */
let clock = null, touched = 0;
['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => touched = Date.now(), true));
setInterval(() => {
  if (!clock || document.hidden || Date.now() - touched > 180000) return;
  clock.s += 5; if (clock.s >= 60) punch();
}, 5000);
function punch() {
  if (!clock?.s) return;
  const k = dayKey(), d = { ...(D.days.get(k) || {}) }; d.s = (d.s || 0) + clock.s; if (clock.en) d.es = (d.es || 0) + clock.s; clock.s = 0; save('days', k, d);
}

/* ---------- readers ---------- */
let X = null, Q = null, qp = null;
const ui = { fs: 1, ...(ls('raff-ui') || {}) };
const rd = $('#rd');
const themeDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
function skin() { const n = ui.night ?? themeDark(); rd.className = n ? 'dark' : 'lite'; rd.style.setProperty('--fs', ui.fs); ls('raff-ui', ui); }
function openRd(x, top, body, bot) {
  X = x; clock = { s: 0, en: x.en }; touched = Date.now(); skin(); rd.hidden = false;
  rd.innerHTML = `<div class="top"><button data-a="close">إغلاق</button><b dir="auto">${esc(top)}</b>${x.t !== 'pdf' ? '<button data-a="fs" data-v="-1" aria-label="تصغير الخط">أ−</button><button data-a="fs" data-v="1" aria-label="تكبير الخط">أ+</button>' : '<button data-a="zoom" data-v="-1" aria-label="تصغير">−</button><button data-a="zoom" data-v="1" aria-label="تكبير">+</button>'}<button data-a="night">ليلي</button></div><div class="pg" id="pg" tabindex="0">${body}</div><div class="bot" id="bot">${bot || ''}</div>`;
}
function closeRd() { keepPos(true); punch(); X?.doc?.destroy?.(); X = null; clock = null; rd.hidden = true; rd.innerHTML = ''; render(); }
async function openBook(id) {
  const b = one('books', id); if (!b) return;
  openRd({ t: b.kind, id, en: b.lang === 'en' }, b.title, '<p style="padding:30px;text-align:center">جارٍ فتح الكتاب…</p>');
  const me = X;
  try {
    const f = await bytes(b);
    if (b.kind === 'pdf') { const doc = await pdfDoc(f); if (X !== me) return doc.destroy(); X.doc = doc; X.p = clamp(b.page || 1, 1, doc.numPages); X.z = 1; drawPdf(); }
    else { const j = JSON.parse(await f.text()); if (X !== me) return; X.ch = j.ch; X.cw = j.ch.map(wc); X.c = clamp(b.pos?.c || 0, 0, j.ch.length - 1); drawText(b.pos?.r || 0); }
  } catch (e) {
    if (X === me) $('#pg').innerHTML = `<p style="padding:30px;text-align:center">${e.message === 'missing' ? 'ملف هذا الكتاب غير موجود على هذا الجهاز. احذفه وأضفه من جديد لتقرأه هنا.' : 'تعذّر فتح الملف. تحقّق من الاتصال ثم أعد المحاولة.'}</p>`;
  }
}
async function drawPdf() {
  const x = X, tk = x.tk = {}; x.job?.cancel();
  $('#bot').innerHTML = `<button class="sec" data-a="turn" data-v="-1" ${x.p < 2 ? 'disabled' : ''}>السابقة</button><button data-a="dlg" data-v="jump">${x.p} من ${x.doc.numPages}</button><button class="pri" data-a="turn" data-v="1" ${x.p >= x.doc.numPages ? 'disabled' : ''}>التالية</button><button data-a="dlg" data-v="quote">اقتباس</button>`;
  try {
    const pg = await x.doc.getPage(x.p); if (X !== x || x.tk !== tk) return;
    const box = $('#pg'), w = Math.min(box.clientWidth, 900) * x.z, v1 = pg.getViewport({ scale: 1 }), dpr = Math.min(devicePixelRatio || 1, 2.5);
    const sc = Math.min(w / v1.width * dpr, Math.sqrt(12e6 / (v1.width * v1.height))), vp = pg.getViewport({ scale: sc }), c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height; c.style.width = w + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'صفحة ' + x.p);
    x.job = pg.render({ canvasContext: c.getContext('2d'), viewport: vp }); await x.job.promise;
    if (X !== x || x.tk !== tk) return;
    box.replaceChildren(c); box.scrollTop = 0; box.scrollLeft = (c.offsetWidth - box.clientWidth) / 2;
  } catch (e) { if (e?.name !== 'RenderingCancelledException' && X === x) $('#pg').textContent = 'تعذّر عرض هذه الصفحة.'; }
}
function drawText(r = 0) {
  const c = X.ch[X.c], en = isEn(c.p.slice(0, 8).map(p => p[1]).join(' ')); if (clock) clock.en = en;
  $('#pg').innerHTML = `<div class="txt ${en ? 'en' : ''}">${c.p.map(p => p[0] ? `<h2>${esc(p[1])}</h2>` : `<p>${esc(p[1])}</p>`).join('')}</div>`;
  const pg = $('#pg'); requestAnimationFrame(() => { pg.scrollTop = r * Math.max(0, pg.scrollHeight - pg.clientHeight); X && (X.last = pageOf(), foot()); });
  pg.onscroll = () => { clearTimeout(pg.t); pg.t = setTimeout(() => X?.ch && (foot(), keepPos()), 400); };
}
const ratio = () => { const p = $('#pg'), m = p.scrollHeight - p.clientHeight; return m > 4 ? clamp(p.scrollTop / m, 0, 1) : 1; };
const pageOf = () => Math.max(1, Math.ceil((X.cw.slice(0, X.c).reduce((a, b) => a + b, 0) + ratio() * X.cw[X.c]) / 250));
function foot() { $('#bot').innerHTML = `<button class="sec" data-a="chap" data-v="-1" ${X.c ? '' : 'disabled'}>السابق</button><button data-a="dlg" data-v="toc">الفهرس، صفحة ${pageOf()}</button><button class="pri" data-a="chap" data-v="1" ${X.c < X.ch.length - 1 ? '' : 'disabled'}>التالي</button><button data-a="dlg" data-v="quote">اقتباس</button>`; }
function keepPos() {
  if (!X || !(X.doc || X.ch)) return;
  const b = one('books', X.id); if (!b) return;
  let p, pos = b.pos, add = 0;
  if (X.doc) { p = X.p; add = X.add || 0; X.add = 0; }
  else { p = Math.min(pageOf(), b.total || 1e9); pos = { c: X.c, r: +ratio().toFixed(4) }; const d = p - (X.last ?? p); X.last = p; add = d > 0 && d < 16 ? d : 0; }
  if (p === b.page && JSON.stringify(pos) === JSON.stringify(b.pos) && !add) return;
  const end = b.total && p >= b.total;
  save('books', b.id, { ...b, page: p, pos: pos || null, up: Date.now(), status: end ? 'done' : 'read' });
  if (add) log('b', add);
  if (end && b.status !== 'done') toast('أنهيت الكتاب، ونُقل إلى الكتب المنتهية');
}
let kt; const soon = () => { clearTimeout(kt); kt = setTimeout(keepPos, 900); };
addEventListener('visibilitychange', () => { if (document.hidden) { keepPos(); punch(); } });
addEventListener('pagehide', () => { keepPos(); punch(); });

/* Quran */
const loadQ = () => qp ||= (async () => {
  const r = await fetch('quran.json'); if (!r.ok) throw Error('q');
  const rs = r.body?.getReader(), parts = []; let n = 0;
  if (!rs) return Q = await r.json();
  for (;;) { const { done, value } = await rs.read(); if (done) break; parts.push(value); n += value.length; if ($('#ql')) $('#ql').textContent = `جارٍ تحميل المصحف… ${(n / 1048576).toFixed(1)} ميغابايت`; }
  return Q = JSON.parse(await new Blob(parts).text());
})().catch(e => { qp = null; throw e; });
async function openMus(p) {
  openRd({ t: 'mus', p }, 'المصحف', '<p id="ql" style="padding:30px;text-align:center">جارٍ تحميل المصحف…</p>');
  const me = X; try { await loadQ(); if (X === me) drawMus(); } catch { if (X === me) $('#pg').textContent = 'تعذّر تحميل نص المصحف. تحقّق من الاتصال ثم أعد المحاولة.'; }
}
function drawMus() {
  const pg = Q.p[X.p - 1], BS = Q.p[0][0][2], done = qst().done; let h = '', open = false;
  for (const [s, n, t] of pg) {
    if (n === 1) { if (open) h += '</p>'; h += `<h2>سورة ${esc(Q.s[s - 1][0])}</h2>${s !== 1 && s !== 9 ? `<p class="bs">${esc(BS)}</p>` : ''}<p>`; open = true; }
    if (!open) { h += '<p>'; open = true; }
    h += `${esc(t)}\u00a0<span>\u06dd${east(n)}</span> `;
  }
  const jz = Q.j.filter(a => a <= X.p).length;
  rd.querySelector('.top b').textContent = `${Q.s[pg[0][0] - 1][0]}، الجزء ${jz}`;
  $('#pg').innerHTML = `<div class="mus">${h}</p></div>`; $('#pg').scrollTop = 0;
  $('#bot').innerHTML = `<button class="sec" data-a="turn" data-v="-1" ${X.p < 2 ? 'disabled' : ''} aria-label="الصفحة السابقة">السابقة</button><button data-a="dlg" data-v="qpage">${X.p}</button>${X.p === done + 1 ? '<button class="pri" data-a="qdone">أتممت الصفحة</button>' : `<button data-a="qhere">${X.p <= done ? 'مقروءة، ابدأ وردي منها' : 'ابدأ وردي من هنا'}</button>`}<button class="sec" data-a="turn" data-v="1" ${X.p > 603 ? 'disabled' : ''} aria-label="الصفحة التالية">التالية</button>`;
}
function turn(d) {
  if (!X) return;
  if (X.t === 'mus' && Q) { const p = X.p + d; if (p > 0 && p < 605) { X.p = p; drawMus(); } }
  else if (X.doc) { const p = X.p + d; if (p > 0 && p <= X.doc.numPages) { X.p = p; X.add = (X.add || 0) + (d > 0 ? 1 : -1); if (X.add < 0) X.add = 0; drawPdf(); soon(); } }
}
let sx = null;
rd.addEventListener('touchstart', e => sx = e.touches.length === 1 && e.target.closest('#pg') ? [e.touches[0].clientX, e.touches[0].clientY] : null, { passive: true });
rd.addEventListener('touchend', e => {
  if (!sx || !X || (X.z || 1) > 1 || String(getSelection())) return;
  const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
  const ltr = X.t === 'pdf' && one('books', X.id)?.lang === 'en'; turn((dx > 0) !== ltr ? 1 : -1);
}, { passive: true });
addEventListener('keydown', e => {
  if (!X || $('#dlg').open || !/^Arrow(Left|Right)$/.test(e.key)) return;
  const ltr = X.t === 'pdf' && one('books', X.id)?.lang === 'en'; turn((e.key === 'ArrowLeft') !== ltr ? 1 : -1);
});

/* English texts */
const textOf = id => one('texts', id) || TEXTS.find(t => t.id === id);
function openText(id) {
  const t = textOf(id); if (!t) return;
  openRd({ t: 'text', id, en: true, ans: {} }, t.title, '', '');
  drawT();
}
function drawT() {
  const t = textOf(X.id), top = $('#pg').scrollTop, own = D.texts.has(X.id);
  const n = t.q?.length || 0, k = Object.keys(X.ans).length;
  $('#pg').innerHTML = `<div class="txt en"><h2 style="margin-top:0">${esc(t.title)}</h2>${t.body.map(p => `<p>${esc(p)}</p>`).join('')}</div><div class="wrap" style="max-width:680px;padding-top:0">${n ? `<h2>أسئلة الفهم</h2><div>${t.q.map((q, i) => `<div class="q"><b class="en">${esc(q.q)}</b>${q.o.map((o, j) => `<button class="en ${X.ans[i] === undefined ? '' : j === q.a ? 'ok' : j === X.ans[i] ? 'no' : ''}" data-a="ans" data-i="${i}" data-j="${j}" ${X.ans[i] === undefined ? '' : 'disabled style="opacity:1"'}>${esc(o)}</button>`).join('')}${X.ans[i] !== undefined ? `<p dir="auto">${esc(q.why || '')}</p>` : ''}</div>`).join('')}</div>${k === n ? `<p class="num">${t.q.filter((q, i) => X.ans[i] === q.a).length} من ${n}</p>` : ''}` : `<div class="row"><button class="pri" data-a="readdone">أنهيت قراءة النص</button>${sample ? '<button class="sec" data-a="mkq">أنشئ أسئلة فهم</button>' : ''}</div>`}${own ? '<button class="dan" style="justify-self:start" data-a="deltext">حذف هذا النص</button>' : ''}</div>`;
  $('#pg').scrollTop = top; $('#bot').innerHTML = '<span class="mut" style="padding:10px">المس أي كلمة لمعرفة معناها وحفظها</span>';
}
function wordAt(x, y) {
  let n, o; const r = document.caretRangeFromPoint?.(x, y);
  if (r) { n = r.startContainer; o = r.startOffset; } else { const p = document.caretPositionFromPoint?.(x, y); n = p?.offsetNode; o = p?.offset; }
  if (n?.nodeType !== 3) return null;
  const s = n.data, L = /[A-Za-z'’-]/; let a = o, z = o; while (a > 0 && L.test(s[a - 1])) a--; while (z < s.length && L.test(s[z])) z++;
  const w = s.slice(a, z).replace(/^['’-]+|['’-]+$/g, ''); if (!/[A-Za-z]{2}/.test(w)) return null;
  const g = document.createRange(); g.setStart(n, a); g.setEnd(n, z); const near = [...g.getClientRects()].some(b => x > b.left - 6 && x < b.right + 6 && y > b.top - 6 && y < b.bottom + 6); if (!near) return null;
  const i = Math.max(...['. ', '? ', '! '].map(m => s.lastIndexOf(m, a - 1))), e = s.slice(z).search(/[.!?](\s|$)/);
  return { w: w.replace(/’/g, "'"), c: s.slice(i < 0 ? 0 : i + 2, e < 0 ? s.length : z + e + 1).trim().slice(0, 400) };
}
let sel = '';
document.addEventListener('selectionchange', () => { const s = getSelection(); if (s && !s.isCollapsed && s.anchorNode?.parentElement?.closest?.('.txt')) sel = String(s).trim().slice(0, 2000); });
const aiErr = e => ({ not_granted: 'لم يُسمح للتطبيق باستخدام Claude.', rate_limited: 'بلغت حدّ الاستخدام الآن. حاول لاحقاً.', session_expired: 'انتهت الجلسة. سجّل الدخول من جديد.' }[e?.code] || 'تعذّر الحصول على إجابة. حاول مرة أخرى.');
const okQ = q => Array.isArray(q) ? q.filter(x => x && x.q && Array.isArray(x.o) && x.o.length > 1 && Number.isInteger(x.a) && x.a >= 0 && x.a < x.o.length).map(x => ({ q: String(x.q), o: x.o.map(String), a: x.a, why: String(x.why || '') })) : [];
const QF = '"q":[4 objects {"q":"question in English","o":["4 options of similar length"],"a":index of the correct option, varied,"why":"one-sentence explanation in Arabic"}]';

/* ---------- dialogs ---------- */
const dlg = $('#dlg');
const acts = (t, x = '') => `<div class="row"><button class="pri" type="submit">${t}</button><button type="button" class="sec" data-a="x">إلغاء</button>${x}</div>`;
const stSel = v => `<label>الحالة<select id="f-st" name="status">${Object.entries(STAT).map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const bookF = b => `<label>العنوان<input id="f-t" name="title" required maxlength="200" value="${esc(b.title)}"></label><label>المؤلف<input id="f-a" name="author" maxlength="120" value="${esc(b.author)}"></label>${b.kind === 'paper' ? `<label>عدد الصفحات<input id="f-n" name="total" type="number" inputmode="numeric" min="1" max="20000" required value="${b.total || ''}"></label>` : ''}${stSel(b.status || 'read')}`;
const G = {
  add: () => `<div class="g"><h2>أضف كتاباً</h2><button class="pri" data-a="pick">اختر ملفاً (PDF أو EPUB أو TXT)</button><button class="sec" data-a="dlg" data-v="paper">كتاب ورقي أتابع صفحاته</button><button data-a="x">إلغاء</button></div>`,
  paper: () => `<form data-f="paper"><h2>كتاب ورقي</h2>${bookF({ kind: 'paper' })}${acts('أضف إلى الرف')}</form>`,
  wait: a => `<div class="g"><h2>جارٍ تجهيز الكتاب</h2><p>${esc(a)}</p></div>`,
  file: a => `<form data-f="file"><h2>تفاصيل الكتاب</h2>${bookF(a)}<p class="mut">${a.kind === 'text' ? `يُعرض نص الكتاب دون صوره، في نحو ${a.total} صفحة.` : `عدد الصفحات: ${a.total}`}</p>${acts('أضف إلى الرف')}</form>`,
  edit: () => `<form data-f="edit"><h2>تعديل الكتاب</h2>${bookF(one('books', R.id))}${acts('حفظ')}</form>`,
  del: () => `<form data-f="del"><h2>حذف الكتاب؟</h2><p>سيُحذف «${esc(one('books', R.id).title)}» مع ملفه واقتباساته نهائياً.</p>${acts('احذف نهائياً')}</form>`,
  page: () => { const b = one('books', R.id); return `<form data-f="page"><h2>إلى أي صفحة وصلت؟</h2><label>رقم الصفحة من ${b.total}<input id="f-p" name="p" type="number" inputmode="numeric" min="0" max="${b.total}" required value="${b.page || ''}"></label>${acts('سجّل')}</form>`; },
  quote: () => { const b = one('books', X?.id || R.id); return `<form data-f="quote"><h2>اقتباس جديد</h2><label>النص<textarea id="f-q" name="text" dir="auto" required maxlength="2000">${esc(X ? sel : '')}</textarea></label><label>الصفحة<input id="f-qp" name="page" type="number" inputmode="numeric" min="0" value="${X?.doc ? X.p : X?.ch ? pageOf() : b.page || ''}"></label>${acts('احفظ الاقتباس')}</form>`; },
  jump: () => `<form data-f="jump"><h2>الانتقال إلى صفحة</h2><label>من 1 إلى ${X.doc.numPages}<input id="f-j" name="p" type="number" inputmode="numeric" min="1" max="${X.doc.numPages}" required></label>${acts('انتقل')}</form>`,
  qpage: () => `<form data-f="qpage"><h2>الانتقال إلى صفحة</h2><label>من 1 إلى 604<input id="f-j" name="p" type="number" inputmode="numeric" min="1" max="604" required></label>${acts('انتقل')}</form>`,
  toc: () => `<div class="g"><h2>الفهرس</h2><div>${X.ch.map((c, i) => `<button class="li" data-a="toc" data-i="${i}" ${i === X.c ? 'style="font-weight:700"' : ''}><div dir="auto">${esc(c.t)}</div></button>`).join('')}</div><button data-a="x">إغلاق</button></div>`,
  settings: () => { const s = set(); return `<form data-f="settings"><h2>الأهداف اليومية</h2><label>صفحات الكتب<input id="g1" name="gb" type="number" inputmode="numeric" min="1" max="500" required value="${s.gb}"></label><label>صفحات القرآن<input id="g2" name="gq" type="number" inputmode="numeric" min="1" max="604" required value="${s.gq}"></label><label>دقائق القراءة بالإنجليزية<input id="g3" name="ge" type="number" inputmode="numeric" min="1" max="600" required value="${s.ge}"></label>${acts('حفظ')}<p class="mut">بياناتك محفوظة على هذا الجهاز فقط. تشمل النسخة الاحتياطية التقدّم والكلمات والاقتباسات، ولا تشمل ملفات الكتب.</p><div class="row"><button type="button" class="sec" data-a="backup">نسخة احتياطية</button><button type="button" class="sec" data-a="restore">استعادة</button></div></form>`; },
  word: a => `<form data-f="word"><h2 class="en" style="font-size:28px;overflow-wrap:anywhere">${esc(a.w)}</h2>${a.c ? `<p class="en">${esc(a.c)}</p>` : ''}<label>المعنى<textarea id="f-m" name="m" dir="auto" maxlength="500" style="min-height:70px">${esc(a.m)}</textarea></label><p class="en mut" id="wen">${esc(a.en)}</p>${sample ? '<button type="button" class="sec" data-a="explain">اشرحها في سياقها</button>' : ''}<p id="aim" role="status" class="mut"></p>${acts(a.id ? 'حفظ' : 'أضف إلى كلماتي', a.id ? '<button type="button" class="dan" data-a="delw">حذف</button>' : '')}</form>`,
  newtext: () => `<div class="g"><h2>نص جديد</h2>${sample ? `<form data-f="gen"><label>موضوع يكتبه لك Claude<input id="f-topic" name="topic" maxlength="120" required placeholder="مثال: cloud reliability"></label><label>المستوى<select id="f-lv" name="lv"><option>B2</option><option selected>C1</option></select></label><button class="pri" type="submit">أنشئ النص مع أسئلته</button><p id="aim" role="status" class="mut"></p></form>` : ''}<form data-f="paste"><label>أو الصق نصاً لديك<textarea id="f-body" name="body" class="en" maxlength="30000" required></textarea></label><label>العنوان<input id="f-tt" name="title" dir="auto" maxlength="120" required></label><div class="row"><button class="sec" type="submit">أضف النص</button><button type="button" data-a="x">إغلاق</button></div></form></div>`
};
let A = null;
function show(n, a) { dl = n; A = a; dlg.innerHTML = G[n](a); if (!dlg.open) dlg.showModal(); }
const hide = () => { dl = null; dlg.close(); };
dlg.addEventListener('close', () => { dl = null; });

$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const ext = f.name.split('.').pop().toLowerCase(), name = f.name.replace(/\.[^.]+$/, '');
  show('wait', 'تُقرأ الصفحات والعنوان من الملف.');
  try {
    let a;
    if (ext === 'pdf' || f.type === 'application/pdf') { const d = await pdfDoc(f); a = { kind: 'pdf', blob: new Blob([f], { type: 'application/pdf' }), total: d.numPages, title: name, author: '' }; d.destroy(); }
    else { const t = ext === 'epub' ? await epubText(f) : await plainText(f), all = t.ch.reduce((s, c) => s + wc(c), 0); a = { kind: 'text', blob: new Blob([JSON.stringify({ ch: t.ch })], { type: 'application/json' }), total: Math.max(1, Math.ceil(all / 250)), title: t.title || name, author: t.author || '', lang: isEn(t.ch[Math.floor(t.ch.length / 2)].p.map(p => p[1]).join(' ')) ? 'en' : 'ar' }; }
    a.lang ||= isEn(a.title) ? 'en' : 'ar'; show('file', a);
  } catch (x) { hide(); toast(x?.name === 'PasswordException' ? 'هذا الملف محمي بكلمة مرور، ولا يمكن فتحه هنا' : 'تعذّرت قراءة الملف. تأكد أنه PDF أو EPUB أو TXT سليم'); }
};

const SUB = {
  paper(v) { const id = uid(); save('books', id, { title: v.title.trim(), author: v.author.trim(), total: +v.total, page: v.status === 'done' ? +v.total : 0, status: v.status, kind: 'paper', at: Date.now(), up: Date.now() }); hide(); go('book', id); },
  async file(v) {
    const a = A, id = uid(); show('wait', 'يُحفظ الملف على هذا الجهاز.');
    if (!await keep(id, a.blob)) toast('تعذّر حفظ الملف على الجهاز، وسيبقى متاحاً حتى إغلاق التطبيق فقط'); let asset = null, err = '';
    if (assets) try { asset = (await assets.upload(a.blob, { type: a.blob.type })).id; } catch (e) { err = e?.code === 'too_large' ? 'الملف أكبر من 32 ميغابايت، فحُفظ على هذا الجهاز فقط' : e?.code === 'unsupported_type' ? e.message : 'تعذّر رفع الملف، فحُفظ على هذا الجهاز فقط'; }
    save('books', id, { title: v.title.trim(), author: v.author.trim(), total: a.total, page: v.status === 'done' ? a.total : 0, status: v.status, kind: a.kind, lang: a.lang, asset, at: Date.now(), up: Date.now() });
    hide(); go('book', id); if (err) toast(err);
  },
  edit(v) { const b = one('books', R.id), t = b.kind === 'paper' ? +v.total : b.total; save('books', b.id, { ...b, title: v.title.trim(), author: v.author.trim(), status: v.status, total: t, page: v.status === 'done' ? t : Math.min(b.page || 0, t) }); hide(); render(); },
  del() { const b = one('books', R.id); all('quotes').filter(q => q.book === b.id).forEach(q => save('quotes', q.id, null)); save('books', b.id, null); mem.delete(b.id); idbDo('readwrite', s => s.delete(b.id)); if (b.asset) assets?.delete(b.asset).catch(() => {}); hide(); go('lib'); },
  page(v) { const b = one('books', R.id), p = +v.p, d = p - (b.page || 0), end = p >= b.total; save('books', b.id, { ...b, page: p, up: Date.now(), status: end ? 'done' : 'read' }); if (d > 0) log('b', d); hide(); render(); toast(end ? 'أنهيت الكتاب' : d > 0 ? `أُضيف إلى يومك: ${d} صفحة` : 'حُدّثت الصفحة', 'تراجع', () => { save('books', b.id, b); if (d > 0) log('b', -d); render(); }); },
  quote(v) { save('quotes', uid(), { book: X?.id || R.id, text: v.text.trim(), page: num(v.page), at: Date.now() }); sel = ''; hide(); if (!X) render(); toast('حُفظ الاقتباس'); },
  jump(v) { X.p = +v.p; hide(); drawPdf(); soon(); },
  qpage(v) { hide(); if (X?.t === 'mus') { X.p = +v.p; drawMus(); } else openMus(+v.p); },
  settings(v) { save('state', 'settings', { gb: +v.gb, gq: +v.gq, ge: +v.ge }); hide(); render(); },
  word(v) { const a = A; save('words', a.id || uid(), { box: 0, due: dayKey(), at: Date.now(), ...a, m: v.m.trim() }); hide(); if (!X) render(); toast('حُفظت الكلمة'); },
  paste(v) { const id = uid(); save('texts', id, { title: v.title.trim(), body: v.body.split(/\n+/).map(s => s.trim()).filter(Boolean), at: Date.now() }); hide(); render(); openText(id); },
  async gen(v, f) {
    const b = f.querySelector('button'), m = f.querySelector('#aim'); b.disabled = true; m.textContent = 'يُكتب النص الآن، وقد يستغرق ذلك دقيقة أو أكثر.';
    try {
      const r = await sample.json(`Write an original English reading text for an Arabic-speaking adult learner at CEFR ${v.lv}. Topic: ${v.topic}. 4 paragraphs, 220 to 280 words in total, natural and factually careful, no dashes as punctuation. Reply with only one JSON object: {"title":"...","body":["paragraph",...],"g":[{"w":"word exactly as it appears in the text, lower case","ar":"Arabic meaning in this context"}, 10 items],${QF}}`, { cache: false });
      const body = Array.isArray(r?.body) ? r.body.map(String).filter(Boolean) : []; if (!body.length) throw {};
      const id = uid(); save('texts', id, { title: String(r.title || v.topic), level: v.lv, body, g: Object.fromEntries((Array.isArray(r.g) ? r.g : []).filter(x => x?.w).map(x => [String(x.w).toLowerCase(), String(x.ar || '')])), q: okQ(r.q), at: Date.now() });
      if (dl === 'newtext') { hide(); render(); openText(id); } else { toast('النص الجديد جاهز في قسم الإنجليزية'); if (!X) render(); }
    } catch (e) { if (m.isConnected) { m.textContent = aiErr(e); b.disabled = false; } }
  }
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f; if (f && ready) SUB[f](Object.fromEntries(new FormData(e.target)), e.target); });

$('#rest').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j?.app !== 'raff' || !j.data) throw 0;
    COLS.forEach(c => (Array.isArray(j.data[c]) ? j.data[c] : []).forEach(x => { if (Array.isArray(x) && typeof x[0] === 'string' && x[1] && typeof x[1] === 'object') D[c].set(x[0], x[1]); }));
    save('state', 'settings', set()); hide(); render(); toast('استُعيدت بياناتك');
  } catch { toast('هذا الملف ليس نسخة احتياطية صالحة'); }
};

/* ---------- actions ---------- */
const ACT = {
  restore: () => $('#rest').click(),
  backup() { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'raff', at: new Date().toISOString(), data: dump() })], { type: 'application/json' })); l.download = `raff-${dayKey()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 10000); },
  go: d => go(d.v, d.id), x: hide, dlg: d => show(d.v), add: () => show('add'), settings: () => show('settings'), pick: () => $('#file').click(),
  filt: d => { F.st = d.v; F.q = ''; render(); }, qtab: d => { F.tab = d.v; render(); }, open: d => openBook(d.id), close: closeRd,
  wird: () => openMus(Math.min(604, qst().done + 1)), mus: d => openMus(+d.p), turn: d => turn(+d.v), text: d => openText(d.id),
  fs: d => { ui.fs = clamp(+(ui.fs + d.v * .1).toFixed(1), .7, 1.8); skin(); }, zoom: d => { if (X.doc) { X.z = clamp(X.z + d.v * .25, 1, 3); drawPdf(); } },
  night: () => { ui.night = !(ui.night ?? themeDark()); skin(); },
  chap: d => { keepPos(); X.c += +d.v; drawText(0); soon(); }, toc: d => { X.c = +d.i; hide(); drawText(0); soon(); },
  qdone() {
    const q = qst(), old = D.state.get('quran') || null, n = X.p; const fin = n === 604;
    save('state', 'quran', fin ? { done: 0, k: q.k + 1 } : { ...q, done: n }); log('q', 1); if (!fin) X.p++; drawMus();
    toast(fin ? 'اكتملت الختمة، تقبّل الله منك' : `سُجّلت الصفحة ${n}`, 'تراجع', () => { save('state', 'quran', old); log('q', -1); if (X?.t === 'mus') { X.p = n; drawMus(); } else render(); });
  },
  qhere() { const old = D.state.get('quran') || null; save('state', 'quran', { ...qst(), done: X.p - 1 }); drawMus(); toast(`يبدأ وردك الآن من الصفحة ${X.p}`, 'تراجع', () => { save('state', 'quran', old); X?.t === 'mus' ? drawMus() : render(); }); },
  show: () => { R.show = 1; render(); },
  rate(d) { const w = one('words', d.id), b = +d.v ? Math.min(6, (w.box || 0) + 1) : 0; save('words', w.id, { ...w, box: b, due: dayKey(plus([1, 1, 3, 7, 14, 30, 60][b])) }); log('w', 1); R.show = 0; render(); },
  word: d => show('word', one('words', d.id)), delw() { const w = one('words', A.id); save('words', w.id, null); hide(); if (!X) render(); toast('حُذفت الكلمة', 'تراجع', () => { save('words', w.id, w); if (!X) render(); }); },
  delq(d) { const q = one('quotes', d.id); save('quotes', q.id, null); render(); toast('حُذف الاقتباس', 'تراجع', () => { save('quotes', q.id, q); render(); }); },
  copy: d => navigator.clipboard.writeText(one('quotes', d.id).text).then(() => toast('نُسخ الاقتباس'), () => toast('تعذّر النسخ من هذا العرض')),
  ans(d) { X.ans[d.i] = +d.j; const t = textOf(X.id); if (Object.keys(X.ans).length === t.q.length) save('prog', X.id, { score: t.q.filter((q, i) => X.ans[i] === q.a).length, of: t.q.length, at: Date.now() }); drawT(); },
  readdone() { save('prog', X.id, { at: Date.now() }); closeRd(); toast('سُجّل النص مقروءاً'); },
  deltext() { const t = one('texts', X.id); save('texts', t.id, null); closeRd(); toast('حُذف النص', 'تراجع', () => { save('texts', t.id, t); render(); }); },
  async mkq(d, el) { const t = one('texts', X.id); el.disabled = true; el.textContent = 'تُكتب الأسئلة…'; try { const r = await sample.json(`Write comprehension questions for an Arabic-speaking learner about this English text. Reply with only one JSON object {${QF}}.\n\nText:\n${t.body.join('\n').slice(0, 12000)}`, { cache: false }), q = okQ(r?.q); if (!q.length) throw {}; save('texts', t.id, { ...t, q }); if (X?.id === t.id) drawT(); } catch (e) { toast(aiErr(e)); if (el.isConnected) { el.disabled = false; el.textContent = 'أنشئ أسئلة فهم'; } } },
  async explain(d, el) {
    const a = A, m = $('#aim'); el.disabled = true; m.textContent = 'جارٍ الشرح…';
    try {
      const r = await sample.json(`Explain the English word "${a.w}" as used in this sentence for an Arabic-speaking B2 learner aiming for C1: "${a.c || a.w}". Reply with only JSON: {"ar":"concise Arabic meaning in this context","en":"short English definition, then one new example sentence"}`);
      a.en = String(r?.en || ''); if (A === a && dl === 'word') { $('#f-m').value = String(r?.ar || ''); $('#wen').textContent = a.en; m.textContent = ''; }
    } catch (e) { m.textContent = aiErr(e); }
    el.disabled = false;
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) { if (ready && !b.disabled) ACT[b.dataset.a](b.dataset, b); return; }
  if (e.target.closest('.txt') && X && getSelection().isCollapsed) {
    const w = wordAt(e.clientX, e.clientY); if (!w) return;
    const k = w.w.toLowerCase(), old = words().find(x => x.w.toLowerCase() === k);
    show('word', old || { ...w, w: /^[A-Z]{2,}$/.test(w.w) ? w.w : k, m: (X.t === 'text' && textOf(X.id).g?.[k]) || '', en: '' });
  }
});
document.addEventListener('input', e => {
  const i = e.target.id, v = e.target.value;
  if (i === 'sq') { F.sq = v; $('#sl').innerHTML = surahs(); }
  if (i === 'wq') { F.w = v; $('#wl').innerHTML = wordRows(words().sort((a, b) => b.at - a.at), v.trim().toLowerCase()); }
  if (i === 'libq') { F.q = v; const n = e.target.selectionStart; render(); const x = $('#libq'); x.focus(); x.setSelectionRange(n, n); }
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => X?.doc && drawPdf(), 250); });

/* ---------- survive a page update ---------- */
let back = null;
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ R, F, x: X && { t: X.t, id: X.id, p: X.p, ans: X.ans }, dl: ['file', 'wait'].includes(dl) ? null : dl, A, f: [...dlg.querySelectorAll('input,textarea,select')].map(e => [e.id, e.value]) }));
function start() {
  if (back?.R) { R = back.R; Object.assign(F, back.F); }
  render();
  const x = back?.x;
  if (x) { if (x.t === 'mus') openMus(x.p); else if (x.t === 'text') { openText(x.id); if (X) { X.ans = x.ans || {}; drawT(); } } else openBook(x.id); }
  if (back?.dl && !['jump', 'toc'].includes(back.dl)) try { show(back.dl, back.A); back.f?.forEach(([i, v]) => { const e = document.getElementById(i); if (e) e.value = v; }); } catch { dl = null; }
  back = null;
}
if (hot?.ready) hot.ready(d => { back = d; boot(); }); else { back = hot?.data; boot(); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
