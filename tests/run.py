"""python3 tests/run.py [name ...]   all tests, or only those whose name contains a word.
Needs ffmpeg, and playwright with chromium. The tests are shared between two processes, which takes about three minutes."""
import subprocess, sys, tempfile
import lib, test_assistant, test_couplets, test_layout, test_library, test_player, test_screens

ALL = [test_couplets.running, test_couplets.cards, test_player.controls, test_couplets.changes, test_player.place, test_assistant.lyrics, test_library.library, test_assistant.assistant,
       test_couplets.suggestions, test_couplets.division, test_layout.layout, test_library.backup, test_couplets.accuracy, test_layout.opening, test_layout.iphone, test_screens.screens, test_screens.network, test_screens.pull]
want = sys.argv[1:]
if 'half' not in want: lib.build()
want = [w for w in want if w != 'half']
if want: lib.run(*[t for t in ALL if any(w in t.__name__ for w in want)])
[lib.sound(n) for n in lib.SOUNDS]; lib.video()
jobs = []
for half in (ALL[::2], ALL[1::2]):
    out = tempfile.TemporaryFile('w+'); jobs.append((out, subprocess.Popen([sys.executable, __file__, 'half', *[t.__name__ for t in half]], stdout=out, stderr=subprocess.DEVNULL)))
bad = 0
for out, p in jobs: p.wait(); bad |= p.returncode; out.seek(0); print(out.read())
sys.exit(bad)
