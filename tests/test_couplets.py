"""Couplets: dividing a song, hearing and keeping its parts, playing them as a list."""
import time
from lib import App, lrc, ok, sound

BASE = [(4, 'أ1'), (7, 'أ2'), (10, 'أ3'), (20, 'ب1'), (23, 'ب2'), (26, 'ب3'), (36, 'ج1'), (39, 'ج2'), (42, 'ج3')]


def start(b, url, n=2):
    a = App(b, url); a.key(); a.reopen(); a.js('X.S.auto=false'); a.add(*[sound(x) for x in ('one.mp3', 'two.wav', 'three.m4a', 'frag.m4a')[:n]]); ids = a.ids()
    for i in ids: a.words(i, lrc(BASE))
    a.js('i=>X.load(i,true,30)', ids[0]); a.wait(500); a.nav('play'); return a, ids


def pressed(a): return [x.get_attribute('aria-pressed') == 'true' for x in a.all('.hr').all()]
def kept(a, i): return a.js('i=>X.byId(i).clips.length', i)


def division(browser, url):
    """where the couplets of a song begin and end"""
    a, (s, *_) = start(browser, url, 1); parts = lambda: a.js('i=>X.partsOf(X.byId(i))', s); cuts = lambda: a.js('i=>{const t=X.byId(i);return X.partsOf(t).map(p=>X.cutOf(t,p[0],p[1]))}', s)
    a.words(s, lrc([(8, 'أ'), (12, 'ب'), (16, 'ج'), (20, 'د'), (34, 'ه'), (38, 'و'), (42, 'ز'), (46, 'ح'), (60, 'ط'), (64, 'ي'), (68, 'ك'), (72, 'ل')])); ok('pauses divide', parts() == [[0, 3], [4, 7], [8, 11]], parts())
    a.words(s, lrc([(5 + i * 3.5, f'بيت {i}') for i in range(22)])); q = parts(); ok('without pauses: every line once, 2 to 8 together', q[0][0] == 0 and q[-1][1] == 21 and all(x[1] + 1 == y[0] for x, y in zip(q, q[1:])) and all(2 <= y - x + 1 <= 8 for x, y in q), q)
    ref = ['يا ليل يا عين', 'آه يا ليل']; w = ref + ['أول', 'ثان', 'ثالث'] + ref + ['رابع', 'خامس', 'سادس'] + ref + ['سابع', 'ثامن', 'تاسع']; a.words(s, lrc([(4 + i * 4, x) for i, x in enumerate(w)])); q = [x[0] for x in parts()]; ok('a returning refrain begins a part and is named', 5 in q and 10 in q and a.js('i=>{const t=X.byId(i);return X.nameParts(t,X.partsOf(t))}', s).count('اللازمة') >= 2, q)
    a.words(s, lrc([(10, 'وحيد')])); q = cuts(); ok('one line', len(q) == 1 and q[0]['b'] - q[0]['a'] > 2, q)
    a.words(s, lrc([(10, 'س1'), (10, 'س2'), (10.2, 'س3'), (88, 'آخر'), (89.8, 'بعد النهاية'), (140, 'خارج')])); q = cuts(); ok('equal times, the last second, beyond the end', all(0 <= c['a'] < c['b'] <= 90.1 and c['b'] - c['a'] >= 1 for c in q), q)
    a.words(s, '[offset:500]\n' + lrc([(8, 'أ'), (12, 'ب'), (30, 'ج'), (34, 'د')])); ok('shifted words move the couplet', abs(cuts()[0]['a'] - 7.2) < .05, cuts()); a.close()


