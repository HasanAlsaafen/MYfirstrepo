"""Playing, seeking and, above all, never losing the listener's place."""
from lib import App, ok, sound

# a phone that says it moved before the first play, but did not
LIAR = """const M=HTMLMediaElement.prototype,ct=Object.getOwnPropertyDescriptor(M,'currentTime'),pl=M.play;
Object.defineProperty(M,'currentTime',{get(){return this._lie??ct.get.call(this)},set(v){if(this.id==='au'&&!this._on){this._lie=v;if(!this.paused)setTimeout(()=>{this._lie=undefined},300);setTimeout(()=>this.dispatchEvent(new Event('seeked')),5);return}ct.set.call(this,v)}});
M.play=function(){const r=pl.call(this);if(this.id==='au'){this._lie=undefined;setTimeout(()=>{this._on=1},120)}return r};
window.realReset=()=>ct.set.call(document.querySelector('#au'),0);"""


def paused_at_40(b, url, script=None):
    a = App(b, url, script); a.add(sound('two.wav'), sound('one.mp3')); a.song('two').locator('.row').click(); a.wait(500); a.nav('play')
    a.seek(.65); a.wait(1500); a.click('#pp'); a.wait(300); return a


def place(browser, url):
    """the place in the song survives closing, sleeping and a phone that seeks badly"""
    near = lambda x, y, d=2.2: abs(x - y) < d
    a = paused_at_40(browser, url); t = a.at(); a.reopen()
    ok('reopened at the same second', near(a.at(), t, .6) and a.playing() == 'two' and a.paused(), (t, a.at())); a.click('#pp'); a.wait(1200); ok('plays on from there', t < a.at() < t + 3 and not a.paused(), a.at()); a.close()
    a = paused_at_40(browser, url, LIAR); t = a.at(); a.reopen(); a.click('#pp'); a.wait(2500); ok('phone ignores the first seek', t < a.at() < t + 4, (t, a.at())); a.close()
    a = paused_at_40(browser, url, LIAR); t = a.at(); a.js('realReset()'); a.wait(200); a.js("for(const e of['timeupdate','pause'])document.querySelector('#au').dispatchEvent(new Event(e))"); ok('player reset while asleep: place kept', near(a.at(), t, .6), a.at())
    a.click('#pp'); a.wait(2000); ok('and played on', t < a.at() < t + 4, a.at()); a.close()
    a = paused_at_40(browser, url); t = a.at(); a.g.goto('about:blank'); a.g.goto(a.url + 'README.md'); a.js("(()=>{const s=JSON.parse(localStorage.shareet);s.pos=3;s.t-=60000;s.view='mix';s.mix=null;localStorage.shareet=JSON.stringify(s)})()"); a.open(); ok('the newer of the two saved copies wins', near(a.at(), t, .6), a.at()); a.close()


def controls(browser, url):
    """seek bar, repeat, next, previous, keys for ten seconds, queue"""
    a = App(browser, url, has_touch=True); a.add(sound('two.wav'), sound('one.mp3'), sound('three.m4a')); a.song('two').locator('.row').click(); a.wait(400); ok('tapping a song in the list plays it', a.playing() == 'two' and not a.paused()); ok('mini player is there', a.shows('#mini')); a.click('#mt'); ok('and opens the player', a.shows('#deck'))
    box = a.all('#sk').bounding_box(); y = box['y'] + box['height'] / 2; a.g.touchscreen.tap(box['x'] + box['width'] * .5, y); a.wait(400); ok('one touch on the bar seeks', 29 < a.at() < 34, a.at())
    a.g.mouse.move(box['x'] + box['width'] * .5, y); a.g.mouse.down(); a.g.mouse.move(box['x'] + box['width'] * .2, y, steps=6); a.g.mouse.up(); a.wait(300); ok('dragging seeks on release', 10 < a.at() < 14.5, a.at())
    t = a.at(); a.click('#fw'); a.wait(150); ok('ten seconds on', 9 < a.at() - t < 11.5, a.at()); a.click('#bk'); a.click('#bk'); a.wait(150); ok('and back', a.at() < t - 7, a.at())
    a.seek(.5); a.click('#prev'); a.wait(200); ok('previous first goes to the start', a.at() < 1.5 and a.playing() == 'two'); a.click('#next'); a.wait(600); ok('next', a.playing() != 'two'); n = a.playing(); a.click('#prev'); a.wait(600); ok('previous', a.playing() == 'two')
    a.click('#rep'); a.click('#rep'); a.seek(.985); a.wait(2500); ok('repeat one', a.playing() == 'two' and a.at() < 3 and not a.paused(), a.at()); a.click('#rep'); a.seek(.985); a.wait(2500); ok('goes on to the next song', a.playing() == n and not a.paused(), a.playing())
    a.click('#opt'); ok('timer and speed', a.text('#sheet h2') == 'المؤقّت والسرعة'); a.shut()
    a.nav('lib'); a.all('#list .row').nth(0).click(); a.wait(400); a.nav('play'); a.click('#up'); q = a.all('.q strong').all_inner_texts(); h = [x.bounding_box() for x in a.all('.hd').all()]
    a.g.mouse.move(h[0]['x'] + 20, h[0]['y'] + 20); a.g.mouse.down(); a.g.mouse.move(h[0]['x'] + 20, h[-1]['y'] + 45, steps=8); a.g.mouse.up(); w = a.all('.q strong').all_inner_texts(); ok('drag inside up next', len(q) == 2 and w == q[::-1], (q, w)); a.shut(); a.reopen(); a.nav('play'); a.click('#up'); ok('its order is kept', a.all('.q strong').all_inner_texts() == w); a.close()
