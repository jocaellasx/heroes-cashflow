import json
from collections import defaultdict
N=55
def share(v,vb):
  out=[];anyp=False
  for x,y in zip(v,vb):
    if abs(x)<0.5: out.append(-1);continue
    d=x-y
    s=max(0,min(1,abs(d)/abs(x))) if d*x>0 else 0
    p=int(round(s*100));out.append(p);anyp=anyp or p>0
  return out,anyp
res={}
def fxpc_doc(model):
  d=json.load(open(model));F=[x for x in d['sheets'] if x['name']=='FXPC'][0]['cells']
  def cl(i):
    o='';i+=1
    while i: i,r=divmod(i-1,26); o=chr(65+r)+o
    return o
  out={}
  for r,e in [(9,'BOB'),(10,'SMO'),(11,'KGP'),(12,'ONC')]:
    out[e]=[(F.get(cl(2+k)+str(r),{}).get('v') or 0) for k in range(N)]
  return out
def fshare(v,docv):
  return [(-1 if abs(x)<0.5 else int(round(min(1,abs(y)/abs(x))*100)) if x*y>0 else 0) for x,y in zip(v,docv)]
for scen,base,blank in [('sale','out/sale','outb/sale'),('nosale','out/nos','outb/nos')]:
  A=json.load(open(f'{base}/entdetail.json'))['entities'];B=json.load(open(f'{blank}/entdetail.json'))['entities']
  FX=fxpc_doc({'out/sale':'w51_sale_c.json','out/nos':'w51_nos_c.json'}[base])
  ent={}
  for e in A:
    for c,ls in A[e]['lines'].items():
      if c in('ic','one'):continue
      occ=defaultdict(list);seen=defaultdict(int)
      for l in B[e]['lines'].get(c,[]): occ[l['label']].append(l['v'])
      for l in ls:
        o=seen[l['label']];seen[l['label']]+=1
        vb=occ[l['label']].pop(0) if occ[l['label']] else [0]*N
        s,a=share(l['v'],vb)
        if l['label']=='FXPC Repayment' and e in FX: s=fshare(l['v'],FX[e]);a=any(x>0 for x in s)
        if c=='int' or 'raw' in l['label']: a=False
        if a: ent.setdefault(e,{})[f"{c}|{l['label']}|{o}"]=s
  FA=json.load(open(f'{base}/wk50.json'))['forecast'];FB=json.load(open(f'{blank}/wk50.json'))['forecast']
  fc={}
  for sa,sb in zip(FA['sections'],FB['sections']):
    if sa['id'] in('one','fund'):continue
    for la,lb in zip(sa['lines'],sb['lines']):
      s,a=share(la['v'],lb['v'])
      if sa['id']=='int' or 'drawdown' in la['id']:
        continue
      by={}
      bb={k['e']:k['v'] for k in lb.get('by',[])}
      if la['id']=='fxpc-repayment':
        tot=[sum(FX[e][i] for e in FX) for i in range(N)];s=fshare(la['v'],tot);a=True
      for k in la.get('by',[]):
        s2,a2=share(k['v'],bb.get(k['e'],[0]*N))
        if la['id']=='fxpc-repayment' and k['e'] in FX: s2=fshare(k['v'],FX[k['e']]);a2=any(x>0 for x in s2)
        if a2: by[k['e']]=s2
      if a or by: fc.setdefault(sa['id'],{})[la['id']]={'s':s,'by':by}
  res[scen]={'ent':ent,'fc':fc}
doc={'weekId':'2026-12-14','sources':['Open AR (NetSuite open invoices)','Open AP (NetSuite open bills)','Flexport Capital billing summary (FXPC bills)','HSBC loan bonds (Orderwise)'],
 'how':"Share of each cell that comes from actual invoices or bills: her model recalculated with the Open AR, Open AP, FXPC and HSBC sheets emptied; share = |model − emptied| / |model| (0–100, −1 = no amount). Yellow from 50%.",**res,'updatedAt':'2026-12-14'}
json.dump(doc,open('out/src.json','w'),separators=(',',':'))
import os;print(os.path.getsize('out/src.json'),{s:(len(res[s]['ent']),sum(len(v) for v in res[s]['ent'].values()),len(res[s]['fc'])) for s in res})
for s in ['sale']:
  for sec,d in res[s]['fc'].items():
    for lid,x in d.items(): print(sec,lid,x['s'][:13],list(x['by'])[:6])
