# WK51 recon numbers: actual 7-11 Dec (tracker, fixed) vs WK50 forecast week 7 Dec; plus fcfc WK51 vs WK50 13 weeks
import pickle,datetime,pandas as pd,collections,json
exec(open('bal.py').read().split("for d in")[0])
D=datetime.datetime
t=pd.read_pickle('t51c.pkl')
B0,B1=bal(D(2026,12,4)),bal(D(2026,12,11))
def fxeff(a,b):
    out=collections.defaultdict(float)
    for r in bb[5:199]:
        if not r or r[0] is not None or not r[2] or r[3] not in fxd: continue
        x=r[days.index(a)]; x=x if isinstance(x,(int,float)) else 0
        out[MAPB.get(r[2],r[2])]+=x*(fxd[r[3]][b]-fxd[r[3]][a])/1000
    return out
FX1=fxeff(D(2026,12,4),D(2026,12,11))
M2C={'AMZ Collections':'cobros','B2B Collections':'cobros','D2C Collections':'cobros','Expo Collections':'cobros',
 'Existing POs - Balance':'pos','Existing POs - Freight & Duty':'pos','Existing POs - Deposit':'pos','FXPC Repayment':'pos','FXPC Drawdown':'pos','New POs':'pos',
 'Amazon PPC':'mkt','D2C Marketing':'mkt','Other Marketing':'mkt','3PL / Warehousing':'log','Fulfilment':'log',
 'Office':'opex','Other Opex':'opex','Payroll':'opex','Professional':'opex','Software':'opex','software':'opex','T&E':'opex','Insurance':'opex',
 'VAT':'tax','Tax':'tax','Interest':'int','Internal Transfers':'ic','Exceptionals':'one'}
t['M2']=t.M2.astype(str).str.strip().replace({'software':'Software'})
unk=set(t.M2.unique())-set(M2C); assert not unk,unk
t['cat']=t.M2.map(M2C)
RULES=[(None,r'alixpartners','one'),('ILT',r'premiair|crl express|mondiale','log'),('SMO',r'snap inc','mkt'),('SMO',r'afco direct','opex')]
for e,pat,c in RULES:
    m=t.Nature.astype(str).str.lower().str.contains(pat,regex=True)
    if e: m&=(t.E==e)
    t.loc[m,'cat']=c
t['LM']=t.M2
m=t.Nature.astype(str).str.lower().str.contains(r'^flexport, inc',regex=True)&(t.M2!='FXPC Repayment');t.loc[m,'LM']='Closed POs - Freight & Duty (Flexport)'
r1=lambda x:round(float(x),1)
A50=json.load(open('/tmp/w51/a50.json'))['sale_budget'];A51=json.load(open('/tmp/w51/a51.json'))['sale_budget']
ENTS=['HTL','ONC','KGP','BOB','SMO','ILT','TUT']
rec={'entities':{}}
TUTFC=None
for e in ENTS:
    ed=A50['ent'][e];tx=t[t.E==e]
    fcbop=ed['eop'][0]-sum(ed['cats'][c][0] for c in ed['cats'])
    eopact=B1[e]
    if e=='TUT': eopact=json.load(open('/tmp/w51/bal.json'))['F15']/1000  # HSBC not in tracker: ORDERWISE balances (Joanna's choice) + tracker Airwallex
    en={'bop':{'fc':r1(fcbop),'act':r1(B0[e])},'eop':{'fc':[r1(ed['eop'][0])],'act':[r1(eopact)]},'cats':{}}
    cats=set(c for c in ed['cats'] if abs(ed['cats'][c][0])>=0.5)|set(tx.cat.unique())
    for c in sorted(cats):
        fc=[r1(ed['cats'].get(c,[0])[0])]
        fl=collections.OrderedDict()
        for lab,v in ed['lines'].get(c,[]): fl[lab]=fl.get(lab,0)+v[0]
        x=tx[tx.cat==c]
        al=[{'label':k,'v':[r1(g.usd.sum()/1000)]} for k,g in x.groupby('LM') if abs(g.usd.sum())>=500]
        x2=x[~x.Nature.astype(str).str.match(r'^(Buy|Sell|Reserve|Release) [A-Z]{3}$')]
        big=x2.reindex(x2.usd.abs().sort_values(ascending=False).index).head(8)
        txl=[{'d':r.Date.strftime('%d %b'),'w':0,'t':str(r.Nature)[:110],'a':r1(r.usd/1000),'ccy':r.CCY,'lc':round(float(r.lc or 0),0)} for r in big.itertuples() if abs(r.usd)>=1000]
        en['cats'][c]={'fc':fc,'act':[r1(x.usd.sum()/1000)],'fcLines':[{'label':k,'v':[r1(v)]} for k,v in fl.items() if abs(v)>=0.5],'actLines':al,'tx':txl}
    sa=sum(v['act'][0] for v in en['cats'].values())
    en['fx']=[r1(FX1[e])];en['gap']=[r1(en['eop']['act'][0]-en['bop']['act']-sa-FX1[e])]
    rec['entities'][e]=en
