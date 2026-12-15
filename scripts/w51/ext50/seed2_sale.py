import json,re
m=json.load(open('wk50/ext/sale_ext_c.json'));S={s['name']:s for s in m['sheets']}
def ci(col):
    n=0
    for ch in col:n=n*26+ord(ch)-64
    return n
def cn(n):
    s=''
    while n>0:
        n,r=divmod(n-1,26);s=chr(65+r)+s
    return s
def rows_of(sh):
    R={}
    for a,x in S[sh]['cells'].items():
        mm=re.fullmatch(r'([A-Z]+)(\d+)',a);R.setdefault(int(mm.group(2)),{})[mm.group(1)]=x
    return R
def vals(d,c0,fx=1):
    out=[]
    for i in range(56):
        v=d.get(cn(ci(c0)+i),{}).get('v')
        out.append(round(v*fx,3) if isinstance(v,(int,float)) else 0)
    return out
GBP=S['Input']['cells']['C26']['v'];AUD=S['Input']['cells']['C30']['v']
ENTS=[('HTL','HTL',1),('ONC','ONC',1),('KGP','KGP',1),('BOB','BOB',1),('SMO','SMO',1),('ILT','HAP',AUD),('TUT','TUT',GBP)]
SKIP={'TUT':set(range(97,105))}
KEYS={'start cash':'bop','end cash':'eop'}
consol=json.load(open('wk50/ext/sale/wk50.json'))['forecast']['entities']
ent={}
for code,sh,fx in ENTS:
    R=rows_of(sh);groups=[];cur=[];special={}
    for r in sorted(R):
        if r<7 or r in SKIP.get(sh,set()):continue
        d=R[r];lab=None
        for k in ('B','C','A'):
            if k in d and isinstance(d[k].get('v'),str) and d[k]['v'].strip(): lab=d[k]['v'].strip();break
        if not lab or lab in('Delta',): continue
        v=vals(d,'J',fx);b=any(x.get('b') for x in d.values())
        ll=lab.lower()
        if ll in KEYS: special[KEYS[ll]]=v;continue
        if ll.startswith('+/(-)'): continue
        if not b:
            if any(abs(x)>=0.05 for x in v): cur.append({'label':lab,'v':v})
            continue
        groups.append({'label':lab,'v':v,'lines':cur});cur=[]
    ent[code]={'groups':groups,'fx':round(fx,5),'ccy':'GBP' if code=='TUT' else 'AUD' if code=='ILT' else 'USD',**special}
    e=ent[code];c=consol[code]
    print(code,len(groups),'eop diff',round(max(abs(a-b) for a,b in zip(e.get('eop',[0]*56),c['eop'])),2),'bop diff',round(max(abs(a-b) for a,b in zip(e.get('bop',[0]*56),c['bop'])),2))
    print('   ',[g['label'] for g in groups])
json.dump(ent,open('wk50/ext/sale/ent.json','w'))
# exceptionals
R=rows_of('Except.');exc=[]
for r in range(7,49):
    d=R.get(r,{});v=vals(d,'K')
    if not any(abs(x)>=0.05 for x in v):continue
    g=lambda k:(d.get(k,{}).get('v') or '')
    exc.append({'cat':str(g('A')).strip(),'label':str(g('C')).strip(),'e':{'HAP':'ILT','HUS':'SMO'}.get(str(g('D')),str(g('D'))),'v':v})
print(len(exc),[ (x['cat'],x['label'][:30],round(sum(x['v'][:13]))) for x in exc])
R=rows_of('Tax');tax=[]
for r in range(7,70):
    d=R.get(r,{});v=vals(d,'K')
    if not any(abs(x)>=0.05 for x in v):continue
    g=lambda k:(d.get(k,{}).get('v') or '')
    tax.append({'label':str(g('C')).strip(),'tick':g('B')=='✅','e':{'HAP':'ILT','HUS':'SMO'}.get(str(g('D')),str(g('D'))),'v':v})
print(len(tax),[(x['label'][:30],x['e'],x['tick'],round(sum(x['v'][:13]))) for x in tax])
json.dump({'exc':exc,'tax':tax},open('wk50/ext/sale/exctax.json','w'))
