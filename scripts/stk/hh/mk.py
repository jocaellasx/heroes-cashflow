import json,re,collections
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
a=json.load(open('/tmp/stk/aud3.json'))['harvest_budget'];W=a['W']
B=json.load(open('/tmp/stk/hh/bleed.json'))
T='2027-04-05'
CL_AMZ={'BOB':r'^(Beco|Boba)$','ONC':r'^(Baby Uma|Bumco|Cherish|Cradle Star|Onco|Trunki|Beco|Event Uplift)'}
def cl(e,cat,lab):
  if cat=='cobros':
    if e=='KGP' or (e in CL_AMZ and re.match(CL_AMZ[e],lab)): return 'amz-collections'
    if re.match(r'^(Collections D2C|\(-\) Returns|Tutti\.com|\(-\) D2C Comm|\(-\) Payment Com|- Returns|- Commissions|D2C Sales|\(-\) Commissions)',lab): return 'd2c-collections'
    return 'b2b-collections'
  if cat=='mkt': return 'marketing-amz' if re.search('PPC',lab,re.I) else ('marketing-other' if lab.startswith('Other') else 'marketing-d2c')
  if cat=='log': return '3pl-warehousing'
  if cat=='tax': return 'vat-sales-tax-corp-tax'
  if cat=='pos':
    for r_,i in [(r'^New POs - Deposit','new-pos-deposit'),(r'^New POs - Balance','new-pos-balance'),(r'^New POs - Freight','new-pos-freight-duty')]:
      if re.match(r_,lab): return i
    return 'other'
