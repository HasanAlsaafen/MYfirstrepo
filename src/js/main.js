/* The start: every part sets up its buttons and events, in this order; the last one opens the library. */
import { init as dom } from './base/dom.js';
import { init as store } from './base/store.js';
import { init as key } from './ai/gemini.js';
import { init as place } from './player/place.js';
import { init as engine } from './player/engine.js';
import { init as clips } from './player/clips.js';
import { init as bar } from './player/bar.js';
import { init as ui } from './base/ui.js';
import { init as adding } from './library/adding.js';
import { init as view } from './library/view.js';
import { init as backup } from './library/backup.js';
import { init as keyMenu } from './ai/key.js';
import { init as tagging } from './ai/tagging.js';
import { init as assistant } from './ai/assistant.js';
import { init as listening } from './lyrics/listening.js';
import { init as lyrics } from './lyrics/screen.js';
import { init as couplets } from './couplets/screen.js';
import { init as suggest } from './couplets/suggest.js';
import { init as pages } from './base/pages.js';
import { init as app } from './app.js';

for (const init of [dom, store, key, place, engine, clips, bar, ui, adding, view, backup, keyMenu, tagging, assistant])
  init();
for (const init of [listening, lyrics, couplets, suggest, pages, app]) init();
