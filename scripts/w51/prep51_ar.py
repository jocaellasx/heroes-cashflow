# WK50: load Open AR (NetSuite Open Invoices) into model50_in.json, same rules as WK49
import json,csv,re,sys
sys.path.insert(0,'.')
from prep50_lib import *
import datetime
_g0=gweeknum
def gweeknum(d): return _g0(d-datetime.timedelta(days=(d.weekday()+1)%7-1))
m=json.load(open(sys.argv[1]));S={s['name']:s for s in m['sheets']}
C=S['Open AR']['cells']
# previous week: customer -> had 'OTHER' flag; full names (parent : child)
prev={};full=set()
for a,c in C.items():
    col,r=split(a)
    if col=='B' and r>=15 and isinstance(c.get('v'),str):full.add(c['v'])
for r in range(15,40000):
    b=C.get(f'B{r}')
    if b and isinstance(b.get('v'),str):prev[b['v']]=prev.get(b['v'],False) or (C.get(f'R{r}',{}).get('v')=='OTHER')
prevtot=sum(c['v'] for a,c in C.items() if a.startswith('I') and split(a)[1]>=15 and isinstance(c.get('v'),(int,float)))
child={}
for f in full:child.setdefault(f.split(' : ')[-1].strip(),set()).add(f)
NAMEFIX={k:list(v)[0] for k,v in child.items() if len(v)==1 and k not in full}
KEY={'Argos','Asda','Boots','Costco','Dunelm','Halfords','John Lewis','Natural Baby Shower','Next','Robert Dyas','Smyths','Tesco','Wayfair'}
for a in list(C):
    if split(a)[1]>=6:del C[a]
rows=list(csv.reader(open('/mnt/project-files/inputs/wk51/open_ar.csv',encoding='utf-8-sig')))
for i,r in enumerate(rows[:5]):
    if r and r[0].strip():C[f'A{6+i}']={'v':r[0].strip()}
asof=[r[0] for r in rows[:6] if r and r[0].startswith('As of')]
start=[i for i,r in enumerate(rows) if r and r[0].strip().startswith('Account')][0]
GBP_AR=1.30995;n=nf=0;tot=0;newc=[]
for i,r in enumerate(rows[start:]):
    R=12+i
    if i>0 and len(r)>1 and r[1].strip() in NAMEFIX:r[1]=NAMEFIX[r[1].strip()];nf+=1
    for k,x in enumerate(r[:9]):
        v=val(x)
        if v is not None:C[f'{cn(k+1)}{R}']={'v':v}
    if i==0 or len(r)<9:continue
    inv=r[3].strip();cust=r[1].strip()
    if not inv:continue
    g=re.match(r'INV-([A-Z]{3})-',inv)
    J='INTERCO' if cust.upper().startswith('INTCO') else (g.group(1) if g else None)
    if J=='TUX':J='TUT'
    if J is None:continue
    amt=pnum(r[8]) or 0;tot+=amt;G=pdate(r[6])
    v={'J':J,'K':GBP_AR,'L':amt*GBP_AR}
    if G:v.update({'M':gweeknum(G),'N':(G-datetime.timedelta(days=(G.weekday()+1)%7-1)).year,'O':G.month})
    v['P']='yes' if 'Baby Bunting' in cust else 'no'
    v['Q']='yes' if ('Kiddies Kingdom' in cust or 'Baby Kingdom' in cust) else 'no'
    if cust in prev:
        if prev[cust]:v['R']='OTHER'
    else:
        newc.append(cust)
        if not any(k.lower() in cust.lower() for k in KEY):v['R']='OTHER'
    for c,x in v.items():C[f'{c}{R}']={'v':x}
    n+=1
json.dump(m,open(sys.argv[1],"w"))
L=['Open AR '+(asof[0] if asof else '?')+f': {n} invoice rows, amount due {round(tot)} (WK49 {round(prevtot)}), names restored {nf}, new customers {len(set(newc))} {sorted(set(newc))[:8]}']
open(sys.argv[1]+".log","a").write('\n'+'\n'.join(L));print('\n'.join(L))
