import json,os
A='/tmp/stk/sc/sim/items';B='/tmp/ebe/sim1/items'
c=json.load(open('/tmp/ebe/changeset.json'))
V={'adj-bud27-ilt-vat-w50':1,'ic-nos27-htl-kgp-w50':3,'ic-nos27-htl-onc-w50':3,'w50-tax-17':1,'w50-tax-ilt-au-ct27':1}
def ver(i):
    if i in V: return V[i]
    p=i.split('-');e=p[2];case=p[-2];w='-'.join(p[3:6])
    if e=='onc' or e=='smo': return 1
    if e=='bob': return 2 if case=='down' else 1
    if e=='ilt': return 1 if (w=='2026-12-28' and case!='down') else 2
    if e=='kgp':
        if case=='bleed': return 1
        return 1 if w in('2026-12-28','2027-01-25','2027-04-26','2027-07-26') else 2
    raise Exception(i)
def diff(o,n):
    d={}
    for k in set(o)|set(n):
        if k not in n: d[k]={'__delete__':True}
        elif k not in o: d[k]=n[k]
        elif o[k]!=n[k]:
            if isinstance(o[k],dict) and isinstance(n[k],dict): d[k]=diff(o[k],n[k])
            else: d[k]=n[k]
    return d
ops=[]
for f in c['new']:
    n=json.load(open(B+'/'+f));ops.append({'op':'set','path':'items/'+n['id'],'data':n})
for f in c['changed']:
    o=json.load(open(A+'/'+f));n=json.load(open(B+'/'+f))
    d=diff(o,n)
    if set(d)<= {'note'}: continue
    ops.append({'op':'update','path':'items/'+n['id'],'ifVersion':ver(n['id']),'data':d})
import glob,os
for f in glob.glob('ops_*.json'): os.remove(f)
ops=ops[7:]  # first 7 already loaded
for i in range(0,len(ops),50):
    json.dump(ops[i:i+50],open(f'ops_{i//50}.json','w'),separators=(',',':'))
print(len(ops),[os.path.getsize(f'ops_{i//50}.json') for i in range(0,len(ops),50)])
