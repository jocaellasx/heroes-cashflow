import json,re
m=json.load(open('b51_sale_c.json'));S={s['name']:s for s in m['sheets']}
C=S['Consol. FCF']['cells'];P=S['Compare']['cells']
def ci(col):
    n=0
    for ch in col:n=n*26+ord(ch)-64
    return n
def cn(n):
    s=''
    while n>0:
        n,r=divmod(n-1,26);s=chr(65+r)+s
    return s
COLS=[cn(i) for i in range(ci('D'),ci('BG')+1)]
def row(cells,r,off=0):
    out=[]
    for c in COLS:
        v=cells.get(f'{c}{r+off}',{}).get('v')
        out.append(round(v,3) if isinstance(v,(int,float)) else 0)
    return out
def iso(serial):
    import datetime
    return (datetime.date(1899,12,30)+datetime.timedelta(days=int(serial))).isoformat()
weeks=[iso(C[f'{c}4']['v']) for c in COLS]
wknum=[C[f'{c}5']['v'] for c in COLS]
ES={'AMZ Collections':'Cobros Amazon','D2C Collections':'Cobros D2C','B2B Collections':'Cobros B2B','Expo & Other Collections':'Ferias y otros cobros',
'FXPC Repayment':'Devolución FXPC','FXPC Drawdown':'Disposición FXPC','HSBC Repayment':'Devolución HSBC','HSBC Drawdown':'Disposición HSBC',
'Amazong Lending Repayment':'Devolución Amazon Lending','Shopify Capital Drawdown':'Disposición Shopify Capital','Shopify Capital Repayment':'Devolución Shopify Capital',
'Live POs - Deposit':'POs en curso · depósito','Live POs - Balance':'POs en curso · saldo','Live POs - Freight':'POs en curso · flete','Closed POs - Freight & Duty':'POs cerradas · flete y aranceles',
'Import VAT/GST':'IVA/GST de importación','New POs - Deposit':'POs nuevas · depósito','New POs - Balance':'POs nuevas · saldo','New POs - Freight & Duty':'POs nuevas · flete y aranceles','Other':'Otros',
'Marketing - AMZ':'Marketing Amazon','Marketing - D2C':'Marketing D2C','Marketing - Other':'Otro marketing',
'3PL / Warehousing':'3PL y almacenes','TUT Fulfilment':'Fulfilment Tutti Bambini','ILT Fulfilment':'Fulfilment Il Tutto','SMO Fulfilment':'Fulfilment Snuggle Me',
'Payroll':'Nóminas','Office':'Oficina','Software':'Software','Insurance':'Seguros','Professional':'Servicios profesionales','Other Opex':'Otros gastos',
'Interest':'Intereses','VAT, Sales Tax, Corp. Tax':'IVA, sales tax e impuesto de sociedades','One-offs':'Extraordinarios'}
SECTIONS=[('cobros','Cobros',[7,14,21,28],31),('pos','Inventario, POs y financiación',[34,39,40,41,43,44,45,46,47,48,49,50,51,52,53,54],55),
('mkt','Marketing',[58,65,66],67),('log','Logística y fulfilment',[70,71,72,73],74),('opex','Nóminas y gastos generales',[77,85,93,101,109,117],125),
('int','Intereses',[128],129),('tax','Impuestos',[132],133),('one','Extraordinarios',[139],139)]
def lab(r): return C.get(f'B{r}',{}).get('v')
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def build(cells,off):
    secs=[]
    for sid,slab,rows,tot in SECTIONS:
        lines=[]
        for r in rows:
            L=lab(r);
            if not L: continue
            ln={'id':slug(L),'label':ES.get(L,L),'orig':L,'v':row(cells,r,off)}
            kids=[];rr=r+1
            while isinstance(lab(rr),str) and lab(rr).startswith('- '):
                e=lab(rr)[2:].strip();vals=row(cells,rr,off)
                if any(abs(x)>1e-9 for x in vals): kids.append({'e':'ILT' if e=='HAP' else e,'v':vals})
                rr+=1
            if kids: ln['by']=kids
            lines.append(ln)
        secs.append({'id':sid,'label':slab,'lines':lines,'total':row(cells,tot,off)})
    ent=['ONC','KGP','BOB','SMO','ILT','TUT','HTL']
    flowRows={'ONC':145,'KGP':146,'BOB':147,'SMO':148,'ILT':149,'TUT':150,'HTL':152}
    bopRows={'HTL':155,'KGP':156,'ONC':157,'BOB':158,'SMO':159,'ILT':160,'TUT':161}
    eopRows={'HTL':164,'KGP':165,'ONC':166,'BOB':167,'SMO':168,'ILT':169,'TUT':170}
    return {'sections':secs,'opfcf':row(cells,136,off),'net':row(cells,141,off),'bop':row(cells,162,off),'eop':row(cells,171,off),
      'entities':{e:{'flow':row(cells,flowRows[e],off),'bop':row(cells,bopRows[e],off),'eop':row(cells,eopRows[e],off)} for e in ent}}
cur=build(C,0)
# Compare total rows: entity eop rows in compare are 166..172 (+2) ok; group eop compare 173 = 171+2 ok; bop 164=162+2 ok
nex=[]
for r,l in [(189,'Contraprestación recibida'),(191,'Comisiones y asesores'),(193,'Ahorro nómina Amazon en HTL'),(194,'Caja que se va con KG Physio'),(195,'Neto de la operación')]:
    nex.append({'label':l,'v':row(C,r)})
openRecon=[]
for r in range(230,237):
    openRecon.append({'e':C[f'B{r}']['v'],'prev':round(C[f'D{r}']['v'],3),'real':round(C[f'E{r}']['v'],3)})
doc={'weekStart':weeks[0],'week':wknum[0],'label':f'WK{wknum[0]}','weeks':weeks,'weekNums':wknum,'status':'actual',
  'source':'WK50 model (extended to Dec 2027) recalculated with the WK51 inputs (Open AP, FXPC billing summary, HAP POs, Open AR 14 Dec, Live POs, Orderwise loan bonds 10 Dec, bank balances 11 Dec)','forecast':cur,
  'actuals':None,
  'nexxus':{'rows':nex,'consideration':round(C['D198']['v'],1)},
  'openingBank':{e:round(S['Input']['cells'][a]['v'],3) for e,a in [('HTL','C8'),('ONC','C9'),('KGP','C10'),('BOB','C11'),('SMO','C12'),('ILT','C13'),('TUT','C14')]},
  'openingBankDate':'2026-12-11',
  'updatedAt':'2026-12-14'}
json.dump(doc,open('outb/sale/wk50.json','w'),separators=(',',':'))
import os;print(os.path.getsize('outb/sale/wk50.json'))
print(sum(cur['net'][:13]),cur['eop'][12],cur['bop'][0])
# check bridge: eop13 = bop + sum net13
print([ (s['id'],round(sum(s['total'][:13]),1)) for s in cur['sections']], round(sum(cur['net'][:13]),1))
