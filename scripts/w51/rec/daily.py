import pickle,datetime,pandas as pd,collections,sys
exec(open('bal.py').read().split("for d in")[0])
t=pd.read_pickle('t51.pkl')
E=sys.argv[1]
def balrows(d):
    out=collections.defaultdict(float)
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        if MAPB.get(r[2],r[2])!=E: continue
        x=r[days.index(d)]
        if isinstance(x,(int,float)): out[(r[1],r[3])]+=x
    return out
prev=balrows(datetime.datetime(2026,12,6))
for k in range(7,12):
    d=datetime.datetime(2026,12,k);cur=balrows(d)
    for key in set(cur)|set(prev):
        ch=cur.get(key,0)-prev.get(key,0)
        tt=t[(t.E==E)&(t.Date==d)&(t.Bank.astype(str).str.strip()==key[0])&(t.CCY==key[1])]['Amt. (LC)']
        txs=pd.to_numeric(tt,errors='coerce').sum()
        if abs(ch)>1 or abs(txs)>1: print(d.date(),key,'bal ch',round(ch),'tx',round(txs),'diff',round(ch-txs))
    prev=cur
