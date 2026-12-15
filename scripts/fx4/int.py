import json,datetime as dt,collections
FX=1.2935; R=0.065; FEE=0.03
F=json.load(open('/tmp/tutm/f_.json')); N=json.load(open('/tmp/tutm/f_nexxustrue.json'))
def line(X,v,e,lab):
    E=X[v]['ent'][e]
    for c,L in E['lines'].items():
        for l in L:
            if l[0]==lab: return dict(zip(X[v]['W'],l[1]))
    return {w:0 for w in X[v]['W']}
W=F['sale_budget']['W']
def add(w,n): return (dt.date.fromisoformat(w)+dt.timedelta(weeks=n)).isoformat()
def fee(draw,stop=None):
    o=collections.defaultdict(float)
    for w,x in draw.items():
        if w<'2026-12-14' or x<=0: continue
        r=add(w,12)
        if r>W[-1] or (stop and r>=stop): continue
        o[r]-=FEE*x
    return o
items=[];chk={}
def mk(id,e,scen,hscen,el,v,label,note,nxf=None):
    v={w:round(x,3) for w,x in sorted(v.items()) if abs(x)>=0.0005}
    it={'id':id,'week':'2026-12-14','kind':'adj','by':'Claude','e':e,'sec':'int','line':'interest','ccy':'USD','fx':1,'scen':scen,'hscen':hscen,
        'label':label,'note':note,'split':[{'el':el,'oc':0,'cl':'interest','v':v}],'pay':dict(v)}
    if nxf: it['nxf']=nxf
    items.append(it); chk[id]=round(sum(v.values()),1)
NOTE_FX=("14 Dec (Joanna 'añádeme los intereses bien', 4th reviewer): Flexport Capital fee = 3.0% of each financed amount, charged inside the Capital invoice at maturity "
 "(measured on Oct 26 TUT invoices: FLEX-4045058-9 22,549.77 for 21,894.21; -4024735-7 5,363.10 for 5,205; -4019767-16 5,058.11 for 4,909). Invoices already issued (billing summary) include it; "
 "the model's new drawdowns were repaid at par, so the fee is added in the repayment week (+12 weeks) on every drawdown from 14 Dec, and the entity's flat 3k/month interest line is replaced by it from 4 Jan 2027.")
def rev(X,v,e,el):
    L=line(X,v,e,el); return {w:-x for w,x in L.items() if w>='2027-01-04' and x}
LBL={'ONC':'Interest','KGP':'Interest','BOB':'Interest','SMO':'FXPC Interest'}
ENAME={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me'}
for e in ['ONC','KGP','BOB']:
    d=line(F,'harvest_budget',e,'FXPC Drawdown'); d2=line(F,'sale_budget',e,'FXPC Drawdown')
    assert max(abs(d[w]-d2[w]) for w in W)<0.01, e
    v=fee(d); 
    for w,x in rev(F,'harvest_budget',e,LBL[e]).items(): v[w]=v.get(w,0)+x
    mk(f'adj-int-fxpc-{e.lower()}-down-w51',e,'nosale','down',LBL[e],v,f'{ENAME[e]} · Flexport Capital fee 3% on new drawdowns (replaces flat interest)',NOTE_FX+' Downside, and Base/Upside with the Nexxus button off.')
    for v_,h,stop in [('sale_budget','base','2027-02-01'),('upside_budget','up','2027-01-04')]:
        d=line(N,v_,e,'FXPC Drawdown'); v=fee(d,stop if e=='KGP' else None)
        for w,x in rev(N,v_,e,LBL[e]).items(): v[w]=v.get(w,0)+x
        mk(f'adj-int-fxpc-{e.lower()}-nx-{h}-w51',e,'sale',h,LBL[e],v,f'{ENAME[e]} · Flexport Capital fee 3% on new drawdowns (replaces flat interest), Nexxus on',NOTE_FX+(' Nexxus button on; KG Physio leaves at completion so no fee after it.' if e=='KGP' else ' Nexxus button on.'))
e='SMO'
d=line(F,'harvest_budget',e,'FXPC Drawdown'); v=fee(d)
for w,x in rev(F,'harvest_budget',e,'FXPC Interest').items(): v[w]=v.get(w,0)+x
mk('adj-int-fxpc-smo-down-w51',e,'nosale','down','FXPC Interest',v,'Snuggle Me · Flexport Capital fee 3% on new drawdowns (replaces flat interest)',NOTE_FX+' Downside.')
for v_,h in [('sale_budget','base'),('upside_budget','up')]:
    dn=line(N,v_,e,'FXPC Drawdown'); v=fee(dn)
    for w,x in rev(N,v_,e,'FXPC Interest').items(): v[w]=v.get(w,0)+x
    mk(f'adj-int-fxpc-smo-{h}-w51',e,'sale',h,'FXPC Interest',v,'Snuggle Me · Flexport Capital fee 3% on new drawdowns (replaces flat interest)',NOTE_FX+' Base/Upside (Nexxus on or off).')
    df=line(F,v_,e,'FXPC Drawdown'); dx={w:df[w]-dn[w] for w in W}
    v=fee(dx)
    mk(f'adj-int-fxpc-smo-nxoff-{h}-w51',e,'sale',h,'FXPC Interest',v,'Snuggle Me · Flexport Capital fee 3% on the drawdowns kept with the Nexxus button off',NOTE_FX+' Only the extra drawdowns kept when the Nexxus button is off (nxf keep).',nxf='keep')
# TUT HSBC
NOTE_T=("14 Dec (Joanna 'añádeme los intereses bien', 4th reviewer): HSBC interest is not in NetSuite (TUT HSBC transactions are not booked; 800657 holds only Flexport Capital bills). "
 "ASSUMPTION 6.5% a year (Bank of England base ~3.75% + ~2.75% margin) on the average monthly balance of the import loan bonds (1,204.3k GBP at 14 Dec, Olga's file, plus the model's draw-downs and repayments) "
 "and the HSBC invoice-discounting facility (577.9k GBP owed at 14 Dec, moved by the model's ID line: redraws up, repayments down), charged at each month-end week from Dec 2026. Replace with the real HSBC margin when known.")
for v_,h,sc in [('sale_budget','base','sale'),('upside_budget','up','sale'),('harvest_budget','down','nosale')]:
    dr=line(F,v_,'TUT','HSBC Loan Bond Draw-Down'); rp=line(F,v_,'TUT','HSBC Loan Bond Repayment'); idl=line(F,v_,'TUT','HSBC ID facility · repayment')
    bond=1204.3*FX; idf=(788.9-211.0)*FX; mon=collections.defaultdict(list)
    for w in W:
        if w<'2026-12-14': continue
        bond+=dr[w]+rp[w]
        idf=max(0,idf+idl[w])
        mon[w[:7]].append((w,bond+idf))
    v={}
    for m,L in mon.items():
        avg=sum(x for _,x in L)/len(L); v[L[-1][0]]=-avg*R/12
    mk(f'adj-int-tut-hsbc-{h}-w51','TUT',sc,h,'Interest',v,'Tutti · HSBC interest on loan bonds and invoice-discounting facility (6.5% assumed)',NOTE_T)
json.dump(items,open('int_items.json','w'),indent=1)
for k,x in chk.items(): print(k,x)
