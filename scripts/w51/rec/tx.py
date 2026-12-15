import pickle,datetime,pandas as pd,collections
exec(open('bal.py').read().split("for d in")[0])
A,B=datetime.datetime(2026,12,6),datetime.datetime(2026,12,11)
def fxeff(a,b):
    out=collections.defaultdict(float)
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        x=r[days.index(a)]; x=x if isinstance(x,(int,float)) else 0
        out[MAPB.get(r[2],r[2])]+=x*(fxd[r[3]][b]-fxd[r[3]][a])/1000
    return out
B0,B1,FXE=bal(A),bal(B),fxeff(A,B)
t=pd.read_pickle('banktx.pkl');t['Date']=pd.to_datetime(t.Date,errors='coerce')
t=t[(t.Date>A)&(t.Date<=B)].copy();t['usd']=pd.to_numeric(t['Amt. (USD)'],errors='coerce').fillna(0)
t['E']=t.Entity.map(lambda x:MAPB.get(x,x));t['Master']=t.Master.astype(str).str.strip()
t.to_pickle('t51.pkl')
print(len(t),t.Date.min(),t.Date.max())
for e in sorted(set(B0)|set(B1)):
    s=t[t.E==e].usd.sum()/1000
    print(e,'bop',round(B0[e]),'eop',round(B1[e]),'tx',round(s),'fx',round(FXE[e],1),'gap',round(B1[e]-B0[e]-s-FXE[e],1))
print(t.groupby(['E','Master']).usd.sum().div(1000).round(1).to_string())