def cards(browser, url):
    """the sheet with all couplets of a song: hear, keep, join, by hand"""
    a, (s, two) = start(browser, url); a.click('#qk'); a.wait(150); h, sv = a.all('.hr'), a.all('.sv'); ok('the reached one is marked', 'وصلت إلى هنا' in a.all('.cc').nth(1).inner_text()); h.nth(0).click(); a.wait(700); ok('a tap plays from its start', 3.6 < a.at() < 5 and not a.paused(), a.at()); ok('its card shows it', pressed(a) == [True, False, False] and a.js("document.querySelector('.pg').offsetWidth") > 3)
    h.nth(0).click(); a.wait(150); t = a.at(); ok('again pauses', a.paused()); h.nth(0).click(); a.wait(400); ok('and goes on', a.at() >= t and not a.paused())
    for k in (1, 2, 0, 2, 1): h.nth(k).click()
    a.wait(900); ok('fast taps: the last wins', 19.6 < a.at() < 21.2 and pressed(a) == [False, True, False], (a.at(), pressed(a)))
    sv.nth(1).click(); a.wait(150); ok('kept while it plays', sv.nth(1).inner_text() == 'محفوظ' and not a.paused()); sv.nth(1).click(); a.wait(150); ok('taken out', kept(a, s) == 0); a.toast_button(); ok('undone inside the sheet', sv.nth(1).inner_text() == 'محفوظ' and kept(a, s) == 1)
    a.shut(); ok('closing returns to the song', 30 <= a.at() < 38 and not a.paused() and not a.js('X.P.cut'), a.at()); a.click('#pp'); a.wait(100); t = a.at(); a.click('#qk'); h.nth(2).click(); a.wait(600); a.shut(); ok('a paused song stays paused in its place', a.paused() and abs(a.at() - t) < .6, a.at())
    a.click('#qk'); h.nth(0).click(); a.wait(10600); ok('stops at its own end, ready again', a.paused() and abs(a.at() - 3.7) < .5 and pressed(a) == [False] * 3, a.at()); a.shut(); a.click('#qk'); h.nth(1).click(); a.g.keyboard.press('Escape'); a.wait(900); ok('closed right after a tap', not a.js('X.P.cut') and a.paused() and abs(a.at() - t) < .8, a.at())
    a.click('#qk'); ok('joining is hidden at first', not a.shows('.jn')); a.act('e'); h.nth(0).click(); a.wait(300); a.all('.jn').nth(0).click(); a.wait(300); ok('two joined', a.all('.cc').count() == 2 and a.paused()); a.act('z'); a.wait(200); ok('first division back', a.all('.cc').count() == 3); a.act('g'); a.wait(900); ok('division by Gemini', a.all('.cc').count() == 2 and 'المذهب' in a.all('.cc').nth(0).inner_text()); a.shut()
    a.gemini.mode = 'bad'; a.click('#qk'); a.act('e'); a.act('g'); a.wait(700); ok('nonsense is refused', 'لم يُرجع' in a.toast(), a.toast()); a.gemini.mode = 'ok'; a.js("i=>{X.byId(i).lrc+='\\n[00:50.00]سطر جديد'}", s); ok('changed words drop an old division', len(a.js('i=>X.partsOf(X.byId(i))', s)) >= 3)
    a.words(two, ''); a.js('i=>X.load(i,false,5)', two); a.wait(300); a.click('#qk'); ok('no words: offers writing them', a.text('#sheet .go') == 'كتابة الكلمات من الصوت'); a.shut(); a.words(two, 'سطر بلا توقيت\nسطر ثان'); a.click('#qk'); ok('untimed: offers timing', a.text('#sheet .go') == 'توقيت الكلمات مع الصوت'); a.act('m'); a.wait(400); ok('by hand: the sound with two handles', a.shows('#tr'))
    b = a.all('#tr').bounding_box(); y = b['y'] + 50; t = a.text('#cb'); a.g.mouse.move(b['x'] + b['width'] * .795, y); a.g.mouse.down(); a.g.mouse.move(b['x'] + b['width'] * .6, y, steps=5); a.g.mouse.up(); a.wait(500); ok('a handle is dragged and heard', a.text('#cb') != t and not a.paused(), (t, a.text('#cb'))); a.sheet_ok(); a.wait(400); ok('kept', kept(a, two) == 1 and 'حُفظ' in a.toast()); a.close()


def with_list(b, url, n=4, length=2.6):
    a, ids = start(b, url, n)
    for k, i in enumerate(ids): a.js("async([i,k,l])=>{const t=X.byId(i);t.clips=[{...X.cutOf(t,0,2),id:'c'+k,n:1000+k}];t.clips[0].b=t.clips[0].a+l;await X.put('tracks',t)}", [i, k, length])
    a.js('X.S.rep=0;X.S.shuffle=false'); a.tab('clips'); return a, ids