rec['periods']=[{'fcIdx':0,'id':'W50','label':'WK50','range':'5–11 Dec','note':'Actuals from the Fri 4 Dec balance to Fri 11 Dec (the WK50 opening already included Mon 7 Dec). TUT HSBC: no transactions in the tracker and no balance on 11 Dec (last 10 Dec); TUT closing = ORDERWISE HSBC balances (file of 10 Dec, Joanna 14 Dec, until the 11 Dec file arrives) + tracker Airwallex; not reconciled'}]
rec['fcPrev']='2026-12-07'
rec['source']={'act':'Heroes Cash Flow Tracker: Bank Transactions (5–11 Dec) and Bank Balances (4 and 11 Dec, tracker daily FX), checked against Airwallex and HSBC statements; known tracker mapping errors corrected (card releases, ONC HSBC EUR filed under HTL)','fc':'WK50 forecast with every dashboard change (week of 7 Dec, Base case)'}
# fcfc: WK51 vs WK50, 13 weeks from 14 Dec
N=13;off=A50['W'].index(A51['W'][0])
fv={'entities':{},'n':N,'from':A51['W'][0],'to':A51['W'][N-1],'label':'WK50','id':'2026-12-07'}
for e in ENTS:
    a,b=A50['ent'][e],A51['ent'][e]
    bnew=b['eop'][0]-sum(b['cats'][c][0] for c in b['cats'])
    en={'open':{'prev':r1(a['eop'][off-1]),'new':r1(bnew)},'close':{'prev':r1(a['eop'][off+N-1]),'new':r1(b['eop'][N-1])},'cats':{}}
    for c in set(a['cats'])|set(b['cats']):
        pa=a['cats'].get(c,[0]*80);pb=b['cats'].get(c,[0]*80)
        pv=sum(pa[off:off+N]);nv=sum(pb[:N])
        L=collections.OrderedDict()
        for lab,v in a['lines'].get(c,[]): L.setdefault(lab,[0,0]);L[lab][0]+=sum(v[off:off+N])
        for lab,v in b['lines'].get(c,[]): L.setdefault(lab,[0,0]);L[lab][1]+=sum(v[:N])
        lines=[{'label':k,'prev':r1(v[0]),'new':r1(v[1])} for k,v in L.items() if abs(v[0])>=0.5 or abs(v[1])>=0.5]
        lines.sort(key=lambda x:-abs(x['new']-x['prev']))
        if abs(pv)>=0.5 or abs(nv)>=0.5: en['cats'][c]={'prev':r1(pv),'new':r1(nv),'lines':lines,'wk':{'prev':[r1(x) for x in pa[off:off+N]],'new':[r1(x) for x in pb[:N]]}}
    fv['entities'][e]=en
rec['fcfc']=fv
json.dump(rec,open('rec51_num.json','w'),ensure_ascii=False,separators=(',',':'))
for e in ENTS:
    en=rec['entities'][e]
    print(f"\n== {e} bop fc {en['bop']['fc']} act {en['bop']['act']} | eop fc {en['eop']['fc'][0]} act {en['eop']['act'][0]} | fx {en['fx'][0]} gap {en['gap'][0]}")
    for c,x in en['cats'].items():
        print(f"  {c:6} fc {x['fc'][0]:8} act {x['act'][0]:8} d {round(x['act'][0]-x['fc'][0]):6}")
        for l in x['fcLines'][:8]: print('     F',l['label'][:45],l['v'][0])
        for l in x['actLines']: print('     A',l['label'][:45],l['v'][0])
        for l in x['tx'][:5]: print('     T',l['d'],l['a'],l['ccy'],l['t'][:70])
print('\nFCFC')
for e,en in fv['entities'].items(): print(e,en['open'],en['close'],{c:(x['prev'],x['new']) for c,x in en['cats'].items()})
