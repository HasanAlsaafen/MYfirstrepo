export const $ = (i) => document.getElementById(i);

export const au = $('au');

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

export const fmt = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60,
    x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};

export const PLAY = '<svg class="i f" viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>';

export const PAUSE = '<svg class="i f" viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>';

export const DOTS =
  '<svg class="i f" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>';

export const NOTE =
  '<svg class="i" viewBox="0 0 24 24"><circle cx="7" cy="18" r="3"/><path d="M10 18V5l9-2v13"/><circle cx="16" cy="16" r="3"/></svg>';

export const COL = ['#ff5a3c', '#f2b134', '#59b8a6', '#e87aa0', '#8fb8de'];

export const color = (t) => COL[[...(t.artist || t.title)].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];

export const mix = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

export const num = (n) =>
  n === 0 ? 'لا أغاني' : n === 1 ? 'أغنية واحدة' : n === 2 ? 'أغنيتان' : n < 11 ? n + ' أغانٍ' : n + ' أغنية';

export const TICK = '<span class="ck"><svg class="i" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>';

export const b64 = (b) =>
  new Promise((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(f.result.split(',')[1]);
    f.onerror = no;
    f.readAsDataURL(b);
  });

/* Gemini hears speech at 16 kHz mono anyway, so that is all that is sent: several times less to upload */
export const rest = () => new Promise((r) => setTimeout(r));

export const secs = (c) => {
  const n = Math.round(c.b - c.a);
  return n === 1 ? 'ثانية' : n === 2 ? 'ثانيتان' : n < 11 ? n + ' ثوانٍ' : n + ' ثانية';
};

export const span = (s) =>
  s < 60
    ? 'أقل من دقيقة'
    : s < 3600
      ? Math.round(s / 60) + ' د'
      : `${Math.floor(s / 3600)} س${Math.round((s % 3600) / 60) ? ' ' + Math.round((s % 3600) / 60) + ' د' : ''}`;

export function init() {
  $('hubs').innerHTML = [136, 264]
    .map(
      (x) =>
        `<g><circle cx="${x}" cy="150" r="20" fill="#fff3ee"/><g class="spin"><circle cx="${x}" cy="150" r="13" fill="#12262a"/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="${x - 2}" y="137" width="4" height="7" fill="#fff3ee" transform="rotate(${a} ${x} 150)"/>`).join('')}</g></g>`,
    )
    .join('');
}
