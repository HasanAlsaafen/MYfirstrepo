"""Sizes, overflow, the installed iPhone app, the opening screen."""
from lib import App, ok, sound

IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'


def layout(browser, url):
    """no page is wider than a small phone, no button too small for a finger"""
    for w, h in ((402, 874), (360, 640)):
        a = App(browser, url, w=w, h=h); a.add(sound('one.mp3'), sound('two.wav')); a.all('#list .row').nth(0).click(); a.wait(300)
        for p in a.PAGES:
            a.nav(p); a.wait(150); a.shot(f'{p}-{w}'); wide = a.js('document.documentElement.scrollWidth'); small = a.js("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&(b.offsetHeight<43||b.offsetWidth<43)).map(b=>b.id||b.textContent)"); ok(f'{p} at {w}', wide <= w and not small, (wide, small))
        a.close()


def iphone(browser, url):
    """installed: the page is shorter than the screen, the bottom bar still reaches the edge"""
    a = App(browser, url, script="Object.defineProperty(navigator,'standalone',{get:()=>true})", h=812, screen={'width': 402, 'height': 874}, user_agent=IPHONE, has_touch=True); a.add(sound('one.mp3')); bottom = a.js("document.querySelector('#dock').getBoundingClientRect().bottom"); ok('bar at the very bottom', round(bottom) == 874, bottom); a.close()


def opening(browser, url):
    """the opening screen leaves by itself, by a tap, and even when the script fails"""
    a = App(browser, url); gone = lambda: a.js("getComputedStyle(document.querySelector('#splash')).visibility") == 'hidden'; ok('gone after a moment', gone()); a.g.goto('about:blank'); a.g.goto(a.url); a.wait(300); ok('shown at first', not gone()); a.click('#splash'); a.wait(500); ok('a tap skips it', gone()); a.close()
    a = App.__new__(App); from lib import page_html; html = page_html(); i = html.rindex('<script>'); ctx = browser.new_context(service_workers='block'); g = ctx.new_page(); g.route(url, lambda r: r.fulfill(body=html[:i] + '<script>throw 1</script>', content_type='text/html')); g.goto(url); g.wait_for_timeout(6800); ok('and when nothing works', g.evaluate("getComputedStyle(document.querySelector('#splash')).visibility") == 'hidden'); ctx.close()
