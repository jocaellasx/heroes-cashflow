import pickle,datetime,pandas as pd,collections,json
exec(open('bal.py').read().split("for d in")[0])
D=datetime.datetime
t=pd.read_pickle('t51c.pkl')
B0,B1=bal(D(2026,12,6)),bal(D(2026,12,11))
def fxeff(a,b):
    out=collections.defaultdict(float)
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        x=r[days.index(a)]; x=x if isinstance(x,(int,float)) else 0
        out[MAPB.get(r[2],r[2])]+=x*(fxd[r[3]][b]-fxd[r[3]][a])/1000
    return out
FXE=fxeff(D(2026,12,6),D(2026,12,11))
for e in ['HTL','ONC','KGP','BOB','SMO','ILT']:
    s=t[t.E==e].usd.sum()/1000
    print(e,'bop',round(B0[e],1),'eop',round(B1[e],1),'tx',round(s,1),'fx',round(FXE[e],1),'unexplained',round(B1[e]-B0[e]-s-FXE[e],1))
