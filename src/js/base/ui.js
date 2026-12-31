import { $, esc, fmt } from './dom.js';
import { awake, cue } from '../lyrics/screen.js';
import { leaveSheet } from '../player/clips.js';

export const UI = { acts: {}, lyrics: null, trimmer: null };

export let tk;

export let undo = null;

export function say(s, u, stay, name = 'تراجع') {
  dlg.open ? dlg.append($('toast')) : $('dock').prepend($('toast'));
  $('toast').lastChild.textContent = name;
  clearTimeout(tk);
  undo = u || null;
  $('toast').hidden = false;
  $('toast').firstElementChild.textContent = s;
  $('toast').lastChild.hidden = !u;
  if (!stay)
    tk = setTimeout(
      () => {
        $('toast').hidden = true;
      },
      u ? 7000 : 3500,
    );
}

export const JOBS = new Map();

export let lock = null;

export function prog(id, name, f = null, stop, note = '') {
  const o = JOBS.get(id) || { t: Date.now() };
  Object.assign(o, { name, f, stop, note });
  JOBS.set(id, o);
  drawJob();
  if (!lock && navigator.wakeLock) {
    lock = 1;
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        lock = l;
        if (!JOBS.size) freeLock();
      })
      .catch(() => {
        lock = null;
      });
  }
}

export const freeLock = () => {
  if (lock && lock.release) {
    lock.release().catch(() => {});
    lock = null;
  }
};

export const done = (id) => {
  JOBS.delete(id);
  drawJob();
  if (!JOBS.size) freeLock();
};

export function drawJob() {
  const o = [...JOBS.values()].at(-1),
    b = $('job');
  b.hidden = !o;
  if (!o) return;
  const s = (Date.now() - o.t) / 1000,
    p = o.f === null ? null : Math.round(o.f * 100),
    left = !/انتظار|تجهيز/.test(o.note) && o.f > 0.08 && o.f < 1 && s > 4 ? (s * (1 - o.f)) / o.f : 0;
  b.classList.toggle('un', p === null);
  b.querySelector('strong').textContent = o.name;
  b.querySelector('b').textContent = p === null ? '' : p + '%';
  b.querySelector('.pb i').style.width = (p || 0) + '%';
  b.querySelector('small').textContent = [
    o.note,
    left
      ? 'بقي نحو ' + (left < 55 ? Math.max(5, Math.ceil(left / 5) * 5) + ' ثانية' : Math.ceil(left / 60) + ' د')
      : 'مضى ' + fmt(s),
  ]
    .filter(Boolean)
    .join('، ');
  const e = b.querySelector('.pb');
  p === null ? e.removeAttribute('aria-valuenow') : e.setAttribute('aria-valuenow', p);
  e.setAttribute('aria-label', o.name);
  b.querySelector('button').hidden = !o.stop;
}

export const dlg = $('dlg');

export const sheet = (html, a, full) => {
  UI.lyrics = null;
  UI.trimmer = null;
  UI.acts = a;
  dlg.className = full ? 'full' : '';
  dlg.scrollTop = 0;
  $('sheet').innerHTML =
    '<button class="xx" data-a="x" aria-label="إغلاق"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    html;
  if (!dlg.open) dlg.showModal();
};

export const act = (a, n, v = '') => `<button class="act" data-a="${a}" data-v="${esc(v)}">${esc(n)}</button>`;

export function init() {
  $('toast').lastChild.onclick = () => {
    $('toast').hidden = true;
    undo?.();
  };
  setInterval(() => {
    if (JOBS.size) drawJob();
  }, 1000);
  $('job').querySelector('button').onclick = () => [...JOBS.values()].at(-1)?.stop?.();
  dlg.addEventListener('close', () => {
    UI.trimmer = null;
    leaveSheet();
    UI.lyrics = null;
    dlg.className = '';
    awake();
    cue();
    $('dock').prepend($('toast'));
  });
  $('sheet').onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'x') return UI.acts.x ? UI.acts.x() : dlg.close();
    UI.acts[b.dataset.a]?.(b.dataset.v);
  };
  $('sheet').onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') $('sheet').querySelector('.go')?.click();
  };
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close();
  };
}
