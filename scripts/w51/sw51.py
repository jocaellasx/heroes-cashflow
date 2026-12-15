# WK51 sweeps to HTL per case (Joanna 8/10 Dec rules): month-end (plus Nexxus proceeds weeks for ONC/BOB in sale cases),
# only what keeps the entity >= its minimum in every later week, never under 50k, TUT never, no HTL->entity funding.
import json,math,sys,subprocess,shutil,os,glob
W51='/tmp/w51';SIM=f'{W51}/sim51'
DROP_PRE=('ic-mesw-','ic-nx-','ic-swk-','ic-close-','ic-kgp-share-')
its=json.load(open(f'{W51}/s/items51.json'))
keep=[i for i in its if not (i['kind']=='ic' and i['id'].startswith(DROP_PRE))]
dropped=[i['id'] for i in its if i not in keep]
# export pre-sweep paths
D=f'{W51}/bis/nosw';shutil.rmtree(D,ignore_errors=True);shutil.copytree(SIM,D)
for f in glob.glob(f'{D}/items/*.json'):
  if json.load(open(f)).get('week')=='2026-12-14': os.remove(f)
for i in keep: json.dump(i,open(f"{D}/items/{i['id']}.json",'w'))
env=dict(os.environ,NODE_PATH=subprocess.check_output(['npm','root','-g']).decode().strip())
for out,views,lev in (('nosw','sale,upside,harvest','{}'),('noswflx','harvest','{"flexport":true}')):
  subprocess.run(['node','/tmp/stk/fix10/aud4_14.js',D,'p4.html'],cwd='/tmp/stk/sc',env=dict(env,VIEWS=views,LEV=lev,OUT=f'{W51}/bis/{out}.json'),check=True)
A=json.load(open(f'{W51}/bis/nosw.json'));AF=json.load(open(f'{W51}/bis/noswflx.json'))
FX={'ILT':json.load(open(f'{SIM}/weeks/2026-12-14.json'))['fx']['AUD']}
MIN={'ONC':200,'KGP':200,'BOB':200,'SMO':250,'ILT':200};MINSW=50
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me','ILT':'Il Tutto (HAP)'}
CN={'base':'Base','up':'Upside','down':'Downside','downflx':'Downside, Lose Flexport button on'}
proc={}
for i in keep:
  if i['kind']=='exc' and i.get('cat')=='Nexxus proceeds' and i['e'] in ('ONC','BOB') and i.get('pay'):
    c='up' if i['id'].startswith('w51-exc-up') else i.get('hscen')
    proc.setdefault((c,i['e']),set()).update(i['pay'])
COMP={'base':'2027-02-01','up':'2027-01-04'}
new=[];rep=[]
for case,X in (('base',A['sale_budget']),('up',A['upside_budget']),('down',A['harvest_budget']),('downflx',AF['harvest_budget'])):
  W=X['W'];me=[w for k,w in enumerate(W) if (k+1==len(W) or W[k+1][:7]!=w[:7]) and w>='2026-12-21']
  for e,m in MIN.items():
    if case=='downflx' and e=='ILT': continue
    path=X['ent'][e]['eop'];fx=FX.get(e,1.0);ccy='AUD' if e=='ILT' else 'USD'
    end=len(W)
    if e=='KGP' and case in COMP: end=W.index(COMP[case])  # KGP leaves the group at completion
    sw=sorted(set(w for w in me if W.index(w)<end)|proc.get((case,e),set()))
    cum=0;ev={}
    for w in sw:
      k=W.index(w)
      if e=='KGP' and case in COMP and k==end-1:
        lc=round((path[k]-cum-m)/fx,3)
        if lc>0: ev[w]=lc;cum+=lc*fx
        continue
      room=min(path[j] for j in range(k,end))-cum-m
      lc=math.floor(room/fx/10)*10 if room>0 else 0
      if lc*fx>=MINSW: ev[w]=lc;cum+=lc*fx
    if e=='KGP' and case in COMP and W[end-1] not in ev:
      k=end-1;lc=round((path[k]-cum-m)/fx,3)
      if lc>0: ev[W[k]]=lc;cum+=lc*fx
    fin=[path[j]-sum(a*fx for w,a in ev.items() if w<=W[j]) for j in range(end)]
    rep.append((case,e,round(sum(a*fx for a in ev.values())),len(ev),round(min(fin)),W[fin.index(min(fin))]))
    for w,lc in ev.items():
      isclose=e=='KGP' and case in COMP and W.index(w)==end-1
      isproc=w in proc.get((case,e),set())
      sc={'base':('sale','base'),'up':('sale','up'),'down':('nosale','down'),'downflx':('nosale','down')}[case]
      what='final sweep before completion, leaves 200k' if isclose else 'sweep of Nexxus proceeds' if isproc else 'month-end sweep'
      it={"id":f"ic-{'close' if isclose else 'mesw'}-{e.lower()}-{w}-{case}-w51","week":"2026-12-14","kind":"ic","from":e,"to":"HTL","e":e,"ccy":ccy,"fx":fx,"lc":lc,
          "pay":{w:round(lc*fx,3)},"src":"close" if isclose else "mesw","scen":sc[0],"hscen":sc[1],"by":"Claude",
          "label":f"{NM[e]} → HTL {what}, {ccy} {lc:,.0f}k ({CN[case]})",
          "note":"Joanna 8/10 Dec: recalculated per case after every change; keeps the entity at or above its minimum in every later week (SMO 250k, others 200k); no sweep under 50k; TUT never sweeps; no HTL funding. WK51 (14 Dec)."+(" KGP is a share deal: it sends its cash to HTL the week before completion and keeps 200k, which goes with the company." if isclose else "")}
      if case=='down' and e!='ILT': it['leverOff']='flexport'
      if case=='downflx': it['lever']='flexport'
      new.append(it)
json.dump(keep+new,open(f'{W51}/s/items51.json','w'),separators=(',',':'))
for r in rep: print(*r)
print('dropped',len(dropped),'new',len(new))
