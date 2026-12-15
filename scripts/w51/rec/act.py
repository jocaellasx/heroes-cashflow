import pickle,datetime,pandas as pd,collections,json,re
exec(open('bal.py').read().split("for d in")[0])
D=datetime.datetime
t=pd.read_pickle('banktx.pkl');t['Date']=pd.to_datetime(t.Date,errors='coerce')
t=t[(t.Date>D(2026,12,4))&(t.Date<=D(2026,12,11))].copy()
t['usd']=pd.to_numeric(t['Amt. (USD)'],errors='coerce').fillna(0);t['lc']=pd.to_numeric(t['Amt. (LC)'],errors='coerce').fillna(0)
t['E']=t.Entity.map(lambda x:MAPB.get(x,x));t['Master']=t.Master.astype(str).str.strip();t['Bank']=t.Bank.astype(str).str.strip()
fix=[]
# 1) HSBC EUR -100k EUR booked under HTL in the tracker: ONC HSBC EUR -> ONC Airwallex (HSBC statement 11 Dec, ref ONC HSBC TO AW)
m=(t.E=='HTL')&(t.Bank=='HSBC')&(t.CCY=='EUR')
fix.append(('ONC HSBC EUR lines of 11 Dec filed under HTL (EUR -100k to ONC Airwallex + EUR 3k Maman Naturelle) -> ONC',int(m.sum()),round(t[m].usd.sum()/1000,1)));t.loc[m,'E']='ONC'
# 2) Airwallex card authorisation releases filed as AMZ Collections -> marketing (Joanna 14 Dec: check marketing duplicated)
a=pd.read_pickle('/tmp/w51/bank/awx.pkl')
F={'Boba Inc':'BOB','HEROES AUSTRALIA PTY LTD':'ILT','HEROES TECHNOLOGY LTD':'HTL','Heroes Technology US LLC':'SMO','KG PHYSIO LTD':'KGP','ONCO GROUP LIMITED':'ONC','TUTTI FRUTTI DIRECT LIMITED':'TUT','HEROES IBERIA SL.':'HTL'}
a['E']=a.file.map(F);rel=a[a['Financial Transaction Type']=='Issuing Authorisation Release']
cnt=collections.Counter(zip(rel.E,rel['Settlement Currency'],rel['Settlement Amount'].round(2)))
t['M2']=t.Master
for i,r in t[(t.Bank=='AWX')&(t.lc>0)&(t.Master.str.contains('Collections'))].iterrows():
    k=(r.E,r.CCY,round(r.lc,2))
    if cnt[k]>0:
        cnt[k]-=1;t.loc[i,'M2']='Amazon PPC' if r.Master=='AMZ Collections' else 'D2C Marketing'
rc=t[t.M2!=t.Master]
fix.append(('card releases filed as collections -> marketing',len(rc),round(rc.usd.sum()/1000,1)))
print(rc.groupby(['E','Master','M2']).usd.sum().div(1000).round(1).to_dict())
t.to_pickle('t51c.pkl');json.dump(fix,open('fix.json','w'));print(fix)