TUTTI={'ONC':['adj-onc-tutti-amz-eu-w50','adj-onc-tutti-ppc-eu-w50','adj-onc-ic-tut-stock-eu-w50'],'BOB':['adj-bob-tutti-amz-us-w50','adj-bob-tutti-ppc-us-w50','adj-bob-ic-tut-stock-us-w50'],'KGP':[]}
MAIN={'ONC':('Onco',0),'KGP':('KG Physio',0),'BOB':('Boba',0)}
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'}
LIQW=[w for w in W if '2027-07-01'<=w<'2028']
items=[];rep={}
for E in ['ONC','KGP','BOB']:
  L=a['ent'][E]['lines']
  tut=collections.defaultdict(lambda:[0.0]*56)  # (cat,label,oc)->v
  for iid in TUTTI[E]:
    it=json.load(open(D+iid+'.json'));sp=it['split'][0]
    for wk,x in it['pay'].items(): tut[(it['sec'],sp['el'],sp.get('oc',0))][W.index(wk)]+=x
  def lines(cat):
    occ=collections.Counter();out=[]
    for lab,v in L.get(cat,[]):
      oc=occ[lab];occ[lab]+=1
      own=[v[i]-tut[(cat,lab,oc)][i] for i in range(56)]
      out.append((lab,oc,own))
    return out
  f=B[E]['f']
  parts=collections.defaultdict(dict)  # cat -> {(lab,oc):{w:delta}}
  old_own=[0.0]*56;new_own=[0.0]*56
  for lab,oc,own in lines('cobros'):
    for i,w in enumerate(W):
      if w<T: continue
      fm=f[w[:7]];old_own[i]+=own[i];new_own[i]+=own[i]*fm
      dlt=own[i]*(fm-1)
      if abs(dlt)>1e-4: parts['cobros'].setdefault((lab,oc),{})[w]=dlt
  liq=B[E]['liq_usd']
  for w in LIQW:
    k=MAIN[E];parts['cobros'].setdefault(k,{});parts['cobros'][k][w]=parts['cobros'][k].get(w,0)+liq/len(LIQW)
  r=[(new_own[i]/old_own[i] if old_own[i] else 1) for i in range(56)]
  # marketing: 15% of new own collections (excl. liquidation)
  ml=lines('mkt')
  for i,w in enumerate(W):
    if w<T: continue
    cur=sum(own[i] for _,_,own in ml);tgt=-0.15*new_own[i]
    tot_abs=sum(abs(own[i]) for _,_,own in ml)
    for lab,oc,own in ml:
      sh=(abs(own[i])/tot_abs) if tot_abs else (1 if (lab,oc)==(ml[0][0],ml[0][1]) else 0)
      dlt=tgt*sh-own[i]
      if abs(dlt)>1e-4: parts['mkt'].setdefault((lab,oc),{})[w]=dlt
  for cat in ('log','tax'):
    for lab,oc,own in lines(cat):
      for i,w in enumerate(W):
        if w<T: continue
        dlt=own[i]*(r[i]-1)
        if abs(dlt)>1e-4: parts[cat].setdefault((lab,oc),{})[w]=dlt
  ll=lines('log')
  if ll:
    k=(ll[-1][0],ll[-1][1])
    for w in LIQW: parts['log'].setdefault(k,{});parts['log'][k][w]=parts['log'][k].get(w,0)-0.10*liq/len(LIQW)
  for lab,oc,own in lines('pos'):
    cut=None
    if lab.startswith('New POs - Deposit'): cut=T
    elif lab.startswith('New POs - Balance'): cut='2027-05-31'
    elif lab.startswith('New POs - Freight'): cut='2027-06-28'
    if not cut: continue
    for i,w in enumerate(W):
      if w>=cut and abs(own[i])>1e-4: parts['pos'].setdefault((lab,oc),{})[w]=-own[i]
  WHY={'cobros':"collections from April follow the sell-down of the stock on hand (NetSuite stock ledger 31 Oct 2026, own brands only, Tutti/SMO excluded): each SKU sells at 80% of its last-14-months pace until it runs out; stock with >12 months cover is cleared from July at 25% of cost (cash spread Jul–Dec, on the main Amazon line); dead stock (no sales since May 2026) is not sold. Tutti on Amazon is not touched.",
       'mkt':"marketing (PPC and D2C) from April = 15% of the brand's own collections, spread over the lines in proportion; Tutti PPC not touched.",
       'log':"logistics from April move with the brand's own collections; plus clearance/removal costs = 10% of the clearance proceeds, Jul–Dec.",
       'tax':"VAT from April moves with the brand's own collections.",
       'pos':"no new purchases after Q1: New POs deposits stop from April, balances of Q1 orders paid to May, freight & duty to June; POs already placed (Live POs) paid as planned; Tutti stock for Amazon keeps being bought."}
  rep[E]={}
  for cat,ps in parts.items():
    pay=collections.defaultdict(float);split=[]
    for (lab,oc),v in ps.items():
      v={w:round(x,3) for w,x in v.items() if abs(x)>=0.0005}
      if not v: continue
      split.append({'cl':cl(E,cat,lab),'el':lab,'oc':oc,'v':v})
      for w,x in v.items(): pay[w]+=x
    pay={w:round(pay[w],3) for w in sorted(pay)}
    iid=f'adj-hh-{E.lower()}-{cat}-w50'
    it={'id':iid,'week':'2026-12-07','kind':'adj','by':'Claude','e':E,'sec':cat,'ccy':'USD','fx':1,'scen':'nosale','hscen':'harvest',
        'line':f'hh-{E.lower()}-{cat}','nline':'Hold & harvest','label':f'{NM[E]} · Hold & harvest: '+{'cobros':'collections sell down the stock','mkt':'marketing cut to 15% of collections','log':'logistics follow volumes + clearance costs','tax':'VAT follows collections','pos':'no new purchases after Q1'}[cat],
        'note':"Joanna 9 Dec, Hold & harvest view only (no Nexxus sale, Amazon brands kept but not re-stocked): "+WHY[cat]+" Redo each roll-forward.",'pay':pay,'split':split}
    items.append(it);json.dump(it,open(D+iid+'.json','w'))
    rep[E][cat]=(round(sum(v for w,v in pay.items() if w<'2027-07-01')),round(sum(v for w,v in pay.items() if w>='2027-07-01')),round(sum(pay.values())))
  print(E,rep[E])
json.dump(items,open('/tmp/stk/hh/items.json','w'))
