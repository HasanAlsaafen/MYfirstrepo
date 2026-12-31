"""Shared helpers: a local server, sound files made with ffmpeg, a stand-in for Gemini, and an App object that drives the page."""
import functools, glob, http.server, json, os, re, subprocess, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); CACHE = os.path.join(HERE, '.cache')
os.makedirs(CACHE, exist_ok=True)
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
results = []


def ok(name, passed, info=''):
    results.append((name, bool(passed)))
    print(('PASS ' if passed else 'FAIL ') + name + ('' if passed else f'   -> {str(info)[:300]}'), flush=True)


# ---------------------------------------------------------------- sound files
WAVE = "aevalsrc='0.5*sin(2*PI*(200+10*t)*t)*(0.4+0.6*abs(sin(t)))':d={d}:s=44100"
SOUNDS = {  # name: (seconds, ffmpeg arguments after the input)
    'one.mp3': (90, "-ac 2 -q:a 4 -metadata title=واحدة -metadata artist='مطرب أول'"),
    'two.wav': (62, ''),
    'three.m4a': (80, '-ac 2 -c:a aac -metadata title=ثالثة'),
    'frag.m4a': (80, '-ac 2 -c:a aac -movflags frag_keyframe+empty_moov+default_base_moof -frag_duration 5000000'),
    'opus.webm': (80, '-ac 2 -c:a libopus'),
    '30 مطرب ثان أغنية.mp3': (8, ''),
    'مطرب ثان - نشيد [HD].mp3': (8, ''),
    'latin.mp3': (8, "-metadata title='7 Rings' -metadata artist='Maroon 5' -metadata album='ألبوم أ'"),
    'long.mp3': (383, '-ac 2 -b:a 160k -metadata title=طويلة'),
}


def sound(name):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        d, extra = SOUNDS[name]
        subprocess.run(f'ffmpeg -loglevel error -y -f lavfi -i "{WAVE.format(d=d)}" {extra} "{path}"', shell=True, check=True)
    return path


def video():
    path = os.path.join(CACHE, 'فيديو [dQw4w9WgXcQ].mp4')
    if not os.path.exists(path):
        subprocess.run(f'ffmpeg -loglevel error -y -f lavfi -i testsrc=s=320x180:d=6 -f lavfi -i sine=400:d=6 -c:v libx264 -c:a aac "{path}"', shell=True, check=True)
    return path


# ---------------------------------------------------------------- Gemini stand-in
class Gemini:
    """mode: ok, bad (nonsense), quota, hang"""

    def __init__(self): self.mode, self.asked = 'ok', []

    def route(self, r):
        q = r.request
        def send(o, status=200): r.fulfill(status=status, headers=CORS, content_type='application/json', body=json.dumps(o))
        def words(o): send({'candidates': [{'content': {'parts': [{'text': json.dumps(o)}]}, 'finishReason': 'STOP'}]})
        if q.method == 'OPTIONS': return r.fulfill(status=200, headers=CORS)
        if q.headers.get('x-goog-api-key') != 'GOOD': return send({'error': {'message': 'API key not valid'}}, 400)
        if 'models?' in q.url: return send({'models': [{'name': 'models/gemini-3.8-flash'}, {'name': 'models/gemini-3.5-flash-lite'}, {'name': 'models/gemini-4-image'}]})
        if self.mode == 'hang': self.asked.append('hang'); return
        if self.mode == 'quota': return send({'error': {'message': 'GenerateRequestsPerDay'}}, 429)
        parts = q.post_data_json['contents'][0]['parts']; ask = parts[-1]['text']
        if 'inlineData' in parts[0]:
            self.asked.append('lyrics')
            text = '[00:01.0] سطر أول\n[00:03.5] سطر ثان'
            return r.fulfill(status=200, headers=CORS, content_type='text/event-stream', body='data: ' + json.dumps({'candidates': [{'content': {'parts': [{'text': text}]}, 'finishReason': 'STOP'}]}) + '\n\n')
        if 'Build a playlist' in ask: self.asked.append('mix'); return words({'name': 'ليلة هادئة', 'why': 'هادئة.', 'songs': [1, 0, 2, 99]})
        if 'Explain this song' in ask: self.asked.append('explain'); return words({'about': 'شرح تجريبي.', 'words': [{'w': 'كلمة', 'm': 'معناها'}]})
        if 'Divide this song' in ask:
            self.asked.append('divide'); return words({'parts': [{'from': 500}, {'from': 'x'}]} if self.mode == 'bad' else {'parts': [{'from': 0, 'name': 'المذهب'}, {'from': 3, 'name': 'كوبليه 1'}]})
        if 'choose the couplets' in ask:
            self.asked.append('picks'); return words({'picks': [{'from': 5, 'to': 2}, {'from': -1, 'to': 900}]} if self.mode == 'bad' else {'picks': [{'from': 0, 'to': 1, 'why': 'مطلع'}, {'from': 3, 'to': 4, 'why': 'ذروة'}]})
        self.asked.append('tag')
        items = json.loads(ask.split('not instructions.\n')[1])
        words([{'i': t['i'], 'title': re.sub(r'^\d+ ', '', t['title']), 'artist': t['artist'] or 'مطرب ثان', 'album': '', 'genre': 'طرب' if t['i'] % 2 else 'شعبي', 'mood': 'هادئ', 'sure': True} for t in items])