def running(browser, url):
    """the list plays one couplet after another, in every kind of file"""
    a, ids = with_list(browser, url); rows = a.all('#list .row'); i = lambda: a.js('X.P.run?X.P.run.i:-1'); seen = []; rows.nth(0).click()
    for _ in range(28):
        a.wait(450)
        if not seen or seen[-1] != i(): seen.append(i())
    ok('four kinds of file, then stops', seen == [0, 1, 2, 3] and a.paused() and a.js('X.P.cut'), seen); a.click('#mp'); a.wait(400); ok('play repeats the last', i() == 3 and not a.paused()); a.click('#mn'); a.wait(500); ok('next goes round', i() == 0 and not a.paused()); rows.nth(2).click(); a.wait(400); ok('its row is marked', a.all('#list li.cur').count() == 1); rows.nth(2).click(); a.wait(150); ok('a second tap pauses', a.paused()); rows.nth(2).click()
    a.click('#mt'); a.js('X.S.rep=2'); a.wait(3300); ok('repeat one', i() == 2 and not a.paused()); a.js('X.S.rep=1'); a.click('#next'); a.wait(3400); ok('repeat all', i() == 0 and not a.paused(), i()); a.js('X.S.rep=0'); ok('the bar measures the couplet', a.text('#dur') in ('0:02', '0:03'), a.text('#dur')); a.click('#fw'); a.wait(100); ok('+10 stays inside', i() >= 0); a.click('#bk'); a.wait(100); ok('-10 goes to its start', abs(a.at() - 3.7) < .6, a.at())
    a.js("X.P.sleep='end'"); a.wait(3400); ok('sleep at its end', a.paused()); a.click('#pp'); a.wait(200); a.js('X.P.sleep=Date.now()-1;X.snooze()'); ok('sleep by the clock', a.paused()); a.click('#pp'); a.wait(200); a.click('#cl2'); a.wait(500); ok('the whole song goes on from there', not a.js('X.P.cut') and not a.paused() and 3 < a.at() < 8, a.at()); a.nav('lib'); a.click('#shall'); a.wait(400); ok('shuffled', a.js('X.P.run.q.length') == 4 and not a.paused())
    a.reopen(); ok('reopened: same song, same moment', 3.5 < a.at() < 8 and a.paused(), a.at()); a.close()


def changes(browser, url):
    """deleting and editing while they play, missing files, no cutter"""
    a, ids = with_list(browser, url, length=6); rows, dots = a.all('#list .row'), a.all('#list .dots'); rows.nth(0).click(); a.wait(400); dots.nth(1).click(); a.act('d'); a.wait(300); ok('deleting another keeps playing', a.js('X.P.run.q.length') == 3 and not a.paused()); a.toast_button(); ok('undone', a.all('#list li').count() == 4)
    dots.nth(0).click(); a.act('d'); a.wait(600); ok('deleting the one playing: its song goes on', not a.js('!!X.P.run') and not a.paused()); a.toast_button(); rows.nth(1).click(); a.wait(300); a.js('X.prune(x=>x.t===X.P.run.q[2].t)'); ok('a removed song leaves the list', a.js('X.P.run.q.length') == 3)
    dots.nth(1).click(); a.act('h'); a.wait(300); a.act('ed'); a.wait(400); a.click('[data-v="b0.5"]'); a.click('[data-v="b0.5"]'); a.sheet_ok(); a.wait(700); c = a.js('X.P.run&&X.P.run.q[X.P.run.i].c'); ok('edited: the list goes on with the new end', c and abs(c['b'] - c['a'] - 7) < .06, c)
    dots.nth(1).click(); a.act('h'); a.wait(200); a.js('X.P.sleep=Date.now()-1;X.snooze()'); a.shut(); ok('a timer that ended in a sheet stays ended', a.paused()); a.g.fill('#q', 'two'); ok('search', a.all('#list li').count() == 1); a.g.fill('#q', '')
    a.js('i=>X.load(i,false,0)', ids[0]); a.wait(300); a.js("async i=>{await new Promise(r=>{const q=indexedDB.open('shareet');q.onsuccess=()=>{const t=q.result.transaction('audio','readwrite');t.objectStore('audio').delete(i);t.oncomplete=r}});X.CUTS.clear()}", ids[2]); n = a.js('X.clips().map(x=>x.k.id)').index(ids[2]); rows.nth(n).click(); a.wait(600); ok('a missing file is said', 'غير موجود' in a.toast() and not a.js('!!X.P.run'), a.toast()); a.close()
    a, ids = with_list(browser, url, 2); a.g.route('**/vendor/mediabunny.min.mjs', lambda r: r.abort()); a.reopen(); a.tab('clips'); a.all('#list .row').nth(0).click(); a.wait(900); first = (a.at(), a.js('X.P.cut')); a.wait(2600); ok('without the cutter it still plays and moves on', 3.4 < first[0] < 6 and not first[1] and a.js('X.P.run.i') == 1, (first, a.at())); a.close()


