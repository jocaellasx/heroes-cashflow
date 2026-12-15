import json,re,collections,sys
sys.path.insert(0,'/tmp/q8b');import vis
s=open('/home/user/pub140/index.html').read();i=s.index('EBE27=');EBE=json.loads(s[i+6:s.index(';',i)])
F=json.load(open('/tmp/q11/f_.json'));HER=json.load(open('/tmp/up21/her.json'))
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I);IVAT=re.compile(r'import vat|import gst',re.I)
CASES=[('base','sale_budget','Base (Nexxus off)'),('up','upside_budget','Upside (Nexxus off)'),('down','harvest_budget','Downside')]
TUTTI=('onc-tutti-amz-eu','bob-tutti-amz-us','onc-tutti-ppc-eu','bob-tutti-ppc-us','onc-ic-tut-stock-eu','bob-ic-tut-stock-us')
def S(v,idx):return sum(v[j] for j in idx)
def itemcats(x,idx_w):
  """item 2027 amounts by bridge cat"""
  o=collections.Counter();fx=x.get('fx',1) or 1;sec=x.get('sec')
  sp=[r for r in (x.get('split') or []) if r.get('v')]
  rows=sp if sp else [{'el':x.get('label',''),'v':x.get('pay',{})}]
  for r in rows:
    t=sum(v for w,v in r['v'].items() if w in idx_w)*fx
    if abs(t)<1e-9: continue
    el=r.get('el','')
    if sec=='pos' and FIN.search(el): k='fin'
    elif sec=='pos' and IVAT.search(el): k='tax'
    else: k={'cobros':'rev','pos':'stk','log':'log','mkt':'mkt','opex':'ovh','oth':'ovh','tax':'tax','int':'int','one':'exc','fund':'fund'}.get(sec,'ovh')
    o[k]+=t
  return o
def entcats(b,e,idx):
  c=b['ent'][e]['cats'];L=b['ent'][e]['lines']
  fin=iv=0
  for l,v in L.get('pos',[]):
    if FIN.search(l): fin+=S(v,idx)
    elif IVAT.search(l): iv+=S(v,idx)
  g=lambda k:S(c[k],idx) if k in c else 0
  return {'rev':g('cobros'),'stk':g('pos')-fin-iv,'fin':fin,'log':g('log'),'mkt':g('mkt'),'ovh':g('opex')+g('oth'),'tax':g('tax')+iv,'int':g('int'),'exc':g('one'),'ic':g('ic'),'fund':g('fund')}
