import json,re,collections,sys,openpyxl
sys.path.insert(0,'/tmp/q7b');import vis
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as L
D=json.load(open('br.json'));F=json.load(open('/tmp/q7/f_.json'))
B_=Font(bold=True);H=PatternFill('solid',fgColor='101828');HF=Font(bold=True,color='FFFFFF');SUB=PatternFill('solid',fgColor='F2F4F7');TOT=PatternFill('solid',fgColor='E4E7EC');IT=Font(italic=True,color='475467')
NUM='#,##0;[Red]-#,##0;"–"'
CASES=[('base','sale_budget','Base (Nexxus off)'),('up','upside_budget','Upside (Nexxus off)'),('down','harvest_budget','Downside')]
ENTN={'TUT':'Tutti Bambini','ILT':'Il Tutto (HAP)','SMO':'Snuggle Me (HUS)','HTL':'HTL central','ONC':'Onco','KGP':'KG Physio','BOB':'Boba','HIB':'HIB','HHL':'HHL'}
E=['TUT','ILT','SMO','HTL']
NAMED={'adj-tut-payrun-2027-w51':'Tutti month-end payment run on top of budget overheads (7 Dec)','adj-tut-logistics-26-w51':'Tutti logistics DX/ITD at GBP 45k/week (bank run-rate, 2 Dec)','adj-tut-paye-deel-26-w51':'Tutti PAYE and Deel at bank run-rate (2 Dec)','adj-tut-rebates-ryan-w51':"Tutti B2B rebates paid (Ryan's cashflow; budget revenue is already net)",'w51-tax-ilt-au-ct27':'Il Tutto Australian income tax 2027','w51-tax-ilt-au-ct27-down':'Il Tutto Australian income tax 2027 (Downside)'}
def hdr(ws,r,cols,title):
  ws.cell(r,1,title)
  for j,c in enumerate(cols): ws.cell(r,2+j,c)
  for j in range(len(cols)+1):
    x=ws.cell(r,1+j);x.fill=H;x.font=HF;x.alignment=Alignment(horizontal='center' if j else 'left',wrap_text=True)
def row(ws,r,lab,vals,style=None,tot=True):
  ws.cell(r,1,lab)
  for j,v in enumerate(vals):
    c=ws.cell(r,2+j,v if isinstance(v,str) else round(v,1));c.number_format=NUM
  if tot:
    n=len(vals);c=ws.cell(r,2+n,f'=SUM({L(2)}{r}:{L(1+n)}{r})');c.number_format=NUM
  st={'b':(B_,TOT),'s':(B_,SUB)}.get(style)
  if st:
    for j in range(len(vals)+2): ws.cell(r,1+j).font=st[0];ws.cell(r,1+j).fill=st[1]
  if style=='i':
    ws.cell(r,1).font=IT;ws.cell(r,1).alignment=Alignment(indent=2)
