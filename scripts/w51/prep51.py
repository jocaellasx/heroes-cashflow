# WK51 roll-forward: apply 14 Dec inputs to the WK49 model JSON (toolkit v10). Balances/FX/AR pending.
import json,csv,re,datetime,sys,openpyxl
from collections import Counter
IN='/mnt/project-files/inputs/wk51/'
SRC=sys.argv[1] if len(sys.argv)>1 else '/mnt/project-files/toolkit/model/model_in.json'
OUT=sys.argv[2] if len(sys.argv)>2 else 'model50_in.json'
m=json.load(open(SRC));S={s['name']:s for s in m['sheets']}
PREVC={s['name']:s for s in json.load(open(sys.argv[3]))['sheets']}
LOG=[];log=lambda *a:LOG.append(' '.join(str(x) for x in a))
D=datetime.date;E0=D(1899,12,30)
ser=lambda d:(d-E0).days
W0=D(2026,12,14)
def ci(c):
    n=0
    for ch in c:n=n*26+ord(ch)-64
    return n
def cn(n):
    s=''
    while n>0:n,r=divmod(n-1,26);s=chr(65+r)+s
    return s
def split(a):
    g=re.match(r'([A-Z]+)(\d+)$',a);return g.group(1),int(g.group(2))
def gweeknum0(d):
    j=D(d.year,1,1);wd=(j.weekday()+1)%7
    return ((d.toordinal()-j.toordinal())+wd)//7+1
def wmon(d):  # Monday of d's (Sunday-based) week: 1-2 Jan 2027 -> Mon 28 Dec 2026 (week 53), Joanna 14 Dec
    return d-datetime.timedelta(days=(d.weekday()+1)%7-1)
def gweeknum(d): return gweeknum0(wmon(d))
def pdate(s):
    g=re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})',(s or '').strip())
    return D(int(g.group(3)),int(g.group(2)),int(g.group(1))) if g else None
def pnum(s):
    if s is None:return None
    t=str(s).strip()
    if t=='':return None
    neg=t.startswith('(') and t.endswith(')')
    u=t.strip('()').replace(',','').replace('$','').replace('£','').replace('%','')
    try:v=float(u);return -v if neg else v
    except:return None
def val(s):
    if s is None:return None
    t=str(s).strip()
    if t=='':return None
    if re.fullmatch(r'\(?-?[\d,]*\.?\d+\)?%?',t):
        n=pnum(t)
        if n is not None:return n
    if re.fullmatch(r'\d{1,2}/\d{1,2}/\d{4}( .*)?',t):
        d=pdate(t)
        if d:return ser(d)
    return str(s)
def setv(sh,a,v):
    c=S[sh]['cells'].get(a,{});c={k:x for k,x in c.items() if k not in('f','v')};c['v']=v;S[sh]['cells'][a]=c
def clear_rows(sh,r0,cols=None):
    C=S[sh]['cells']
    for a in list(C):
        c,r=split(a)
        if r>=r0 and (cols is None or c in cols):del C[a]
is_f=lambda c:c is not None and 'f' in c

# Input: week start
setv('Input','C4',ser(W0));log('Input C4 = 14 Dec 2026')
I=S['Input']['cells']
BAL=json.load(open('/tmp/w51/bal.json')) if __import__('os').path.exists('/tmp/w51/bal.json') else None
if BAL:
    for a,v in BAL.items():setv('Input',a,v)
    log('Input balances: Heroes Cash Flow Tracker 11 Dec (USD), total',round(sum(BAL.values())))
else: log('Input balances: NOT UPDATED (tracker pending) - kept WK50')
TFX=json.load(open('/tmp/w51/fx.json')) if __import__('os').path.exists('/tmp/w51/fx.json') else {}
for r in range(26,35):
    k=I[f'B{r}']['v']
    if k in TFX:setv('Input',f'D{r}',TFX[k])
log('Input FX: tracker 11 Dec',TFX if TFX else 'NOT UPDATED (tracker pending)')
FX={I[f'B{r}']['v']:I[f'D{r}']['v'] for r in range(26,35)}
SUBMAP={I[f'B{r}']['v']:I[f'G{r}']['v'] for r in range(54,72) if I.get(f'B{r}') and I.get(f'G{r}') and I[f'B{r}'].get('v')}

