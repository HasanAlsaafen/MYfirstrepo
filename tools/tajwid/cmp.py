import json,collections
W=json.load(open('orc_wasl.json'));V=json.load(open('orc_waqf.json'));M=json.load(open('mine.json'))
skip={'15:7','27:20','36:22','37:164','41:47'}
C=collections.Counter
MAP={'izhar':['izhar','mutlaq'],'ikhfaa':['ikhfa'],'iqlab':['iqlab'],'idgham_bi_ghunnah':['idghamg'],'idgham_bila_ghunnah':['idghamn'],'izhar_shafawi':['izhars'],'ikhfaa_shafawi':['ikhfas'],'idgham_shafawi':['idghams'],'lam_shamsiyyah':['shamsi'],'lam_qamariyyah':['qamari'],'qalqala_sughra':['qalqala'],'madd_muttasil':['muttasil'],'madd_munfasil':['munfasil','silahk'],'madd_lazim':['lazim'],'madd_badal':['badal'],'madd_silah':['silah','silahk'],'madd_tabii':['tabii'],'idgham_mutajanisayn_naqis':['naqis'],'tashil':['tashil'],'idgham_mutamathilayn':['mutamathil'],'idgham_mutaqaribayn':['mutaqarib'],'idgham_mutajanisayn_kamil':['mutajanis'],'iltiqa_shortening':['drop'],'ghunnah_mushaddadah':['ghunna']}
D=collections.defaultdict(list);tot=C()
for o in M:
  s,a,i=o['k'].split(':')
  if o.get('m') or f'{s}:{a}' in skip: continue
  w=W[f'{s}:{a}:{int(i)+1}'];r=C(w['r']);m=C(o['r'])
  if o.get('e'): continue
  for k,v in MAP.items():
    x=r[k];y=sum(m[z] for z in v);tot[k]+=x
    if (x>0)!=(y>0): D[k].append((o['k'],o['x'],x,y))
for k in MAP: print(k,tot[k],'diff',len(D[k]),D[k][:9])
print('---- mergers')
# a merger must be found on its first word; the reference repeats it on the next word
idx={o['k']:n for n,o in enumerate(M)}
for k in ['idgham_bi_ghunnah','idgham_bila_ghunnah','idgham_shafawi','idgham_mutamathilayn','idgham_mutaqaribayn','idgham_mutajanisayn_kamil']:
  bad=[]
  for key,x,a,b in D[k]:
    o=M[idx[key]];pv=M[idx[key]-1]
    ok=a and ((set(pv.get('r',[]))|set(o['r'])) & (set(MAP[k])|{'idghams','idghamg','shamsi'})) 
    if not ok: bad.append((key,x,a,b))
  print(k,len(bad),bad[:12])
print('tabii mine only',[d for d in D['madd_tabii'] if d[3]>0][:20])
print('ghunna ref only',[d for d in D['ghunnah_mushaddadah'] if d[2]>0][:20])
b=[d for d in D['madd_tabii'] if d[2]>0]
print('tabii ref only',len(b),[d for d in b if not set(M[idx[d[0]]]['r'])&{'badal','silah','silahk'} and 'للَّ' not in d[1] and 'لَّه' not in d[1]][:20])
print([d for d in D['iltiqa_shortening']])
print('badal',D['madd_badal'])
# heaviness from the sounds
print('---- weight')
bad=C();ex={}
for o in M:
  s,a,i=o['k'].split(':')
  if o.get('m') or f'{s}:{a}' in skip or o.get('e'): continue
  p=W[f'{s}:{a}:{int(i)+1}']['p']
  rr=[('r1' if 'ˤ' in x else 'r0') for x in p if x.startswith('r')];mr=[x.replace('ر','r').replace('r2','r0') for x in o['t'] if x[0]=='ر']
  ll=[('l1' if 'ˤ' in x else 'l0') for x in p if x in('ll','lˤlˤ')] if any(x[0]=='ل' for x in o['t']) else [];ml=['l'+x[1] for x in o['t'] if x[0]=='ل']
  if rr!=mr: bad['r']+=1;ex.setdefault('r',[]).append((o['k'],o['x'],rr,mr))
  if ml and ll!=ml: bad['l']+=1;ex.setdefault('l',[]).append((o['k'],o['x'],ll,ml))
print(bad,{k:v[:15] for k,v in ex.items()})
