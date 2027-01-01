"""The tabs of the library, the settings page, and opening without a network or on a slow one."""
import http.server, os, threading, time
from lib import App, ROOT, ok, sound


def screens(browser, url):
    """four tabs, the app's own lists, the short song menu, the settings page"""
    a = App(browser, url, w=320, h=600); a.tab('lists'); ok('empty library: how to begin', 'ابدأ' in a.text('#empty')); a.nav('set'); ok('nothing to save yet', 'لا أغاني' in a.text('#bk1')); a.click('#bks'); ok('and it says so', 'لا أغاني' in a.toast(), a.toast())
    a.add(sound('one.mp3'), sound('two.wav'), sound('latin.mp3')); a.nav('lib'); fit = a.js("(()=>{const t=document.querySelector('#tabs');return t.scrollWidth<=t.clientWidth&&t.children.length===4&&document.documentElement.scrollWidth<=320})()"); ok('four tabs fit the smallest phone', fit); a.shot('tabs-320')
    a.tab('lists'); rows = a.all('#list li.own'); ok('four lists of its own', rows.count() == 4 and 'فارغة' in rows.nth(0).inner_text(), a.text('#list'))
    a.tab('all'); a.all('#list .dots').nth(0).click(); n = a.all('#sheet .act').count(); ok('a short menu', n <= 7, n); a.act('fav'); a.wait(300)
    a.tab('lists'); rows.nth(0).locator('.row').click(); a.wait(200); ok('favourites open from the lists', a.text('#grp h2') == 'المفضلة' and a.all('#list li').count() == 1 and a.shows('#pall') and not a.shows('#by')); a.click('#back'); ok('and back', rows.count() == 4)
    rows.nth(1).locator('.row').click(); a.wait(200); ok('mix of the day', a.all('#list li').count() == 3 and a.shows('#shall')); a.click('#pall'); a.wait(400); ok('it plays', not a.paused())
    a.group('albums'); ok('albums inside artists', a.all('#list li').count() == 1); a.tab('all'); ok('no smaller choice elsewhere', not a.shows('#by')); a.tab('artists'); ok('the last choice is remembered', a.js('X.S.view') == 'albums'); a.group('artists'); a.g.fill('#q', 'maroon'); a.wait(100); ok('search inside', a.all('#list li').count() == 1); a.g.fill('#q', '')
    a.all('#list li').filter(has_text='Maroon').locator('.row').click(); a.all('#list .dots').nth(0).click(); a.act('more'); ok('no way to where you are', a.all('#sheet [data-a=ar]').count() == 0); a.shut()
    a.nav('set'); ok('says what is not saved', 'لم تحفظ' in a.text('#bk1')); on = lambda i: a.js("i=>document.querySelector('#'+i).getAttribute('aria-pressed')", i)
    for i in ('aau', 'acs'): x = on(i); a.click('#' + i); y = on(i); a.click('#' + i); ok(f'switch {i}', (x, y, on(i)) == ('true', 'false', 'true'))
    a.click('#sst'); ok('statistics', a.shows('#sheet .days') or 'لا يوجد' in a.text('#sheet')); a.shut(); a.click('#sin'); ok('how to install', 'Safari' in a.text('#sheet')); a.shut()
    a.click('#sup'); a.wait(400); ok('no newer version', 'آخر إصدار' in a.toast(), a.toast()); a.g.route('**/index.html', lambda r: r.fulfill(body="<script>const VER='999'</script>", content_type='text/html')); a.click('#sup'); a.wait(400); ok('a newer one is offered', a.text('#toast button') == 'تحديث', a.toast())
    a.nav('ai'); ok('without a key the assistant asks for it first', a.shows('#akn')); a.key(); a.reopen(); a.nav('ai'); ok('and with one it does not', not a.shows('#akn')); a.close()