# Open AP
FLEX={"FLEXP001 Flexport LLC - GB","FLEXP002 Flexport LLC - CA","FLEXP004 Flexport LLC - NL","FLEXP005 Flexport LLC - US","FLEXP007 Flexport LLC - AU","FLEXP007 Flexport LLC - JP"}
clear_rows('Open AP',5)
rows=list(csv.reader(open(IN+'open_ap.csv',encoding='utf-8-sig')));n=0;unk=Counter()
for r in rows[1:]:
    if not any(x.strip() for x in r):continue
    R=5+n;n+=1
    for k,x in enumerate(r[:17]):
        v=val(x)
        if v is not None:setv('Open AP',f'{cn(k+1)}{R}',v)
    A=r[0].strip();Ed=pdate(r[4]);H=r[7].strip();K=r[10].strip();L=pnum(r[11]) or 0;N=pnum(r[13]) or 0
    Sx=SUBMAP.get(A,'n.a.');U=FX.get(K)
    if U is None:unk[K]+=1;U=0
    if Sx=='n.a.':unk['sub:'+A[-40:]]+=1
    V=N*U
    for c,v in zip('STUVWXYZ',[Sx,L,U,V,gweeknum(Ed) if Ed else None,1 if H in FLEX else 0,FX['GBP'],V/FX['GBP']]):
        if v is not None:setv('Open AP',f'{c}{R}',v)
log('Open AP rows',n,'unmapped',dict(unk))

# HAP unpaid POs
clear_rows('HAP Unpaid POs',4)
rows=list(csv.reader(open(IN+'hap_unpaid.csv',encoding='utf-8-sig')));n=0
for r in rows[1:]:
    if not any(x.strip() for x in r):continue
    R=4+n;n+=1
    for k,x in enumerate(r[:14]):
        v=val(x)
        if v is not None:setv('HAP Unpaid POs',f'{cn(k+1)}{R}',v)
    B=pdate(r[1]);setv('HAP Unpaid POs',f'P{R}',(pnum(r[9]) or 0)*(pnum(r[8]) or 0))
    if B:setv('HAP Unpaid POs',f'Q{R}',gweeknum(B));setv('HAP Unpaid POs',f'R{R}',wmon(B).year)
log('HAP unpaid rows',n)

# FXPC from Flexport billing summary (Invoiced By = Flexport Capital LLC)
ENTOF={'Onco Group Limited':'ONC','KG Physio Ltd':'KGP','HEROES TECHNOLOGY (US) LLC':'HUS','Heroes Technology LLC':'HUS','BOBA INC':'BOB','Boba, Inc. 1':'BOB','TUTTI FRUTTI DIRECT LIMITED':'TUT'}
bills=[]
for x in csv.DictReader(open(IN+'fxpc_billing_summary.csv',encoding='utf-8-sig')):
    if x['Invoiced By']!='Flexport Capital LLC':continue
    due=float(x['Due'] or 0)
    if due==0:continue
    bills.append((ENTOF.get(x['Invoice Recipient'],'?'),D.fromisoformat(x['Due Date']),due))
F=S['FXPC']['cells'];setv('FXPC','C3',ser(W0));setv('FXPC','D3',gweeknum(W0))
ER={'BOB':9,'HUS':10,'KGP':11,'ONC':12}
k=0
while f'{cn(3+k)}7' in F:
    wd=W0+datetime.timedelta(days=7*k);col=cn(3+k)
    setv('FXPC',f'{col}7',ser(wd));setv('FXPC',f'{col}8',gweeknum(wd));tot=0
    for e,r in ER.items():
        s=sum(a for ee,d,a in bills if ee==e and gweeknum(d)==gweeknum(wd) and wmon(d).year==wd.year)
        setv('FXPC',f'{col}{r}',-s/1000);tot+=-s/1000
    setv('FXPC',f'{col}13',tot);k+=1
tot_out=sum(a for *_,a in bills)
setv('FXPC','C14',tot_out/1000)
od=[b for b in bills if b[1]<W0-datetime.timedelta(days=1)]
log('FXPC bills',len(bills),'USD by entity',{e:round(sum(a for ee,d,a in bills if ee==e)) for e in set(b[0] for b in bills)},'total',round(tot_out),
    'overdue (due before 6 Dec, no week column):',len(od),round(sum(a for *_,a in od)),'TUT bills have no row in her FXPC sheet:',round(sum(a for e,d,a in bills if e=='TUT')))
LP=S['Live POs']['cells'];setv('Live POs','C164',round(tot_out/1000,3));log('Live POs C164 FXPC start balance =',round(tot_out/1000,3))

# HSBC loan bonds from ORDERWISE
ow=openpyxl.load_workbook(IN+'orderwise.xlsm',data_only=True,read_only=True)
lb=list(ow['Loan Bonds'].iter_rows(min_row=1,max_row=80,max_col=12,values_only=True))
clear_rows('HSBC',8);n=0;tot=0
for r in lb[4:60]:
    if not r or r[0]!='Trade loan':continue
    R=8+n;n+=1
    for k,v in enumerate(r[:12]):
        if v is None:continue
        if isinstance(v,datetime.datetime):v=ser(v.date())
        setv('HSBC',f'{cn(k+2)}{R}',v)
    dd=r[6].date() if isinstance(r[6],datetime.datetime) else r[6]
    setv('HSBC',f'O{R}',gweeknum(dd));tot+=r[3]
