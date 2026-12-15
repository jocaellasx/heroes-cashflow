import pickle,datetime,pandas as pd,collections
exec(open('bal.py').read().split("for d in")[0])
t=pd.read_pickle('t51.pkl');t['lc']=pd.to_numeric(t['Amt. (LC)'],errors='coerce').fillna(0);t['Bank']=t.Bank.astype(str).str.strip()
def acc(d):
    out=collections.defaultdict(float)
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        x=r[days.index(d)]
        if isinstance(x,(int,float)): out[(MAPB.get(r[2],r[2]),r[1],r[3])]+=x
    return out
# dedup card charges: same E,Bank,CCY,Nature,amount, dates within 1 day; drop extra negatives not matched by a positive
t=t.sort_values('Date');t['dup']=False
card=t.Master.isin(['Amazon PPC','D2C Marketing','Other Marketing','Software','T&E','Other Opex','Office','Professional'])
for key,g in t[card].groupby(['E','Bank','CCY','Nature']):
    for amt,h in g.groupby(g.lc.abs().round(2)):
        neg=h[h.lc<0];pos=h[h.lc>0]
        # pair negatives: within 1 day pairs
        idx=list(neg.index);used=set()
        for i,a in enumerate(idx):
            if a in used: continue
            for b in idx[i+1:]:
                if b in used: continue
                if abs((neg.Date[b]-neg.Date[a]).days)<=1:
                    used|={a,b}
                    # a pair of identical charges: one is the duplicate unless a positive reversal exists
                    if len(pos):
                        pos=pos.iloc[1:]  # reversal cancels one
                    else:
                        t.loc[b,'dup']=True
                    break
t.to_pickle('t51d.pkl')
print('dups',t.dup.sum(),round(t[t.dup].usd.sum()/1000,1),t[t.dup].groupby(['E','Master']).usd.sum().div(1000).round(1).to_dict())
a0,a1=acc(datetime.datetime(2026,12,7)),acc(datetime.datetime(2026,12,11))
s=t[t.Date>datetime.datetime(2026,12,7)]
for k in sorted(set(a0)|set(a1),key=str):
    ch=a1.get(k,0)-a0.get(k,0);x=s[(s.E==k[0])&(s.Bank==str(k[1]))&(s.CCY==k[2])]
    tx=x.lc.sum();txd=x[~x.dup].lc.sum()
    if abs(ch)>100 or abs(tx)>100: print(k,'bal ch',round(ch),'tx',round(tx),'tx dedup',round(txd),'gap',round(ch-txd))
