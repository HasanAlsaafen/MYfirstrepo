// Reading reminders. A subscription holds only: push endpoint, hours, time zone,
// the last day the goals were met, the streak length, what each hour is for (`k`)
// and which of those purposes are done on day `dkd` (`dk`). The wording is written on the phone.
const http = require('http'), crypto = require('crypto'), webpush = require('web-push');
const { createClient } = require('redis');
const { VAPID_PUBLIC, VAPID_PRIVATE, REDIS_URL, SITE = 'https://raff-reader.onrender.com', PORT = 10000 } = process.env;
webpush.setVapidDetails(SITE, VAPID_PUBLIC, VAPID_PRIVATE);
const db = createClient({ url: REDIS_URL }); db.on('error', e => console.error('redis', e.message));
// Second app on this server. Its subscriptions carry app: 'durba'; those without `app` are the reading app.
const { DURBA_SITE = 'https://durba-ad3v.onrender.com' } = process.env, ORIGINS = [SITE, DURBA_SITE];
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX = 200, tested = new Map();
const KIND = { plan: ['خطة اليوم', 'افتح التطبيق لترى ما بقي منها.', 'today'], hz: ['وقت التسميع', 'سمّع ما حان موعده من حفظك.', 'hz'], read: ['وقت القراءة', 'أكمل كتابك من حيث توقفت.', 'book'], lang: ['وقت اللغات', 'بضع دقائق من المراجعة تكفي.', 'lang'], night: ['قبل النوم', 'إن حفظت درساً اليوم فسمّعه مرة قبل أن تنام.', 'hz'] };
const id = e => crypto.createHash('sha256').update(e).digest('hex').slice(0, 32);