FY26={'TUT':4026.2,'ILT':1863.6,'SMO':1426.6,'HTL':-5040.5};BRB={'TUT':6351.4,'ILT':2309.5,'SMO':2496.7,'HTL':-2843.7}
wb=openpyxl.Workbook();wb.remove(wb.active)
for ck,key,cl in CASES:
  b=F[key];W=b['W'];idx=[j for j,w in enumerate(W) if '2027-01-01'<=w<='2027-12-31'];iw={W[j] for j in idx}
  R=D[ck];Bs=D['base']
  ws=wb.create_sheet(cl.split(' (')[0]);ws.column_dimensions['A'].width=92
  for j in range(2,8): ws.column_dimensions[L(j)].width=15
  ws['A1']=f'Budget EBITDA 2027 → EBITDA of this case → cash · {cl} · USD k';ws['A1'].font=Font(bold=True,size=14)
  ws['A2']='Compared at EBITDA level (not line by line: the budget books Amazon/Shopify commissions in logistics, the cash nets them from payouts; collections and costs carry VAT). 4 Jan–27 Dec 2027. No buttons pressed.';ws['A2'].font=IT
  r=4;hdr(ws,r,[ENTN[e] for e in E]+['Total'],'1 · Tutti, Il Tutto, Snuggle Me, HTL');r+=1
  row(ws,r,'Budget EBITDA 2027 (FY27 budget by legal entity; HTL = HTL Lite)',[R[e]['eb'] for e in E],'b');r+=1
  cr={e:(-R[e]['B']['cogs']/R[e]['B']['rev'] if R[e]['B']['rev'] else 0) for e in E}
  revA={e:(R[e]['m']['rev']-Bs[e]['m']['rev'])+sum(v for _,v in Bs[e]['cuts']) for e in E}
  for e in E:
    for l,v in R[e]['cuts']:
      if abs(v)>=0.5: row(ws,r,'Sales cut: '+l.split(' · ',1)[-1]+f' × {1-cr[e]:.0%} margin after cost of sales',[v*(1-cr[x]) if x==e else 0 for x in E],'i');r+=1
  if ck!='base':
    oth=[(revA[e]-sum(v for _,v in R[e]['cuts']))*(1-cr[e]) for e in E]
    row(ws,r,f'Sales: {cl.split(" (")[0]} vs Base'+(' (Tutti, Il Tutto, Snuggle Me at their 2026 cash level)' if ck=='down' else '')+' × margin after cost of sales',oth,'i');r+=1
    cst=[sum(R[e]['m'][k]-Bs[e]['m'][k] for k in ['log','mkt','ovh']) for e in E]
    row(ws,r,f'Variable costs: {cl.split(" (")[0]} vs Base (fulfilment, marketing)',cst,'i');r+=1
  else: cst=[0]*4
  tgt=[R[e]['eb']+revA[e]*(1-cr[e])+c for e,c in zip(E,cst)]
  row(ws,r,'EBITDA 2027 of this case (budget − cuts)',tgt,'b');r+=1
  f26e=[FY26[e]*1.31*(R[e]['eb']/(BRB[e]*1.31)) for e in E]
  row(ws,r,'Memo: FY2026 EBITDA, legal-entity basis (budget file FY26 reforecast × entity/brand ratio, approx.)',f26e,'i');r+=1
  crev={e:R[e]['B']['rev']+revA[e] for e in E}
  stock=[R[e]['m']['stk']+cr[e]*crev[e] for e in E]
  # named items
  named=collections.defaultdict(lambda:[0]*4)
  for x in vis.ITEMS:
    if x['id'] in NAMED and x.get('e') in E and vis.vis(x,ck):
      t=sum(v for w,v in x['pay'].items() if w in iw)*(x.get('fx',1) or 1);named[NAMED[x['id']]][E.index(x['e'])]+=t
  for l,v in named.items(): row(ws,r,l,v,'i');r+=1
  ntax=[sum(v[i] for l,v in named.items() if 'income tax' in l) for i in range(4)]
  vat=[R[e]['vatc']+R[e]['m']['tax']-ntax[i] for i,e in enumerate(E)]
  UKX=('Export','Smyth','SMYTH','Ireland','Exhibitions','VAT','Returns','Commissions','Comissions','Tutti.com')
  ukv=0;imv=0
  for l,v in b['ent']['TUT']['lines'].get('cobros',[]):
    if not any(k in l for k in UKX): ukv+=sum(v[j] for j in idx)/6
  for l,v in b['ent']['TUT']['lines'].get('pos',[]):
    if 'Import VAT' in l: imv+=sum(v[j] for j in idx)
  stock[0]-=imv;vat[0]+=ukv+imv
  row(ws,r,'Stock: purchases paid vs cost of sales (− build / + release), incl. Tutti AU, iL Tutto UK, Tutti EU/US by entity; Tutti import VAT moved to VAT',stock);r+=1
  row(ws,r,f'VAT/GST net: VAT shown in receipts and costs, VAT inside Tutti UK customer receipts (estimate 1/6 of UK B2B, Amazon UK and indies = {ukv:,.0f}), import VAT, paid to HMRC/ATO',vat,'i');r+=1
  cash=[R[e]['m']['rev']+R[e]['m']['stk']+R[e]['m']['log']+R[e]['m']['mkt']+R[e]['m']['ovh']+R[e]['m']['tax'] for e in E]
  nsum=[sum(v[i] for v in named.values()) for i in range(4)]
  res=[c-t-st-n-v for c,t,st,n,v in zip(cash,tgt,stock,nsum,vat)]
  row(ws,r,'Rest: her sales and cost lines vs budget (sales ex VAT, opex, fulfilment, marketing; HTL = kept as today vs HTL Lite)',res,'s');r+=1
  row(ws,r,'Operating cash 2027 after VAT and taxes',cash,'b');r+=1
  for k,t in [('fin','Financing: HSBC loan bonds / ID, Flexport, Shopify (net)'),('int','Interest paid'),('exc','Exceptionals / one-offs'),('fund','Funding')]:
    row(ws,r,t,[R[e]['m'][k] for e in E]);r+=1
  pre=[c+sum(R[e]['m'][k] for k in ['fin','int','exc','fund']) for c,e in zip(cash,E)]
  row(ws,r,'Cash generated before intercompany',pre,'b');r+=1
  row(ws,r,'Intercompany: month-end sweeps to HTL',[R[e]['m']['ic'] for e in E]);r+=1
  row(ws,r,'Opening cash (week of 28 Dec 2026)',[R[e]['start'] for e in E]);r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[R[e]['end'] for e in E],'b');r+=1
  row(ws,r,'Check',[R[e]['start']+p+R[e]['m']['ic']-R[e]['end'] for p,e in zip(pre,E)],'i');r+=2
  # HTL lines
  hdr(ws,r,['HTL central'],'1b · HTL overheads paid 2027 by line (budget HTL Lite −3,818)');r+=1
  ol=R['HTL']['opl']
  for l,v in ol[:12]: ws.cell(r,1,l);c=ws.cell(r,2,round(v,1));c.number_format=NUM;r+=1
  ws.cell(r,1,'Other lines (incl. Amazon team saving, Payroll – Amazon line)');c=ws.cell(r,2,round(sum(v for _,v in ol[12:]),1));c.number_format=NUM;r+=2
  # Amazon section (same as before)
  A=['ONC','KGP','BOB']
  hdr(ws,r,[ENTN[e] for e in A]+['Total'],"2 · Amazon brands: Joanna's \"Top 20 SKUs weekly cash\" file → cash, 28 Dec 2026–27 Dec 2027");r+=1
  for l in R['ONC']['her']: row(ws,r,'Her file · '+l,[R[e]['her'].get(l,0) for e in A]);r+=1
  row(ws,r,'Her file net cash',[sum(R[e]['her'].values()) for e in A],'b');r+=1
  for k,t in [('rev','Tutti Amazon EU (Onco) / US (Boba) payouts (budget by entity)'),('mkt','Tutti Amazon PPC'),('stk','Tutti stock for Amazon EU/US paid by Onco/Boba')]:
    row(ws,r,t,[R[e]['tut'].get(k,0) for e in A]);r+=1
  fd=[R[e]['fac'].get('FXPC Drawdown',0) for e in A];fr=[R[e]['fac'].get('FXPC Repayment',0) for e in A]
  row(ws,r,'Flexport old stock financing (28 Dec draws, repayments of earlier draws)',[R[e]['m']['fin']-a-b2 for e,a,b2 in zip(A,fd,fr)]);r+=1
  row(ws,r,'Flexport freight facility draws',fd);r+=1
  row(ws,r,'Flexport freight facility repayments (incl. 3%)',fr);r+=1
  for k,t in [('ovh','Entity opex'),('tax','VAT / sales tax'),('int','Interest'),('exc','Exceptionals')]:
    row(ws,r,t,[R[e]['m'][k] for e in A]);r+=1
  pre=[sum(v for k,v in R[e]['m'].items() if k!='ic') for e in A]
  expl=[sum(R[e]['her'].values())+sum(R[e]['tut'].values())+R[e]['m']['fin']+sum(R[e]['m'][k] for k in ['ovh','tax','int','exc','fund']) for e in A]
  row(ws,r,'Other',[p-x for p,x in zip(pre,expl)],'i');r+=1
  row(ws,r,'Cash generated before intercompany',pre,'b');r+=1
  row(ws,r,'Intercompany: sweeps to HTL',[R[e]['m']['ic'] for e in A]);r+=1
  row(ws,r,'Opening cash (week of 21 Dec 2026)',[R[e]['start'] for e in A]);r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[R[e]['end'] for e in A],'b');r+=1
  row(ws,r,'Check',[R[e]['start']+p+R[e]['m']['ic']-R[e]['end'] for p,e in zip(pre,A)],'i');r+=2
  G=R['_G'];GE=[e for e in ['TUT','ILT','SMO','HTL','ONC','KGP','BOB','HIB','HHL'] if e in G]+[e for e in G if e not in ENTN]
  hdr(ws,r,[ENTN.get(e,e) for e in GE]+['Group'],'3 · Group 2027: intercompany nets to zero');r+=1
  row(ws,r,'Opening cash',[G[e]['start'] for e in GE]);r+=1
  row(ws,r,'Cash generated before intercompany',[sum(v for k,v in G[e]['m'].items() if k!='ic') for e in GE]);r+=1
  row(ws,r,'Intercompany',[G[e]['m']['ic'] for e in GE],'s');r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[G[e]['end'] for e in GE],'b');r+=1
  ws.freeze_panes='B4'
p='/mnt/project-files/outputs/wk51/Heroes_bridge_budget_2027_WK51.xlsx';wb.save(p);print(p)
