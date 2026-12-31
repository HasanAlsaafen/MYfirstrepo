"""Gemini: key, tagging, playlists, explanations, lyrics written from the sound."""
import base64, http.server, json, os, subprocess, threading, time
from lib import App, CACHE, ok, page_html, sound


def assistant(browser, url):
    """key once, tagging, a playlist on request, similar songs, explanation"""
    a = App(browser, url); a.add(sound('one.mp3'), sound('two.wav'), sound('30 مطرب ثان أغنية.mp3'), sound('latin.mp3')); a.nav('ai'); a.g.fill('#aq', 'هادئة'); a.click('#ago'); a.g.fill('#gk', 'BAD'); a.sheet_ok(); a.wait(400); ok('a wrong key is refused', a.text('#ge') != '')
    a.g.fill('#gk', 'GOOD'); a.sheet_ok(); a.g.wait_for_selector('.fix'); ok('then the request goes on', a.all('.fix').count() == 3, a.all('.fix').count()); a.sheet_ok(); a.wait(700); ok('playlist plays', a.shows('#deck') and not a.paused()); a.tab('lists'); ok('and is kept', 'ليلة هادئة' in a.text('#list'))
    a.nav('ai'); a.click('#acl'); a.g.wait_for_selector('.fix'); a.sheet_ok(); a.wait(300); ok('tagged and renamed', a.js("X.T.every(t=>t.genre)") and a.js("X.T.some(t=>t.title==='مطرب ثان أغنية')"), a.js('X.T.map(t=>t.title)')); a.group('genres'); ok('genres and moods', a.all('#list .row').count() == 3)
    a.add(sound('مطرب ثان - نشيد [HD].mp3')); a.wait(700); ok('a new song is tagged by itself', a.js("X.T.at(-1).genre") != '', a.toast()); a.tab('all'); a.song('واحدة').locator('.row').click(); a.wait(300); a.nav('ai'); a.click('#ali'); a.wait(300); ok('similar songs', 'تشبهها' in a.toast(), a.toast())
    a.js("async()=>{const t=X.byId(X.S.cur);t.lrc='[00:01.00]كلام';await X.put('tracks',t)}"); a.nav('ai'); a.click('#aex'); a.wait(700); ok('explanation', 'شرح تجريبي' in a.text('#sheet')); a.shut(); a.click('#aex'); a.wait(200); ok('asked only once', a.gemini.asked.count('explain') == 1); a.shut()
    a.gemini.mode = 'quota'; a.g.fill('#aq', 'فرح'); a.click('#ago'); a.wait(600); ok('quota is explained', 'حد الاستخدام' in a.toast(), a.toast()); a.gemini.mode = 'ok'
    a.reopen(); a.js("localStorage.removeItem('shareet-key')"); a.reopen(); a.key_menu(); ok('key survives in the second copy', a.text('#sheet h2') == 'مفتاح Gemini'); a.act('d'); a.wait(300); a.reopen(); a.key_menu(); ok('removed for good', a.shows('#gk')); a.close()


class Slow(http.server.BaseHTTPRequestHandler):
    """answers like the real service: a stream, line by line; refuses the lowest thinking level"""
    got = []; refuse = False
    def log_message(self, *a): pass
    def head(self, code, kind='application/json'):
        self.send_response(code); [self.send_header(k, v) for k, v in (('access-control-allow-origin', '*'), ('access-control-allow-headers', '*'), ('content-type', kind))]; self.end_headers()
    def do_OPTIONS(self): self.head(200)
    def do_GET(self): self.head(200); self.wfile.write(json.dumps({'models': [{'name': 'models/gemini-3.8-flash'}, {'name': 'models/gemini-3.6-flash'}]}).encode())
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers['content-length']))); p = b['contents'][0]['parts'][0]['inlineData']; think = b.get('generationConfig', {}).get('thinkingConfig', {}).get('thinkingLevel'); raw = base64.b64decode(p['data']); n = len(Slow.got); Slow.got.append((self.path, think, p['mimeType'], len(raw))); f = os.path.join(CACHE, f'part{n}.mp3'); open(f, 'wb').write(raw)
        if think == 'minimal': self.head(400); self.wfile.write(b'{"error":{"message":"level not supported"}}'); return
        self.head(200, 'text/event-stream')
        if Slow.refuse and '3.8' in self.path: self.wfile.write(b'data: {"candidates":[{"finishReason":"RECITATION"}]}\n\n'); return
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
        for i in range(6):
            t = dur * i / 6 + 1; end = {'finishReason': 'STOP'} if i == 5 else {}
            try: self.wfile.write(('data: ' + json.dumps({'candidates': [{'content': {'parts': [{'text': f'[{int(t // 60):02d}:{t % 60:04.1f}] سطر {i}\n'}]}, **end}]}) + '\r\n\r\n').encode()); self.wfile.flush(); time.sleep(.5)
            except Exception: return


def lyrics(browser, url):
    """a long song is sent small and in parts, progress is real, times are joined"""
    s = http.server.ThreadingHTTPServer(('localhost', 0), Slow); threading.Thread(target=s.serve_forever, daemon=True).start()
    a = App(browser, url, html=page_html().replace('https://generativelanguage.googleapis.com/v1beta/', f'http://localhost:{s.server_port}/')); a.js("localStorage.setItem('shareet',JSON.stringify({auto:false,sug:false}));localStorage.setItem('shareet-key','K')"); a.reopen(); a.add(sound('long.mp3')); a.all('#list .row').click(); a.nav('play'); a.click('#lyr'); a.act('ai'); seen = []
    for _ in range(80):
        a.wait(400)
        if not a.shows('#job'): break
        seen.append(int(a.text('#job b').strip('%') or 0))
    ok('progress only grows', len(set(seen)) > 4 and seen == sorted(seen), seen); sent = [x for x in Slow.got if x[1] != 'minimal']; ok('in parts, four times lighter', len(sent) == 4 and sum(x[3] for x in sent) * 4 < os.path.getsize(sound('long.mp3')) and all(x[2] == 'audio/mp3' for x in sent), Slow.got)
    w = a.js("X.parse(X.T[0].lrc)"); ok('one timed text in order', w['timed'] and len(w['a']) == 24 and [x['t'] for x in w['a']] == sorted(x['t'] for x in w['a']) and w['a'][-1]['t'] > 330, w); ok('the song never stopped', not a.paused()); a.shut()
    Slow.got.clear(); Slow.refuse = True; a.js("async()=>{X.T[0].lrc='';await X.put('tracks',X.T[0])}"); a.add(sound('latin.mp3')); a.tab('all'); a.song('7 Rings').locator('.row').click(); a.wait(300); a.nav('play'); a.click('#lyr'); a.act('ai'); a.wait(5500); ok('refused by one model: the next is asked', any('3.6' in x[0] for x in Slow.got) and a.js("X.T.find(t=>t.title==='7 Rings').lrc") != '', Slow.got); a.close()