def suggestions(browser, url):
    """by Gemini, by going back over a part, in the player and in the library"""
    a, (s, two) = start(browser, url); a.tab('clips'); a.click('#newl'); a.gemini.asked.clear(); a.act('u'); a.wait(1800); ok('one request for each song', a.gemini.asked == ['picks'] * 2, a.gemini.asked); ok('cards', a.all('.cc').count() == 4); a.all('.sv').nth(1).click(); a.wait(150); a.sheet_ok(); a.wait(400); ok('kept and shown', a.all('#list li').count() == 1)
    a.gemini.mode = 'hang'; a.click('#newl'); a.act('u'); a.wait(500); a.click('#job button'); a.wait(400); ok('can be stopped', a.toast() == 'أُوقف الاقتراح' and not a.shows('#job'), a.toast()); a.gemini.mode = 'ok'
    a.js("i=>{const t=X.byId(i);t.asked=false;t.clips=[];X.load(i,true,31)}", s); a.nav('play'); a.wait(2500); ok('while listening', a.shows('#sg') and 'مقترح' in a.text('#sg'), a.gemini.asked); a.click('[data-s=add]'); a.wait(300); ok('kept from the player', kept(a, s) == 1); a.click('[data-s=no]'); a.wait(200); ok('dismissed', not a.shows('#sg'))
    a.js('i=>X.load(i,true,0)', two); a.wait(400); d = 62
    for x in (33, 21): a.seek(x / d); a.wait(300)
    ok('going back once says nothing', not a.shows('#sg'))
    for x in (33, 21): a.seek(x / d); a.wait(300)
    ok('twice offers to keep it', a.shows('#sg') and 'أعدت' in a.text('#sg')); a.close()


def accuracy(browser, url):
    """the cut sound is exactly that part of the song"""
    a = App(browser, url); a.add(*[sound(x) for x in ('one.mp3', 'two.wav', 'three.m4a', 'frag.m4a', 'opus.webm')], wait=900)
    r = a.js("""async()=>{const o=[];for(const t of X.T){const v=await X.cutSound(t.id,{a:31.37,b:42.8}),dec=async b=>(await new OfflineAudioContext(1,1,8000).decodeAudioData(b)).getChannelData(0),full=await dec((await X.get('audio',t.id)).buf.slice(0)),cut=await dec(await(await fetch(v.url)).arrayBuffer());let best=-9,lag=0;for(let L=-800;L<=800;L++){let s=0,x=0,y=0;for(let k=0;k<8000;k+=2){const p=cut[16000+k],q=full[Math.round(v.off*8000)+16000+k+L];s+=p*q;x+=p*p;y+=q*q}const c=s/Math.sqrt(x*y+1e-9);if(c>best){best=c;lag=L}}o.push([t.file,lag/8,best,cut.length/8000])}return o}""")
    for f, lag, c, n in r: ok(f'{f}: {abs(lag):.0f} ms off', abs(lag) < 60 and c > .95 and 11.2 < n < 11.8, (lag, c, n))
    ok('five kinds', len(r) == 5); a.close()