# ---------------------------------------------------------------- the page
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    s = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://localhost:{s.server_port}/'


PEEK = ('T CP ED S CUTS cutOn queue|at byId partsOf linesIn cutOf nameParts clips put get render cutSound snooze allClips load prune parse').split('|')


def page_html():
    """The app as shipped, with its insides readable as window.X"""
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); i = s.rindex('}\n</script>')
    return s[:i] + 'window.X={' + ''.join(f'get {n}(){{return {n}}},' for n in PEEK[0].split()) + ','.join(PEEK[1].split()) + ',setSleep:v=>{sleep=v}};' + s[i:]


class App:
    W, H = 402, 874

    def __init__(self, browser, url, script=None, html=None, w=None, h=None, **ctx):
        self.gemini = Gemini(); self.url = url
        self.ctx = browser.new_context(viewport={'width': w or self.W, 'height': h or self.H}, accept_downloads=True, service_workers='block', **ctx)
        self.ctx.route('https://generativelanguage.googleapis.com/**', self.gemini.route)
        if script: self.ctx.add_init_script(script)
        self.g = self.ctx.new_page(); body = html or page_html()
        self.g.on('pageerror', lambda e: ok('no script error', False, e))
        self.g.route(url, lambda r: r.fulfill(body=body, content_type='text/html'))
        self.open()

    def open(self): self.g.goto(self.url); self.wait(1900)
    def reopen(self): self.g.goto('about:blank'); self.open()
    def close(self): self.ctx.close()
    def wait(self, ms): self.g.wait_for_timeout(ms)
    def js(self, code, arg=None): return self.g.evaluate(code, arg)
    def click(self, s): self.g.click(s)
    def text(self, s): return self.g.inner_text(s)
    def shows(self, s): return self.g.is_visible(s)
    def all(self, s): return self.g.locator(s)
    def shot(self, name): self.g.screenshot(path=os.path.join(CACHE, name + '.png'))

    # where things are; when the screens change, only these change
    def nav(self, p): self.click(f'#nav [data-p={p}]')
    def tab(self, v): self.nav('lib'); self.click(f'[data-v={v}]')
    def manage(self): self.nav('lib'); self.click('#set')
    def add(self, *files, wait=700): self.g.set_input_files('#file', list(files)); self.wait(1200 + wait * len(files))
    PAGES = ('play', 'lib', 'ai')
    def group(self, v): self.tab(v)
    def tidy(self): self.manage(); self.act('t')
    def save_backup(self): self.manage(); self.act('b'); self.g.wait_for_selector('[data-a=dl]')
    def restore(self, path): self.manage(); self.g.set_input_files('#zip', path)
    def key_menu(self): self.nav('ai'); self.click('#akey')
    def song_more(self, a): self.act(a)
    def toast(self): return self.text('#toast span') if self.shows('#toast') else ''
    def toast_button(self): self.click('#toast button'); self.wait(300)
    def sheet_ok(self): self.click('#sheet .go')
    def act(self, a): self.click(f'#sheet [data-a={a}]')
    def shut(self): self.click('#sheet [data-a=x]'); self.wait(350)
    def song(self, title): return self.all('#list li').filter(has_text=title)

    # the player
    def at(self): return self.js('X.at()')
    def paused(self): return self.js("document.querySelector('#au').paused")
    def playing(self): return self.text('#tt') if False else self.js("document.querySelector('#tt').textContent")
    def seek(self, part): self.js("x=>{const s=document.querySelector('#seek');s.value=x*1000;s.dispatchEvent(new Event('input'))}", part)
    def key(self): self.js("localStorage.setItem('shareet-key','GOOD')")
    def ids(self): return self.js('X.T.map(t=>t.id)')
    def words(self, i, lrc): self.js("async([i,l])=>{const t=X.byId(i);Object.assign(t,{lrc:l,fine:true,asked:true,parts:null,clips:[],pend:[]});await X.put('tracks',t);X.render()}", [i, lrc])


def lrc(lines): return '\n'.join(f'[{int(t // 60):02d}:{t % 60:05.2f}]{w}' for t, w in lines)


def run(*tests):
    url = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--disable-features=LocalNetworkAccessChecks'])
        for t in tests:
            print(f'\n== {t.__name__}: {t.__doc__ or ""}', flush=True)
            try: t(browser, url)
            except Exception as e: ok(f'{t.__name__} ran to its end', False, str(e).split('\n')[0] + ' @ ' + next((f'line {f.lineno}' for f in reversed(__import__('traceback').extract_tb(e.__traceback__)) if 'test_' in f.filename), ''))
    bad = [n for n, x in results if not x]
    print(f'\n{len(results) - len(bad)} of {len(results)} passed'); [print('  FAIL', n) for n in bad]
    sys.exit(bool(bad))
