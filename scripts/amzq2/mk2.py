import json,sys
F=float(sys.argv[1]); I='/tmp/amzq2/sim/items/'
v=json.load(open('/tmp/w13/f_.json'))['harvest_budget'];W=v['W']
Q1=[w for w in W if '2027-01'<=w<'2027-04'];Q2=[w for w in W if '2027-04'<=w<'2027-07']
R26={'onc':3337/2825,'kgp':2463/2285,'bob':1074/1020}
TOP={'onc':.35,'kgp':.67,'bob':.65}
out={}
for e in ['onc','kgp','bob']:
  E=e.upper();c=v['ent'][E]['cats']
  base=json.load(open(I+f'adj-dn27-{e}-amz25-cobros-w51.json'))
  els={s['el'] for s in base['split']}
  L=[x for x in v['ent'][E]['lines']['cobros'] if x[0] in els]
  q1=sum(x[1][W.index(w)] for x in L for w in Q1);q2=sum(x[1][W.index(w)] for x in L for w in Q2)
  gap=q1*R26[e]*F-q2
  cut=sum(a for s in base['split'] for w,a in s.get('v',{}).items() if w in Q2)
  k=gap/(-cut)
  def mkit(t,kk,label,extra=''):
    b=json.load(open(I+f'adj-dn27-{e}-amz25-{t}-w51.json'))
    sp=[];pay={}
    for s in b['split']:
      vv={w:round(-a*kk,3) for w,a in s.get('v',{}).items() if w in Q2 and abs(a)>0}
      if not vv: continue
      n={x:s[x] for x in s if x!='v'};n['v']=vv;sp.append(n)
      for w,a in vv.items(): pay[w]=round(pay.get(w,0)+a,3)
    it={k2:b[k2] for k2 in ('week','kind','e','sec','ccy','fx','scen','hscen','line','nline') if k2 in b}
    it.update(id=f'adj-q2amz-{e}-{t}-w51',by='Claude',label=label,split=sp,pay=pay,note=f"Joanna 14 Dec ('H1 vendiendo igual que en 2026 y comprando menos y H2 bajamos'; 'vale sí mételo en todos'): Downside Amazon brands, Q2 2027 (Apr–Jun) Amazon collections = Q1 2027 Amazon lines × 2026 bank Q2/Q1 seasonality {R26[e]:.3f} × {F:.0%} (Q1 2027 already ≈ Q1 2026); the −25% stays from July. Spread on the same Amazon lines as the −25% item; PPC/logistics follow sales in the same proportion. {extra}Applies in Downside and in Base/Upside with Nexxus off.")
    json.dump(it,open(I+it['id']+'.json','w'));return round(sum(pay.values()))
  out[e]={'gap':round(gap),'k':round(k,2),
   'cobros':mkit('cobros',k,f'{E} · Q2 2027 Amazon sales at {F:.0%} of Q2 2026 (sold from stock), −25% from July'),
   'mkt':mkit('mkt',k,f'{E} · Q2 2027 PPC follows the higher Amazon sales'),
   'log':mkit('log',k,f'{E} · Q2 2027 logistics follow the higher Amazon sales')}
  # purchases: New POs Apr–Jun only top-20 SKUs
  sp=[];pay={}
  for x in v['ent'][E]['lines']['pos']:
    if x[0] in('New POs - Balance','New POs - Freight & Duty'):
      vv={w:round(-x[1][W.index(w)]*(1-TOP[e]),3) for w in Q2 if abs(x[1][W.index(w)])>0.01}
      if vv:
        cl={'New POs - Balance':'new-pos-balance','New POs - Freight & Duty':'new-pos-freight-duty'}[x[0]]
        sp.append({'el':x[0],'oc':0,'cl':cl,'v':vv})
        for w,a in vv.items(): pay[w]=round(pay.get(w,0)+a,3)
  import datetime as dt
  for x in v['ent'][E]['lines']['pos']:
    if x[0]=='FXPC Drawdown':
      dv={w:round(-x[1][W.index(w)]*(1-TOP[e]),3) for w in Q2 if abs(x[1][W.index(w)])>0.01}
      rv={}
      for w,a in dv.items():
        r=(dt.date.fromisoformat(w)+dt.timedelta(days=84)).isoformat()
        if r in W: rv[r]=round(rv.get(r,0)-a,3)
      if dv:
        sp.append({'el':'FXPC Drawdown','oc':0,'cl':'pos','v':dv});sp.append({'el':'FXPC Repayment','oc':0,'cl':'pos','v':rv})
        for d in (dv,rv):
          for w,a in d.items(): pay[w]=round(pay.get(w,0)+a,3)
  it=dict(id=f'adj-q2amz-{e}-pos-w51',week='2026-12-14',kind='adj',by='Claude',e=E,sec='pos',ccy='USD',fx=1,scen='nosale',hscen='down',line='q2amz',nline='Amazon Q2 2027',label=f'{E} · Apr–Jun 2027 New POs only for the top 20 SKUs ({TOP[e]:.0%} of POs)',split=sp,pay=pay,note=f"Joanna 14 Dec ('comprando menos'; 11 Dec top 20 SKUs = {TOP[e]:.0%} of {E} POs): New POs (balance + freight & duty) in Apr–Jun 2027 cut to the top 20 SKUs share. Flexport (FXPC) drawdowns in Apr–Jun cut by the same share, repaid 12 weeks later. Applies in Downside and in Base/Upside with Nexxus off.")
  json.dump(it,open(I+it['id']+'.json','w'));out[e]['pos']=round(sum(pay.values()))
print(json.dumps(out))
R={'onc':.16,'kgp':.16,'bob':.10}
for e in R:
  p=I+f'adj-q2amz-{e}-mkt-w51.json';d=json.load(open(p));tot=sum(d['pay'].values());f=-R[e]*out[e]['gap']/tot
  for s in d['split']: s['v']={w:round(a*f,3) for w,a in s['v'].items()}
  d['pay']={w:round(a*f,3) for w,a in d['pay'].items()}
  d['note']=d['note'].replace('PPC/logistics follow sales in the same proportion.',f'Logistics follow sales in the same proportion; PPC on the extra sales at {R[e]:.0%} (Downside PPC cap 16% of collections ONC/KGP, BOB ~10%).')
  json.dump(d,open(p,'w'));out[e]['mkt']=round(sum(d['pay'].values()))
print(json.dumps(out))
