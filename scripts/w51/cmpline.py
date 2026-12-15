import json,sys,collections
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]));k=sys.argv[3];ents=sys.argv[4].split(',');cat=sys.argv[5]
A,B=a[k],b[k];ia={w:i for i,w in enumerate(A['W'])}
J=[j for j,w in enumerate(B['W']) if w>='2026-12-21']
for e in ents:
  def agg(X,f):
    r=collections.defaultdict(lambda:collections.defaultdict(float))
    for lab,v in X['ent'][e]['lines'].get(cat,[]):
      for j in J: r[lab][B['W'][j][:7]]+=v[f(j)]
    return r
  ra=agg(A,lambda j:ia[B['W'][j]]); rb=agg(B,lambda j:j)
  for lab in set(ra)|set(rb):
    d={m:round(rb[lab][m]-ra[lab][m]) for m in sorted(set(ra[lab])|set(rb[lab])) if abs(rb[lab][m]-ra[lab][m])>5}
    if d: print(e,lab,round(sum(rb[lab].values())-sum(ra[lab].values())),d)
