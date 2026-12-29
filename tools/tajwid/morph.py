import json,re,collections
A=collections.defaultdict(lambda:collections.defaultdict(list))
for l in open('/tmp/w/tj/morph/quran-morphology.txt'):
  k,f,pos,tag=l.rstrip('\n').split('\t');s,a,w,g=map(int,k.split(':'));A[(s,a)][w].append((f,pos,tag))
M=json.load(open('/tmp/w/tj/mine.json'));by=collections.defaultdict(list)
for o in M: by[tuple(map(int,o['k'].split(':')[:2]))].append(o)
sk=lambda s:re.sub('^([^\u064b-\u0652\u06e1])\u0651',r'\1',re.sub('[\u06d6-\u06de\u06e9\u06e4]','',s))
ar=collections.Counter();np=collections.Counter();pr=collections.Counter();other=collections.Counter();mj=collections.Counter()
nar=collections.Counter()
for ay,ws in by.items():
  ms=A[ay]
  if len(ms)!=len(ws): print('skip',ay);continue
  for i,o in enumerate(ws):
    x=sk(o['x']);seg=ms[i+1];lf,lp,lt=seg[-1];nxt=ws[i+1]['x'] if i+1<len(ws) else ''
    if re.search('[هة]?ه[\u064e\u064f\u0650]?[ۥۦ]?\u0653?$',x) and x[-1]!='ة' and re.search('ه[\u064e-\u0650\u064c\u064d\u08f1\u08f2]',x[-4:]):
      if 'PRON' in lt: pr[x]+=1
      elif 'للَّه' in x: pass
      else: np[x]+=1
    if nxt.startswith('ٱ') and re.search('[\u0650\u064f]$',x):
      last=x[-1]
      isv = lp=='V' or (lp=='P')
      if 'PRON' in lt:
        (mj if x[-2]=='م' and last=='\u064f' else other)[x+' '+last]+=1
      elif last=='\u0650' and isv and not x.endswith('َانِ'): ar[(x,lp)]+=1
      elif isv: nar[(x,lp)]+=1
      elif last=='\u0650': other['N '+x]+=1
print('ARID',len(ar),ar.most_common());print('verb/part damma',nar.most_common(60));print('other pron',other.most_common(70))
print('NP',len(np),np);print('both',set(np)&set(pr))
json.dump([sorted({k[0] for k in ar}),sorted(np)],open('/tmp/w/tj/sets.json','w'),ensure_ascii=False)
drop=set('يَهۡدِ يُؤۡتِ يُغۡنِ يَتَّقِ ٱتَّقِ يَعۡصِ يَنتَهِ تَبۡغِ يُنَادِ تُغۡنِ يَأۡتِ نُنجِ ٱئۡتِ تَقِ وَلۡيَتَّقِ وَٱتَّقِ فَمَالِ كَذَٰلِكِ فَلۡيُؤَدِّ'.split())
ex={o[2:].split(' ')[0] for o in other if o.startswith('N ')}
add={x for x in ex if re.fullmatch('[فولبك]?[\u064e\u0650]?(مَنِ|مِّمَّنِ|مِمَّنِ|إِذِ)',x)}
sets=[sorted(({k[0] for k in ar if 'حۡيِ' not in k[0]}-drop)|add),sorted(x for x in np if 'للَّه' not in x)]
print(add,len(sets[0]))
import re as R
p='/home/claude/raff-reader/vendor/tajwid.js';t=open(p).read()
t=R.sub(r'/\*NP\*/.*?/\*NP\*/',lambda m:"/*NP*/new Set('"+' '.join(sets[1])+"'.split(' '))/*NP*/",t,flags=R.S)
t=R.sub(r'/\*AR\*/.*?/\*AR\*/',lambda m:"/*AR*/new Set('"+' '.join(sets[0])+"'.split(' '))/*AR*/",t,flags=R.S)
t=t.replace("'هكت'.includes(P?.c) && !(P.c === 'ت' && P.sh) && !/حك|يتم$/.test(w.raw.replace(/[^\\u0621-\\u064a]/g, ''))","'هكت'.includes(P?.c) && P.v && P.v !== 'a' && !/حك|كتم|يتم/.test(w.raw.replace(/[^\\u0621-\\u064a]/g, ''))")
open(p,'w').write(t)
json.dump([k[:-2] for k in mj],open('/tmp/w/tj/mj.json','w'),ensure_ascii=False)
