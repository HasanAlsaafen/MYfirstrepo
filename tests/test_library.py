"""Adding, tidying, grouping, deleting, backup."""
import json, zipfile, os
from lib import App, CACHE, ok, sound, video


def library(browser, url):
    """add, edit, group, delete, undo"""
    a = App(browser, url); ok('empty library opens on the library', a.shows('#empty') and a.shows('#file + label'))
    a.add(sound('one.mp3'), sound('30 مطرب ثان أغنية.mp3'), sound('مطرب ثان - نشيد [HD].mp3'), sound('latin.mp3'), video()); ok('five added', a.text('#count').startswith('5 '), a.text('#count')); t = a.js('X.T.map(t=>[t.title,t.artist,t.type,!!t.art])')
    ok('tags are read', ['واحدة', 'مطرب أول', 'audio/mpeg', False] in t, t); ok('a video leaves its sound and a picture', any(x[0] == 'فيديو' and x[2] == 'audio/mp4' and x[3] for x in t), t); a.add(sound('one.mp3')); ok('the same file is not added twice', a.toast().startswith('أُضيف 0') and a.text('#count').startswith('5 '), a.toast())
    a.g.fill('#q', 'نشيد'); ok('search', a.all('#list li').count() == 1); a.g.fill('#q', '')
    a.tidy(); a.wait(200); f = a.all('.fix').all_inner_texts(); ok('suggests clean names', any('أغنية' in x for x in f), f); a.sheet_ok(); a.wait(300); t = a.js('X.T.map(t=>t.title+"|"+t.artist)'); ok('names tidied', 'نشيد|مطرب ثان' in t and 'أغنية|مطرب ثان' in t and '7 Rings|Maroon 5' in t, t)
    a.tab('all'); a.click('#pick'); a.song('واحدة').locator('.row').click(); a.song('نشيد').locator('.row').click(); a.click('[data-b=ed]'); a.g.fill('#eb', 'ألبوم جديد'); a.sheet_ok(); a.wait(300); ok('edit several at once', a.js("X.T.filter(t=>t.album==='ألبوم جديد').length") == 2)
    a.group('artists'); n = a.all('#list .row').count(); ok('artists', n == 4, n); a.all('#list li').filter(has_text='مطرب ثان').locator('.row').click(); a.wait(200); ok('one artist', a.text('#grp h2') == 'مطرب ثان' and a.all('#list li').count() == 2); a.click('#back'); ok('back to the artists', a.all('#list .row').count() == n)
    a.group('albums'); ok('albums', a.all('#list .row').count() == 2, a.all('#list .row').count())
    a.tab('all'); a.all('#list .dots').nth(0).click(); a.song_more('to'); a.act('n'); a.g.fill('#ln', 'سهرة'); a.sheet_ok(); a.wait(300); a.tab('lists'); ok('a list of one', 'سهرة' in a.text('#list')); a.all('#list li').filter(has_text='سهرة').locator('.row').click(); a.wait(200); ok('opens', a.text('#grp h2') == 'سهرة' and a.all('#list li').count() == 1)
    a.tab('all'); a.all('#list .dots').nth(0).click(); a.song_more('del'); a.wait(300); ok('deleted', a.text('#count').startswith('4 ')); a.toast_button(); ok('undone, sound included', a.text('#count').startswith('5 ') and a.js("Promise.all(X.T.map(t=>X.get('audio',t.id))).then(x=>x.every(y=>y&&y.buf))"))
    a.close()


def backup(browser, url):
    """everything goes into the file and comes back, the key does not"""
    a = App(browser, url); a.key(); a.reopen(); a.add(sound('one.mp3'), sound('two.wav')); i = a.ids()
    a.js("""async i=>{const t=X.byId(i);Object.assign(t,{fav:true,plays:7,genre:'طرب',lrc:'[00:01.00]سطر',clips:[{id:'c1',a:1,b:6,w:'سطر',n:5}],parts:{n:1,p:[[0,0,'المذهب']]}});await X.put('tracks',t)}""", i[0]); a.save_backup(); path = os.path.join(CACHE, 'backup.zip')
    with a.g.expect_download() as d: a.act('dl')
    d.value.save_as(path); z = zipfile.ZipFile(path); lib = json.loads(z.read('library.json')); ok('a sound ZIP', z.testzip() is None and len(z.namelist()) == 3); ok('without the Gemini key', b'GOOD' not in open(path, 'rb').read()); ok('songs are ordinary files', sorted(n.split('.')[-1] for n in z.namelist()) == ['json', 'mp3', 'wav']); a.close()
    b = App(browser, url); b.restore(path); b.wait(1500); ok('restored', b.js('X.T.length') == 2, b.toast()); t = b.js("X.T.find(t=>t.fav)"); ok('with favourites, plays, genre, words, couplets, division', t and t['plays'] == 7 and t['genre'] == 'طرب' and t['clips'][0]['b'] == 6 and t['parts']['p'][0][2] == 'المذهب' and 'سطر' in t['lrc'], t)
    b.restore(path); b.wait(800); ok('a second time adds nothing', b.js('X.T.length') == 2 and 'موجود' in b.toast(), b.toast()); b.restore(sound('one.mp3')); b.wait(500); ok('another file is refused', 'ليس نسخة' in b.toast(), b.toast()); b.close()
