import { au } from '../base/dom.js';
import { S, save2 } from '../base/store.js';
import { again } from '../couplets/suggest.js';
import { cue } from '../lyrics/screen.js';
import { tick } from './bar.js';
import { load, start } from './engine.js';
import { P } from './state.js';

export const real = () => P.off + au.currentTime;

export const astray = () => P.want === null && au.readyState > 0 && !!S.cur && P.slips < 6 && real() < S.pos - 4;

export const at = () => P.want ?? (au.readyState && !astray() ? real() : S.pos);

export const regain = () => {
  if (!astray()) return;
  P.slips++;
  P.want = S.pos;
  P.tries = 0;
  settle();
};

export const jump = (x) => {
  P.want = Math.max(0, x);
  P.tries = 0;
  P.slips = 0;
  settle();
  S.pos = at();
  save2();
  tick();
  cue();
};

export const cpc = () => P.run && P.run.q[P.run.i].c;

export const go2 = (x, go) => {
  const c = cpc(),
    from = at();
  if (c && (x < c.a - 1.5 || x > c.b)) return load(S.cur, go || !au.paused, Math.max(0, x));
  if (!P.run) again(from, x);
  jump(x);
  if (go && au.paused) start();
};

export const settle = () => {
  if (P.want === null || !au.readyState) return;
  if (isFinite(au.duration) && P.want > P.off + au.duration)
    P.want = Math.max(P.off, P.off + au.duration - (P.cut ? 0.1 : 1));
  if ((Math.abs(real() - P.want) < (P.cut ? 0.4 : 1.5) && P.tries) || P.tries > 5) {
    P.want = null;
    return;
  }
  P.tries++;
  au.currentTime = Math.max(0, P.want - P.off);
};

export function init() {
  for (const e of ['loadedmetadata', 'canplay', 'playing', 'seeked']) au.addEventListener(e, settle);
}
