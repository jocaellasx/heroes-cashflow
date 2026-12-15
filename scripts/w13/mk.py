import json,os,shutil,datetime as dt,collections
SRC='/tmp/w51/sim51'; DST='/tmp/w13/sim'
if os.path.exists(DST): shutil.rmtree(DST)
shutil.copytree(SRC,DST)
I=DST+'/items/'
WIN=lambda k:'2026-12-14'<=k<='2027-03-01'
def plus(k,d): return (dt.date.fromisoformat(k)+dt.timedelta(days=d)).isoformat()
NOTE13=" | 14 Dec (Joanna 'las 13 semanas deberían ser actuals casi en cuanto a POs'): weeks 14 Dec 2026–7 Mar 2027 = placed POs only; this item's purchases in those weeks removed%s (kept under disabled.w13); from 8 Mar unchanged."
STRIP="""bob-ic-tut-stock-us bud27-smo-stock dn27-bob-stockneed dn27-ilt-q1asbase dn27-ilt-stock dn27-kgp-stockneed dn27-smo-q1asbase dn27-smo-stock dn27-smo-stockneed dn27-tut-margin dn27-tut-stock livenet-kgp-down livenet-onc-base livenet-onc-down livenet-onc-up nos27-bob-newpos nos27-kgp-newpos nos27-onc-newpos nxdate-bob-pos-base nxdate-onc-pos-base onc-ic-tut-stock-eu smo-stockneed-nodown tut-ic-bob-stock-us tut-ic-onc-stock-eu tut-margin-nodown tut-newpos-2027 tut-no-au-stock tut-q1-pos""".split()
changed={}
def recompute(it,oldpay):
  sp=it['split']; ks=set(oldpay)|{k for s in sp for k in s.get('v',{})}
  np={k:round(sum(s.get('v',{}).get(k,0) for s in sp),6) for k in ks}
  np={k:v for k,v in np.items() if abs(v)>1e-9}
  if 'lcpay' in it:
    r=[it['lcpay'][k]/oldpay[k] for k in oldpay if abs(oldpay[k])>1 and k in it['lcpay']]; r=r[0] if r else 1
    it['lcpay']={k:round(v*r,6) for k,v in np.items()}
  it['pay']=np
for s in STRIP:
  f=I+'adj-'+s+'-w51.json'; it=json.load(open(f)); old=dict(it['pay'])
  rem=collections.defaultdict(dict); hasbond=False
  draws={}
  if not any('v' in sp for sp in it['split']):
    rem={'pay':{k:it['pay'].pop(k) for k in [k for k in it['pay'] if WIN(k)]}}
    if 'lcpay' in it: rem['lcpay']={k:it['lcpay'].pop(k) for k in [k for k in it['lcpay'] if WIN(k)]}
    it.setdefault('disabled',{})['w13']=rem; it['note']=(it.get('note') or '')+NOTE13%''
    changed[it['id']]=it; json.dump(it,open(f,'w')); continue
  for sp in it['split']:
    if sp['el']=='HSBC Loan Bond Draw-Down': draws={k:v for k,v in sp.get('v',{}).items() if WIN(k)}
  for sp in it['split']:
    v=sp.get('v')
    if v is None: raise SystemExit('no v '+s)
    if sp['el']=='HSBC Loan Bond Repayment':
      hasbond=True
      for k,d in draws.items():
        rk=plus(k,70); cur=v.get(rk,0)
        if abs(cur+d)>0.05 and abs(cur)<abs(d)-0.05: print('WARN repay mismatch',s,k,rk,cur,d)
        v[rk]=round(cur+d,6); rem[sp['el']][rk]=-d
        if abs(v[rk])<1e-9: del v[rk]
    else:
      for k in [k for k in v if WIN(k)]:
        rem[sp['el']][k]=v.pop(k)
  recompute(it,old)
  it.setdefault('disabled',{})['w13']=rem
  it['note']=(it.get('note') or '')+NOTE13%(" (with the HSBC loan-bond draw-downs and their repayments 10 weeks later)" if hasbond else "")
  changed[it['id']]=it; json.dump(it,open(f,'w'))
# revert the April move of the iL Tutto UK pair: drop the Q1 amounts entirely (not moved)
APR=["2027-04-05","2027-04-12","2027-04-19","2027-04-26"]
for i in ['adj-tut-ic-ilt-stock-w51','adj-ilt-ic-ilt-stock-rec-w51']:
  f=I+i+'.json'; it=json.load(open(f)); old=dict(it['pay'])
  prev=json.load(open('/tmp/w51/sim51_pre_iltq1/items/'+i+'.json'))
  q1={k:v for k,v in prev['pay'].items() if '2027-01'<=k<'2027-04'}; per=sum(q1.values())/4
  rem={}
  assert not any('v' in sp for sp in it['split'])
  r=(it['lcpay'][APR[0]]/it['pay'][APR[0]]) if 'lcpay' in it else None
  for k in APR:
    it['pay'][k]=round(it['pay'].get(k,0)-per,6); rem[k]=per
    if abs(it['pay'][k])<1e-9: del it['pay'][k]
    if r: 
      it['lcpay'][k]=round(it['lcpay'].get(k,0)-per*r,6)
      if abs(it['lcpay'][k])<1e-9: del it['lcpay'][k]
  it.setdefault('disabled',{})['w13']={'removed_from_april':rem,'q1_original':q1}
  it['note']=it['note']+" | 14 Dec (Joanna 'MAL ESTO… las 13 semanas deberían ser actuals'): the Q1 amount is NOT moved to April any more; it is dropped (the iL Tutto stock Tutti Bambini pays in Q1 is already in its placed NetSuite POs)."
  changed[i]=it; json.dump(it,open(f,'w'))
json.dump(changed,open('/tmp/w13/changed.json','w'))
print('changed',len(changed))
