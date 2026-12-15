import pickle,datetime,collections,json
bb=pickle.load(open('bankbal.pkl','rb'));fx=pickle.load(open('fx.pkl','rb'))
days=bb[3];fxd={}
for r in fx[3:12]:
    if r[1]: fxd[r[1]]={fx[2][i]:r[i] for i in range(3,len(r)) if isinstance(fx[2][i],datetime.datetime)}
MAPB={'HIB':'HTL','HHL':'HTL','HUS':'SMO','DAV':'HTL','HAP':'ILT','DVN':'HTL'}
def bal(d,raw=False):
    out=collections.defaultdict(float);rows=[]
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        x=r[days.index(d)]
        if isinstance(x,(int,float)) and x: out[MAPB.get(r[2],r[2])]+=x*fxd[r[3]][d]/1000;rows.append((r[1],r[2],r[3],x))
    return (out,rows) if raw else out
for d in [datetime.datetime(2026,12,k) for k in (4,6,7,8,9,10,11,12,13,14)]:
    b=bal(d);print(d.date(),{k:round(v) for k,v in sorted(b.items())},round(sum(b.values())))
print({c:{k.date().isoformat():round(v,5) for k,v in fxd[c].items() if datetime.datetime(2026,12,4)<=k<=datetime.datetime(2026,12,14)} for c in ('GBP','EUR','AUD','CAD')})
# total rows from sheet (entity total rows r[0] set)
for r in bb[5:199]:
    if r and r[0] and r[3] and 'Total' in str(r[3]): print(r[0],r[3], [round(r[days.index(datetime.datetime(2026,12,k))] or 0) for k in (6,11,13)])