def network(browser, url):
    """the installed app opens without a network, and does not wait long for a slow one"""
    class Slow(http.server.SimpleHTTPRequestHandler):
        wait = 0
        def __init__(self, *a): super().__init__(*a, directory=ROOT)
        def log_message(self, *a): pass
        def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
        def do_GET(self):
            if self.path in ('/', '/index.html'): time.sleep(Slow.wait)
            try: super().do_GET()
            except OSError: pass
    s = http.server.ThreadingHTTPServer(('localhost', 0), Slow); threading.Thread(target=s.serve_forever, daemon=True).start(); u = f'http://localhost:{s.server_port}/'
    c = browser.new_context(); g = c.new_page(); g.goto(u); g.evaluate('navigator.serviceWorker.ready'); g.wait_for_timeout(2500)
    def opens(): t = time.time(); g.goto(u, wait_until='domcontentloaded'); g.wait_for_selector('#nav'); return time.time() - t
    ok('a fast network is used', opens() < 2); Slow.wait = 9; t = opens(); ok('a slow one: three seconds at most', 2 < t < 4.5, t); Slow.wait = 0; g.wait_for_timeout(8000)
    s.shutdown(); s.server_close(); t = opens(); ok('none at all', t < 2, t); g.wait_for_timeout(500); ok('and it works', g.inner_text('h1') != ''); c.close()


def pull(browser, url):
    """pulling a page down from its top reloads the app, and nothing is lost"""
    a = App(browser, url, has_touch=True); a.add(sound('one.mp3'), sound('two.wav'), sound('latin.mp3')); d = a.ctx.new_cdp_session(a.g)
    def drag(dy, dx=0, y=300, x=200, shot=None, sel=None):
        if sel: r = a.all(sel).first.bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        a.js('window.same=1'); d.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 11): d.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 10, 'y': y + dy * i / 10}]}); a.wait(16)
        if shot: a.shot(shot)
        d.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.wait(2600); return not a.js('window.same')
    still = lambda: a.js("document.querySelector('#main').style.transform") == '' and not a.shows('#pull')
    a.song('واحدة').locator('.row').click(); a.wait(300); a.nav('play'); a.seek(.5); a.wait(700); ok('a short pull does nothing', not drag(70) and still()); ok('nor a sideways one', not drag(20, 150) and still()); ok('nor upwards', not drag(-150, y=500) and still())
    ok('nor from the seek bar', not drag(200, sel='#seek')); a.seek(.5); a.wait(300); was = a.at(); ok('a long one reloads', drag(220, shot='pull')); now = a.at(); ok('the song goes on from its place', not a.paused() and was < now < was + 5 and a.playing() == 'واحدة', (was, now)); ok('same page', a.shows('#deck'))
    a.click('#pp'); a.wait(200); was = a.at(); a.nav('set'); ok('from the settings', drag(220)); ok('still there, still paused', a.shows('#cfg') and a.paused() and abs(a.at() - was) < .1, (was, a.at()))
    a.js("X.prog('t','عمل')"); ok('not while something is being done', not drag(220) and still() and 'انتظر' in a.toast(), a.toast()); a.js("X.done('t')"); a.js("document.querySelector('#main').scrollTop=150"); ok('not from the middle of a page', not drag(100) and still())
    a.tab('lists'); ok('from the library', drag(220, shot='pull-lib')); ok('the same list', a.js('X.S.view') == 'lists' and a.shows('#lib')); a.all('#list .row').nth(1).tap(); a.wait(300); ok('a tap is still a tap', a.text('#grp h2') == 'مزيج اليوم'); a.click('#back')
    a.tab('all'); a.click('#pick'); ok('not while choosing songs', not drag(220)); a.close()
    a = App(browser, url, script="const p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return sessionStorage.no?Promise.reject(new DOMException('','NotAllowedError')):p.call(this)}", has_touch=True); d = a.ctx.new_cdp_session(a.g); a.add(sound('one.mp3')); a.all('#list .row').nth(0).click(); a.wait(1200); a.js("sessionStorage.no=1"); drag(220); ok('a phone that refuses: says what to do', 'اضغط' in a.toast() and a.paused(), a.toast()); a.close()
