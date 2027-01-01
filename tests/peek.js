/* The insides that the tests read. Not part of the shipped app. */
import { done, prog } from '../src/js/base/ui.js';
import { LIB, S, byId, get, put } from '../src/js/base/store.js';
import { cutOf, linesIn, nameParts, partsOf } from '../src/js/couplets/parts.js';
import { allClips } from '../src/js/couplets/screen.js';
import { clips, render } from '../src/js/library/view.js';
import { parse } from '../src/js/lyrics/words.js';
import { prune } from '../src/js/player/clips.js';
import { CUTS, cutSound } from '../src/js/player/cuts.js';
import { load, snooze } from '../src/js/player/engine.js';
import { at } from '../src/js/player/place.js';
import { P } from '../src/js/player/state.js';

window.X = {
  ...{ S, P, CUTS, LIB, byId, get, put, partsOf, linesIn, cutOf, nameParts, clips, render, cutSound, snooze },
  ...{ done, prog, allClips, load, prune, parse, at },
  get T() {
    return LIB.songs;
  },
};
