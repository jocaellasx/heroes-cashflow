import json,os,shutil,copy
N=55;W0='2026-12-14'
def tr(o):
    if isinstance(o,list):
        if len(o)==56 and all(isinstance(x,(int,float)) or x is None for x in o): return [tr(x) for x in o[:N]]
        return [tr(x) for x in o]
    if isinstance(o,dict): return {k:tr(v) for k,v in o.items()}
    return o
W=json.load(open('/tmp/w51/out/sale/wk50.json'));W=tr(W);W['weeks']=W['weeks'][:N];W['weekNums']=W['weekNums'][:N]
assert len(W['weeks'])==N and W['weeks'][-1]=='2027-12-27',W['weeks'][-1]
o=json.load(open('/tmp/ffa/sim3/weeks/2026-12-07.json'))
W['base']=json.load(open('/tmp/w51/s/base51.json'))
for k in ('loanEnd','shopifyNote'): W[k]=o[k]
W['fx']=json.load(open('/tmp/w51/fx.json')) if os.path.exists('/tmp/w51/fx.json') else o['fx']
W['cfix']=[]
if False:
 for c in o.get('cfix',[]):
    c=dict(c);c['v']={k:v for k,v in c['v'].items() if W0<=k<='2027-12-27'}
    if c['v']: W['cfix'].append(c)
W['label']='WK51';W['week']=51
ED=tr(json.load(open('/tmp/w51/out/sale/entdetail.json')))
SC=tr(json.load(open('/tmp/w51/out/scen_full.json')))
os_=json.load(open('/tmp/ffa/sim3/scen/2026-12-07.json'))
M=json.load(open('/tmp/w51/s/idmap.json'))
so=copy.deepcopy(os_['saleOnly']);so['prefixes']=[M.get(p,p) for p in so['prefixes']]
SC['saleOnly']=so;SC['how']=os_['how'];SC['updatedAt']='2026-12-14'
# mirror
D='/tmp/w51/sim51'
if os.path.exists(D): shutil.rmtree(D)
shutil.copytree('/tmp/ffa/sim3',D)
for c,doc in (('weeks',W),('entdetail',ED),('scen',SC)):
    json.dump(doc,open(f'{D}/{c}/{W0}.json','w'))
if os.path.exists('/tmp/w51/out/src.json'): shutil.copy('/tmp/w51/out/src.json',f'{D}/src/{W0}.json')
for it in json.load(open('/tmp/w51/s/items51.json')):
    json.dump(it,open(f"{D}/items/{it['id']}.json",'w'))
print('ok',len(W['weeks']),W['weeks'][0],W['weeks'][-1],'cfix',len(W['cfix']),'prefixes',so['prefixes'])