setv('HSBC','C2',tot);log('HSBC loans',n,'outstanding GBP',round(tot,2))
fxb=ow['Daily Cashflow']['B5'].value;log('ORDERWISE Daily Cashflow B5 GBP rate',fxb)

# POs (Live POs paste)
NEED=['A','C','Z','AT','AV','AW','AX','AY','BA','BB','BD','BE','BT','BW','BX','CQ','CW','DC']
L=open(IN+'live_pos_paste.md',encoding='utf-8').read().split('\n')
P=S['POs']['cells'];old_hdr={c:(P.get(f'{c}4') or {}).get('v') for c in NEED}
S['POs']['cells']={};n=0
for i,line in enumerate(L):
    if i<3:continue
    f=line.split('\t')
    if len(f)<100:continue
    R=i+1
    for c in NEED:
        x=f[ci(c)-1];v=val(x) if i>3 else (x if x.strip() else None)
        if v is not None:S['POs']['cells'][f'{c}{R}']={'v':v}
    if i>3 and f[0].strip():n+=1
new_hdr={c:(S['POs']['cells'].get(f'{c}4') or {}).get('v') for c in NEED}
log('POs rows',n,'header changes',[(c,old_hdr[c],new_hdr[c]) for c in NEED if c not in('A','C') and str(old_hdr[c]).strip()!=str(new_hdr[c]).strip()])

# shift hard-coded weekly inputs by 1 week
def tr_formula(f,d):
    return re.sub(r"(?<![A-Za-z!'$])(\$?)([A-Z]{1,3})(\$?\d+)\b",lambda g:g.group(0) if g.group(1) else cn(ci(g.group(2))+d)+g.group(3),f)
def shift_row(sheet,row,first,fill,n=56,sh=1):
    C=S[sheet]['cells'];cols=[cn(ci(first)+k) for k in range(n)];old={c:C.get(f'{c}{row}') for c in cols}
    for k,c in enumerate(cols):
        a=f'{c}{row}'
        if k+sh<n:
            src=old[cols[k+sh]]
            if src is None:C.pop(a,None)
            elif not is_f(src):C[a]=dict(src)
            else:x=dict(src);x['f']=tr_formula(src['f'],-sh);C[a]=x
        else:
            last=old[cols[-1]]
            if fill=='last' and last is not None and not is_f(last):C[a]=dict(last)
            elif fill=='zero':C[a]={'v':0}
    log('shifted',sheet,row,fill)
shift_row('TUT',216,'J','last',n=29)
# WK50 prep bug: the formula shift turned 'Nexxus Deal'!$B$15 into $A$15 on BOB row 11; restore it
for _a,_c in S['BOB']['cells'].items():
    if _c.get('f') and "'Nexxus Deal'!$A$15" in _c['f']: _c['f']=_c['f'].replace("'Nexxus Deal'!$A$15","'Nexxus Deal'!$B$15")
log('BOB row 11: restored Nexxus Deal $B$15 reference (WK50 shift bug)')
for sheet,row,first,fill in [('SMO',134,'J','last'),('SMO',8,'J','formula'),('BOB',11,'J','formula'),
    ('HAP',65,'J','last'),('HAP',66,'J','zero'),('HAP',128,'J','zero'),('HAP',135,'J','zero'),('HAP',140,'J','zero'),('HAP',141,'J','zero'),
    ('SMO',59,'J','zero'),('Live POs',162,'C','last'),('Interest',17,'B','last')]:
    shift_row(sheet,row,first,fill)
# opening balances that roll: Shopify loans take last week's model value of week 2
for sh,a,b in [('HAP','J55','K55'),('SMO','J40','K40')]:
    nv=PREVC[sh]['cells'][b].get('v');log(sh,a,'opening',S[sh]['cells'][a].get('v'),'->',nv);setv(sh,a,nv)
# TUT Targets weekly block: shift 1 column
TT=S['TUT Targets']['cells'];c0,c1=ci('DE'),ci('FH')
rowsT=sorted(set(split(a)[1] for a in TT if c0<=ci(split(a)[0])<=c1))
for r in rowsT:
    old={k:TT.get(f'{cn(k)}{r}') for k in range(c0,c1+2)}
    for k in range(c0,c1+1):
        src=old.get(k+1) if old.get(k+1) is not None else old.get(c1)
        if src is None:TT.pop(f'{cn(k)}{r}',None)
        else:TT[f'{cn(k)}{r}']=dict(src)
for i,k in enumerate(range(c0,c1+1)):
    d=W0+datetime.timedelta(days=7*i);setv('TUT Targets',f'{cn(k)}4',ser(d));setv('TUT Targets',f'{cn(k)}3',gweeknum(d))
log('TUT Targets DE:FH shifted 1 week (first column 14 Dec)')
json.dump(m,open(OUT,'w'));open(OUT+'.log','w').write('\n'.join(LOG));print('\n'.join(LOG))
