import json,sys
from quranic_phonemizer import Phonemizer
h=Phonemizer(extra_phonemes=("emphatic_fatha","emphatic_ikhfaa","qalqala_degree","imala","tashil"))
W={}
for s in range(1,115):
  r=h.analyse(str(s)); snd={x.id:x for x in r.sounds}; occ={}
  for o in r.rule_occurrences:
    for w in o.word_ids: occ.setdefault(w,[]).append(o.rule_id.value)
  for w in r.words: W[w.ref]=dict(t=w.text,r=occ.get(w.id,[]),p=[snd[i].token for i in w.sound_ids])
json.dump(W,open('orc_wasl.json','w'),ensure_ascii=False);print(len(W))
mine=json.load(open('mine.json'));seen={};V={}
import collections
cnt=collections.Counter(':'.join(k.split(':')[:2]) for k in W);cm=collections.Counter(':'.join(o['k'].split(':')[:2]) for o in mine)
print([ (k,cm[k],cnt[k]) for k in cm if cm[k]!=cnt[k]])
for o in mine:
  s,a,i=o['k'].split(':')
  if cm[f'{s}:{a}']!=cnt[f'{s}:{a}'] or o['x'] in seen: continue
  seen[o['x']]=1;ref=f'{s}:{a}:{int(i)+1}'
  r=h.analyse(ref); V[o['x']]=dict(ref=ref,t=r.text(),r=[x.rule_id.value for x in r.rule_occurrences],p=r.phonemes())
json.dump(V,open('orc_waqf.json','w'),ensure_ascii=False);print(len(V))
