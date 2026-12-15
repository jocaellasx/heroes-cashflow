import json,sys
P=sys.argv[1]+'/items/'
def rd(n): return json.load(open(P+n+'.json'))
def wr(d): json.dump(d,open(P+d['id']+'.json','w'),indent=1)
T=9250.0; HB=round(T*0.10,3); rem=T-HB-3000
p2=round(rem/2,3); p3=round(T-HB-3000-p2,3)
nxt={"hbW":"2027-12-27","inst":{"amt":0,"every":3,"n":0,"w1":""},"pays":[{"amt":3000,"w":"2027-01-11"},{"amt":p2,"w":"2027-02-01"},{"amt":p3,"w":"2027-02-22"}],"total":T}
pr={'ONC':('w50-exc-20','w50-exc-21'),'BOB':('w50-exc-22','w50-exc-23'),'KGP':('w50-exc-24','w50-exc-25')}
out={}
for E,(a,b) in pr.items():
  x=rd(a); sh=x['nxt']['shares'][E]
  n=dict(nxt,role='sched',shares=x['nxt']['shares']); x['nxt']=n
  x['pay']={'2027-01-11':round(3000*sh,3),'2027-02-01':round(p2*sh,3),'2027-02-22':round(p3*sh,3)}
  x['label']=x['label'].split(':')[0]+': 3 payments'
  wr(x)
  y=rd(b); y['nxt']=dict(nxt,role='hold',shares=x['nxt']['shares']); y['pay']={'2027-12-27':round(HB*sh,3)}
  y['label']=y['label'].replace('/ not yet scheduled','(10%), Dec 2027') if '/ not yet' in y['label'] else y['label']
  wr(y); out[E]=(x['pay'],y['pay'])
print(p2,p3,HB,json.dumps(out))
# zero proceeds-dependent sweeps
import glob,os
for f in glob.glob(P+'ic-swk-*.json')+glob.glob(P+'ic-mesw-*-2027-02-22-sale-w50.json')+glob.glob(P+'ic-close-*.json'):
  d=json.load(open(f)); w=list(d['pay'].keys())[0] if d['pay'] else ''
  if 'swk' in d['id'] and w<'2027-01-11': continue
  d['pay']={}; d['lc']=0; json.dump(d,open(f,'w'),indent=1)
