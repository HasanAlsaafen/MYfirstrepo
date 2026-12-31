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
