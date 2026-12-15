import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]));k=sys.argv[3] if len(sys.argv)>3 else 'sale_budget'
A,B=a[k],b[k];wa=A['W'];wb=B['W'];ia={w:i for i,w in enumerate(wa)}
# overlapping weeks from 2026-12-21 (skip first) to end
J=[j for j,w in enumerate(wb) if w>='2026-12-21']
tot={}
for e in B['ent']:
  ca=A['ent'][e]['cats'];cb=B['ent'][e]['cats']
  for c in set(ca)|set(cb):
    va=sum(ca.get(c,[0]*99)[ia[wb[j]]] for j in J); vb=sum(cb.get(c,[0]*99)[j] for j in J)
    if abs(vb-va)>30: print(e,c,round(va),round(vb),round(vb-va))
    tot[c]=tot.get(c,0)+vb-va
print({c:round(v) for c,v in tot.items() if abs(v)>5}, 'sum',round(sum(tot.values())))