function clean(b) {
  const s = b?.sub, u = new URL(s?.endpoint);
  if (u.protocol !== 'https:' || !HOSTS.test(u.hostname) || s.endpoint.length > 1000) throw 0;
  if (typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string' || s.keys.p256dh.length > 200 || s.keys.auth.length > 100) throw 0;
  const tz = String(b.tz || 'Asia/Hebron'); new Intl.DateTimeFormat('en', { timeZone: tz });
  const h = [...new Set((Array.isArray(b.h) ? b.h : []).map(Number))].filter(x => Number.isInteger(x) && x >= 5 && x <= 23).slice(0, 4);
  // Purposes belong to the reading app only.
  const K = b.app === 'durba' ? {} : { k: Object.fromEntries(h.filter(x => Object.hasOwn(KIND, b.k?.[x])).map(x => [x, b.k[x]])), dk: (Array.isArray(b.dk) ? b.dk : []).filter(x => Object.hasOwn(KIND, x)).slice(0, 5), dkd: /^\d{4}-\d\d-\d\d$/.test(b.dkd) ? b.dkd : '' };
  return { ...(b.app === 'durba' ? { app: 'durba', lang: b.lang === 'en' ? 'en' : 'ar' } : {}), sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, tz, h, done: /^\d{4}-\d\d-\d\d$/.test(b.done) ? b.done : '', skip: b.skip === true, ...K, n: Math.min(9999, Math.max(0, Math.floor(Number(b.n) || 0))) };
}
function local(tz, t = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const LINES = ['صفحة واحدة تكفي لتبدأ. افتح كتابك من حيث توقفت.', 'كتابك ينتظرك على الرف، وعشر دقائق تصنع فرقاً.', 'خذ استراحة قصيرة مع القراءة، ثم أكمل يومك.', 'القليل الدائم خير من الكثير المنقطع. اقرأ شيئاً اليوم.'];
const DURBA = ['مسألة واحدة أو خمسة أسئلة تكفي ليُحسب يومك.', 'ابدأ بسؤال واحد، والباقي أسهل مما تتوقع.', 'عشر دقائق من التدريب اليوم خير من ساعات مؤجلة.', 'عقدة اليوم في شجرتك ما زالت تنتظر.'];
// The streak allows one rest day, so an older `done` means it is over.
const durba = ({ n, ...s }, day) => (s.n = (Date.parse(day) - Date.parse(s.done)) / 864e5 <= 2 ? n : 0, s.done === day) ? { title: 'اكتمل يومك في دُربة', body: s.n > 1 ? `أحسنت. الأيام المتتالية: ${s.n}. موعدنا غدًا.` : 'أحسنت، بداية موفقة. موعدنا غدًا.' } : { title: s.n > 1 ? `سلسلتك: ${s.n}. حافظ عليها` : 'حان وقت التدريب', body: DURBA[new Date().getUTCDate() % DURBA.length] };
const DURBA_EN = ['One problem or five questions is enough for today to count.', 'Start with one question. The rest is easier than you expect.', 'Ten minutes of practice today beats hours put off.', 'Today’s node on your tree is still waiting.'];
const durbaEn = ({ n, ...s }, day) => (s.n = (Date.parse(day) - Date.parse(s.done)) / 864e5 <= 2 ? n : 0, s.done === day) ? { title: 'Your day in Durba is complete', body: s.n > 1 ? `Well done. Days in a row: ${s.n}. See you tomorrow.` : 'Well done, a good start. See you tomorrow.' } : { title: s.n > 1 ? `Your streak: ${s.n}. Keep it going` : 'Time to practice', body: DURBA_EN[new Date().getUTCDate() % DURBA_EN.length] };
const text = (s, day) => s.app === 'durba' ? s.lang === 'en' ? { ...durbaEn(s, day), lang: 'en' } : durba(s, day) : s.done === day ? { title: 'أتممت أهداف اليوم', body: s.n > 1 ? `أحسنت. أيام القراءة المتتالية: ${s.n}.` : 'أحسنت، بداية موفقة. موعدنا غداً.' } : s.n > 1 ? { title: 'حافظ على سلسلتك', body: `أيام القراءة المتتالية: ${s.n}. اقرأ اليوم حتى لا تنقطع.` } : { title: 'حان وقت القراءة', body: LINES[new Date().getUTCDate() % LINES.length] };
async function push(k, s, msg) {
  try { await webpush.sendNotification(s.sub, JSON.stringify(msg), { TTL: 7200, urgency: 'high', timeout: 15000 }); return true; }
  catch (e) { console.error('push', e.statusCode || e.message); if (e.statusCode === 404 || e.statusCode === 410) await db.hDel('subs', k); return false; }
}
// The video downloader (awake 7:00 to midnight) calls /tick a few minutes before a reminder,
// guided by `next`; a GitHub workflow is the fallback. Whatever falls due in the next 14 minutes
// waits here (the instance stays awake 15); anything up to 3 hours late goes out now.
async function due(k, day, hour) {
  const raw = await db.hGet('subs', k); if (!raw) return;
  const s = JSON.parse(raw); if (!s.h.includes(hour)) return;
  // `night` is listed as done when there was no lesson to repeat; a finished plan does not cancel it.
  const kd = s.k?.[hour], own = kd && s.dkd === day && s.dk?.includes(kd);
  if (kd === 'night' ? own : s.skip && (own || s.done === day)) return console.log('skip, done', k.slice(0, 6), hour);
  const key = `sent:${k}:${day}:${hour}`;
  if (await db.set(key, '1', { NX: true, EX: 90000 })) { if (await push(k, s, kd ? { k: kd, title: KIND[kd][0], body: KIND[kd][1], go: KIND[kd][2] } : text(s, day))) console.log('sent', k.slice(0, 6), hour); else await db.del(key); }
}
function arm(k, s, t = local(s.tz)) {
  let n = 0;
  for (const h of s.h) { const w = h * 60 - t.min; if (w > 0 && w <= 14) { n++; setTimeout(() => due(k, t.day, h).catch(e => console.error(e.message)), w * 60000); } }
  return n;
}
async function tick() {
  let now = 0, soon = 0, next = null;
  for (const [k, raw] of Object.entries(await db.hGetAll('subs'))) {
    const s = JSON.parse(raw), t = local(s.tz);
    // Only the latest missed reminder is sent, so a delayed tick never sends two at once.
    const late = s.h.filter(h => t.min - h * 60 >= 0 && t.min - h * 60 <= 180).sort((a, b) => b - a)[0];
    if (late !== undefined && s.since !== undefined && s.since <= Date.now() - (t.min - late * 60) * 60000) { await due(k, t.day, late); now++; }
    for (const h of s.h) { const w = h * 60 - t.min, m = w > 0 ? w : w + 1440; next = next === null ? m : Math.min(next, m); }
    soon += arm(k, s, t);
  }
  console.log('tick', { now, soon, next }); return { ok: true, next };
}
const body = q => new Promise((ok, no) => { let s = ''; q.on('data', c => { s += c; if (s.length > 5000) { no(0); q.destroy(); } }); q.on('end', () => { try { ok(JSON.parse(s)); } catch { no(0); } }); q.on('error', no); });
const server = http.createServer(async (q, r) => {
  const out = (c, o) => { r.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': ORIGINS.includes(q.headers.origin) ? q.headers.origin : SITE, vary: 'origin', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
  const p = q.url.split('?')[0];
  try {
    if (q.method === 'OPTIONS') return out(200, {});
    if (p === '/healthz') return out(200, { ok: true });
    if (p === '/tick') return out(200, await tick());
    if (q.method !== 'POST') return out(404, {});
    let b, s; try { b = await body(q); s = clean(b); } catch { return out(400, { error: 'invalid' }); }
    const k = id(s.sub.endpoint);
    if (p === '/subscribe') {
      const old = await db.hGet('subs', k);
      if (!old && await db.hLen('subs') >= MAX) return out(429, { error: 'full' });
      const o = old && JSON.parse(old); s.since = o && String(o.h) === String(s.h) ? o.since : Date.now();
      await db.hSet('subs', k, JSON.stringify(s)); arm(k, s); return out(200, { ok: true });
    }
    if (p === '/unsubscribe') { await db.hDel('subs', k); return out(200, { ok: true }); }
    if (p === '/test') {
      if (Date.now() - (tested.get(k) || 0) < 10000) return out(429, { error: 'wait' });
      if (tested.size > 1000) tested.clear(); tested.set(k, Date.now());
      return (await push(k, s, s.lang === 'en' ? { title: 'Notifications work', body: 'Your practice reminder will arrive at the times you chose.', lang: 'en' } : { title: 'الإشعارات تعمل', body: s.app === 'durba' ? 'سيصلك تذكير التدريب في المواعيد التي اخترتها.' : 'سيصلك التذكير في المواعيد التي اخترتها.', ...(s.k && Object.keys(s.k).length ? { k: 'plan' } : {}) })) ? out(200, { ok: true }) : out(502, { error: 'push' });
    }
    out(404, {});
  } catch (e) { console.error(e); if (!r.headersSent) out(500, { error: 'server' }); }
});
// Boot summary, without endpoints or keys.
async function report() {
  for (const [k, raw] of Object.entries(await db.hGetAll('subs'))) {
    const s = JSON.parse(raw), t = local(s.tz), sent = [];
    for (const h of s.h) if (await db.exists(`sent:${k}:${t.day}:${h}`)) sent.push(h);
    console.log('sub', k.slice(0, 6), new URL(s.sub.endpoint).hostname, JSON.stringify({ h: s.h, k: s.k, tz: s.tz, done: s.done, skip: s.skip, since: new Date(s.since || 0).toISOString(), sentToday: sent }));
  }
}
if (require.main === module) db.connect().then(() => server.listen(PORT, () => { console.log('ready'); report().catch(e => console.error(e.message)); }));
module.exports = { server, db, tick, local, webpush };