OUT={}
for ck,key,lab in CASES:
  b=F[key];W=b['W']
  idx=[j for j,w in enumerate(W) if '2027-01-01'<=w<='2027-12-31'];iw={W[j] for j in idx}
  R={}
  # ---- budget entities
  for e in ['TUT','ILT','SMO','HTL']:
    B={k:sum(v) for k,v in EBE[e].items()};eb=sum(B.values())
    m=entcats(b,e,idx);eop=b['ent'][e]['eop'];start=eop[idx[0]-1];end=eop[idx[-1]]
    its=[]
    for x in vis.ITEMS:
      if x.get('e')!=e or x.get('kind')=='ic' or not vis.vis_case(x,ck): continue
      o=itemcats(x,iw)
      if any(abs(v)>=0.5 for v in o.values()):
        its.append({'id':x['id'],'label':x.get('label',''),'case':not(x.get('scen','both') in('both',None) and not x.get('hscen')),'kind':x.get('kind'),'c':dict(o)})
    # legal entity / intercompany adjustments vs her model (budget by entity: Tutti AU in ILT, iL Tutto UK in TUT, Tutti Amazon EU/US in Onco/Boba)
    LE={'adj-tut-ic-ilt-tutau-cost-w51','adj-tut-ic-ilt-stock-w51','adj-tut-no-au-stock-w51','adj-tut-ic-bob-stock-us-w51','adj-tut-ic-onc-stock-eu-w51','adj-ilt-ic-ilt-stock-rec-w51','adj-ilt-ic-tut-stock-w51'}
    le=collections.Counter()
    for x in vis.ITEMS:
      if x['id'] in LE and x.get('e')==e and vis.vis(x,ck):
        for k,v in itemcats(x,iw).items(): le[k]+=v
    vatc=sum(S(v,idx) for l,v in b['ent'][e]['lines'].get('cobros',[]) if re.search(r'VAT|GST',l))
    opl=sorted([(l,S(v,idx)) for l,v in b['ent'][e]['lines'].get('opex',[])],key=lambda t:t[1])
    CUT=re.compile(r'q1dec5|h1dec5|growthcut')
    cuts=[(x['label'],itemcats(x,iw).get('rev',0)) for x in vis.ITEMS if x.get('e')==e and CUT.search(x['id']) and vis.vis(x,ck)]
    R[e]={'B':B,'eb':eb,'m':m,'start':start,'end':end,'items':its,'le':dict(le),'vatc':vatc,'opl':opl,'cuts':cuts}
  # ---- Amazon entities vs her file (28 Dec 26 - 27 Dec 27)
  idx2=[j for j,w in enumerate(W) if w>='2026-12-28'];iw2={W[j] for j in idx2}
  for e in ['ONC','KGP','BOB']:
    h={k:sum(v.values()) for k,v in HER[e].items()}
    m=entcats(b,e,idx2);L=b['ent'][e]['lines']
    fx_old_rep=fx_draw=fx_rep=0
    tut=collections.Counter();fac=collections.Counter()
    for x in vis.ITEMS:
      if x.get('e')!=e or not vis.vis(x,'down'): continue
      if x.get('line') in TUTTI:
        for k,v in itemcats(x,iw2).items(): tut[k]+=v
      if x.get('line')=='fxfrt':
        for r in x['split']:
          fac[r['el']]+=sum(v for w,v in r['v'].items() if w in iw2)
    fxl={l:S(v,idx2) for l,v in L['pos'] if l.startswith('FXPC')}
    eop=b['ent'][e]['eop'];start=eop[idx2[0]-1];end=eop[idx2[-1]]
    R[e]={'her':h,'m':m,'tut':dict(tut),'fac':dict(fac),'fxl':fxl,'start':start,'end':end}
  R['_grp']={'start':b['eop'][idx[0]-1],'end':b['eop'][idx[-1]],'ents':{e:(b['ent'][e]['eop'][idx[0]-1],b['ent'][e]['eop'][idx[-1]]) for e in b['ent']}}
  OUT[ck]=R
json.dump(OUT,open('/tmp/q8b/br.json','w'),indent=0)
for ck in OUT:
  for e in ['TUT','ILT','SMO','HTL']:
    r=OUT[ck][e];m=r['m'];print(ck,e,'EBITDA bud',round(r['eb']),'cash ops',round(m['rev']+m['stk']+m['log']+m['mkt']+m['ovh']),'tax',round(m['tax']),'fin',round(m['fin']),'ic',round(m['ic']),'chg',round(r['end']-r['start']),'sum',round(sum(m.values())),'items',len(r['items']),'le',{k:round(v) for k,v in r['le'].items()})
  for e in ['ONC','KGP','BOB']:
    r=OUT[ck][e];print(ck,e,'her',round(sum(r['her'].values())),'tut',{k:round(v) for k,v in r['tut'].items()},'fac',{k:round(v) for k,v in r['fac'].items()},'fxl',{k:round(v) for k,v in r['fxl'].items()},'m',{k:round(v) for k,v in r['m'].items()},'chg',round(r['end']-r['start']))
# group, same 2027 window for all entities
for ck,key,lab in CASES:
  b=F[key];W=b['W'];idx=[j for j,w in enumerate(W) if '2027-01-01'<=w<='2027-12-31']
  G={}
  for e in b['ent']:
    m=entcats(b,e,idx);eop=b['ent'][e]['eop'];G[e]={'m':m,'start':eop[idx[0]-1],'end':eop[idx[-1]]}
  OUT[ck]['_G']=G;OUT[ck]['_G_tot']=(b['eop'][idx[0]-1],b['eop'][idx[-1]])
json.dump(OUT,open('/tmp/q8b/br.json','w'),indent=0)
for ck in OUT:
  G=OUT[ck]['_G'];print(ck,'IC sum',round(sum(g['m']['ic'] for g in G.values()),1),'ent end sum',round(sum(g['end'] for g in G.values())),'grp',[round(x) for x in OUT[ck]['_G_tot']])
