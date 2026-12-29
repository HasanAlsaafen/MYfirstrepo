import json,collections,re
V=json.load(open('orc_waqf.json'));M=json.load(open('mine.json'));C=collections.Counter
bad=collections.defaultdict(list);seen=set()
B={'a':'hamza_wasl_fatha','i':'hamza_wasl_kasra','u':'hamza_wasl_damma'}
for o in M:
  if o.get('m') or o['x'] not in V or o['x'] in seen: continue
  seen.add(o['x']);v=V[o['x']];r=set(v['r']);p=v['p'];q=o['q'];x=(o['k'],o['x'],' '.join(p))
  def ck(n,a,b):
    if bool(a)!=bool(b): bad[n].append((*x,a,b))
  ck('kubra','qalqala_kubra' in r,q.get('q')=='kubra');ck('akbar','qalqala_akbar' in r,q.get('q')=='akbar')
  ck('arid','madd_arid_lissukun' in r,q.get('madd')=='arid');ck('leen','madd_leen' in r,q.get('madd')=='leen')
  ck('iwad','madd_iwad' in r,q.get('id')=='iwad');ck('ta','waqf_taa_marbuta' in r,q.get('end')=='ة')
  ck('z','pausal_alif' in r,q.get('id')=='z');ck('silah','waqf_silah_drop' in r,q.get('silah'))
  for k,n in B.items(): ck('ib'+k,n in r,o['b']==k)
  if 'ra' in q:
    last=[t for t in p if t.startswith('r')][-1];h='ˤ' in last
    if h!=(q['ra'] in(1,3)): bad['ra'].append((*x,q['ra']))
  ck('maddend',p[-1] in('a:','i:','u:','aˤ:','e:'),q.get('id') in('madd','iwad','z'))
print(len(seen))
for k,l in bad.items(): print(k,len(l),l[:14])
