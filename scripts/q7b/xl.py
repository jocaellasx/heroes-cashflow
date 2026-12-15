import json,openpyxl
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter as L
D=json.load(open('/tmp/q7b/br.json'))
wb=openpyxl.Workbook();wb.remove(wb.active)
B=Font(bold=True);H=PatternFill('solid',fgColor='101828');HF=Font(bold=True,color='FFFFFF');SUB=PatternFill('solid',fgColor='F2F4F7');TOT=PatternFill('solid',fgColor='E4E7EC');IT=Font(italic=True,color='475467')
NUM='#,##0;[Red]-#,##0;"–"'
CASES=[('base','Base (Nexxus off)'),('up','Upside (Nexxus off)'),('down','Downside')]
ENTN={'TUT':'Tutti Bambini','ILT':'Il Tutto (HAP)','SMO':'Snuggle Me (HUS)','HTL':'HTL central','ONC':'Onco','KGP':'KG Physio','BOB':'Boba','HIB':'HIB','HHL':'HHL'}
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
  if style=='b':
    for j in range(len(vals)+2): ws.cell(r,1+j).font=B;ws.cell(r,1+j).fill=TOT
  if style=='s':
    for j in range(len(vals)+2): ws.cell(r,1+j).fill=SUB;ws.cell(r,1+j).font=B
  if style=='i':
    ws.cell(r,1).font=IT;ws.cell(r,1).alignment=Alignment(indent=2)
    for j in range(len(vals)+1): ws.cell(r,2+j).font=IT
CATL=[('rev','Collections vs budget revenue'),('stk','Stock paid vs budget cost of sales'),('log','Logistics paid vs budget'),('mkt','Marketing paid vs budget'),('ovh','Overheads paid vs budget')]
BK={'rev':'rev','stk':'cogs','log':'log','mkt':'mkt','ovh':'ovh'}
DET=wb.create_sheet('Adjustments detail') if False else None
for ck,cl in CASES:
  R=D[ck];ws=wb.create_sheet(cl.split(' (')[0]);ws.column_dimensions['A'].width=78
  for j in range(2,10): ws.column_dimensions[L(j)].width=15
  ws['A1']=f'Bridge to budget 2027 · {cl} · USD k';ws['A1'].font=Font(bold=True,size=14)
  ws['A2']='Cashflow by legal entity (WK51 scratch build with your 15 Dec answers, NOT loaded yet). No buttons pressed. + = cash in, − = cash out.';ws['A2'].font=IT
  E=['TUT','ILT','SMO','HTL'];r=4
  hdr(ws,r,[ENTN[e] for e in E]+['Total'],'1 · FY27 budget entities: budget EBITDA → cash, 4 Jan–27 Dec 2027');r+=1
  for k,t in [('rev','Budget revenue'),('cogs','Budget cost of sales'),('log','Budget logistics'),('mkt','Budget marketing'),('ovh','Budget overheads')]:
    row(ws,r,t,[R[e]['B'][k] for e in E]);r+=1
  row(ws,r,'Budget EBITDA 2027',[R[e]['eb'] for e in E],'b');ebr=r;r+=1
  opstart=r
  for k,t in CATL:
    diff=[R[e]['m'][k]-R[e]['B'][BK[k]] for e in E]
    row(ws,r,t,diff,'s');r+=1
    le=[R[e]['le'].get(k,0) for e in E]
    if any(abs(x)>=0.5 for x in le): row(ws,r,'of which legal entity (budget by entity): Tutti AU bought and sold by Il Tutto, iL Tutto UK stock bought by Tutti, Tutti Amazon EU/US stock paid by Onco/Boba',le,'i');r+=1
    vb=[D['base'][e]['m'][k]-D['base'][e]['le'].get(k,0)-R[e]['B'][BK[k]] for e in E]
    if k=='rev':
      vt=[D['base'][e]['vatc'] for e in E];row(ws,r,'of which VAT/GST charged on sales (VAT lines inside collections; paid out in the VAT row below)',vt,'i');r+=1
      vb=[a-b for a,b in zip(vb,vt)]
      row(ws,r,'of which Base case vs budget: B2B invoices incl. VAT, AR timing, phasing, Base items (Snuggle Me: Amazon payouts are net of Amazon fees, budget revenue is gross)',vb,'i');r+=1
    else:
      row(ws,r,'of which Base case vs budget (timing, phasing, Base items; see Adjustments detail)',vb,'i');r+=1
    if ck!='base':
      vc=[R[e]['m'][k]-D['base'][e]['m'][k] for e in E]
      row(ws,r,f'of which {cl.split(" (")[0]} vs Base (case assumptions, see detail)',vc,'i');r+=1
  ops=[R[e]['eb']+sum(R[e]['m'][k]-R[e]['B'][BK[k]] for k,_ in CATL) for e in E]
  row(ws,r,'Operating cash 2027',ops,'b');r+=1
  for k,t in [('tax','VAT, import VAT and corporate tax paid'),('fin','Financing: HSBC loan bonds / ID, Flexport, Shopify (net)'),('int','Interest paid'),('exc','Exceptionals / one-offs'),('fund','Funding')]:
    row(ws,r,t,[R[e]['m'][k] for e in E]);r+=1
  pre=[o+sum(R[e]['m'][k] for k in ['tax','fin','int','exc','fund']) for o,e in zip(ops,E)]
  row(ws,r,'Cash generated before intercompany',pre,'b');r+=1
  row(ws,r,'Intercompany: month-end sweeps to HTL (HTL: received from all entities)',[R[e]['m']['ic'] for e in E]);r+=1
  row(ws,r,'Cash movement 2027',[p+R[e]['m']['ic'] for p,e in zip(pre,E)],'b');r+=1
  row(ws,r,'Opening cash (week of 28 Dec 2026 close)',[R[e]['start'] for e in E]);r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[R[e]['end'] for e in E],'b');r+=1
  row(ws,r,'Check (opening + movement − closing)',[R[e]['start']+p+R[e]['m']['ic']-R[e]['end'] for p,e in zip(pre,E)],'i');r+=2
  hdr(ws,r,['HTL central','',''],'1b · HTL overheads paid in 2027 by line (budget −3,818: HTL Lite budget; the cash keeps HTL as-is)');r+=1
  ol=R['HTL']['opl'];top=ol[:12];rest=sum(v for _,v in ol[12:])
  for l,v in top:
    ws.cell(r,1,l);c=ws.cell(r,2,round(v,1));c.number_format=NUM;r+=1
  ws.cell(r,1,'Other HTL overhead lines');c=ws.cell(r,2,round(rest,1));c.number_format=NUM;r+=1
  ws.cell(r,1,'HTL overheads paid 2027').font=B;c=ws.cell(r,2,f'=SUM(B{r-len(top)-1}:B{r-1})');c.number_format=NUM;c.font=B;r+=1
  ws.cell(r,1,'Case items in HTL (see detail): Amazon payroll saving kept without the sale, ~5 Amazon people kept, etc.').font=IT;r+=2
  # Amazon
  A=['ONC','KGP','BOB']
  hdr(ws,r,[ENTN[e] for e in A]+['Total'],"2 · Amazon brands: Joanna's \"Top 20 SKUs weekly cash\" file → cash, 28 Dec 2026–27 Dec 2027 (Base/Upside with Nexxus off = Downside)");r+=1
  hl=list(D[ck]['ONC']['her'].keys())
  for l in hl:
    row(ws,r,'Her file · '+l,[D[ck][e]['her'].get(l,0) for e in A]);r+=1
  row(ws,r,'Her file net cash',[sum(D[ck][e]['her'].values()) for e in A],'b');r+=1
  for k,t in [('rev','Tutti Amazon EU (Onco) / US (Boba) collections — legal entity, from Tutti budget'),('mkt','Tutti Amazon PPC'),('stk','Tutti stock for Amazon EU/US paid by Onco/Boba (Tutti buys that much less)')]:
    row(ws,r,t,[D[ck][e]['tut'].get(k,0) for e in A]);r+=1
  fd=[D[ck][e]['fac'].get('FXPC Drawdown',0) for e in A];fr=[D[ck][e]['fac'].get('FXPC Repayment',0) for e in A]
  old=[D[ck][e]['m']['fin']-a-b for e,a,b in zip(A,fd,fr)]
  row(ws,r,'Flexport old stock financing: draws of 28 Dec and repayments of earlier draws',old);r+=1
  row(ws,r,'Flexport freight facility drawdowns (100% of freight & duty, 1.5M limit)',fd);r+=1
  row(ws,r,'Flexport freight facility repayments (+12 weeks, incl. 3% fee)',fr);r+=1
  for k,t in [('ovh','Entity opex (insurance, software, Vouch, etc.)'),('tax','VAT / sales tax (refunds)'),('int','Interest'),('exc','Exceptionals / one-offs')]:
    row(ws,r,t,[D[ck][e]['m'][k] for e in A]);r+=1
  pre=[sum(v for k,v in D[ck][e]['m'].items() if k not in('ic',)) for e in A]
  expl=[sum(D[ck][e]['her'].values())+sum(D[ck][e]['tut'].values())+D[ck][e]['m']['fin']+sum(D[ck][e]['m'][k] for k in ['ovh','tax','int','exc','fund']) for e in A]
  row(ws,r,'Other (category-level amounts not on a line)',[p-x for p,x in zip(pre,expl)],'i');r+=1
  row(ws,r,'Cash generated before intercompany',pre,'b');r+=1
  row(ws,r,'Intercompany: month-end sweeps to HTL',[D[ck][e]['m']['ic'] for e in A]);r+=1
  row(ws,r,'Cash movement',[p+D[ck][e]['m']['ic'] for p,e in zip(pre,A)],'b');r+=1
  row(ws,r,'Opening cash (week of 21 Dec 2026 close)',[D[ck][e]['start'] for e in A]);r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[D[ck][e]['end'] for e in A],'b');r+=1
  row(ws,r,'Check',[D[ck][e]['start']+p+D[ck][e]['m']['ic']-D[ck][e]['end'] for p,e in zip(pre,A)],'i');r+=2
  # Group
  G=R['_G'];GE=[e for e in ['TUT','ILT','SMO','HTL','ONC','KGP','BOB','HIB','HHL'] if e in G]+[e for e in G if e not in['TUT','ILT','SMO','HTL','ONC','KGP','BOB','HIB','HHL']]
  hdr(ws,r,[ENTN.get(e,e) for e in GE]+['Group'],'3 · Group, 4 Jan–27 Dec 2027: intercompany nets to zero');r+=1
  row(ws,r,'Opening cash',[G[e]['start'] for e in GE]);r+=1
  row(ws,r,'Cash generated before intercompany',[sum(v for k,v in G[e]['m'].items() if k!='ic') for e in GE]);r+=1
  row(ws,r,'Intercompany (sweeps to HTL)',[G[e]['m']['ic'] for e in GE],'s');r+=1
  row(ws,r,'Closing cash 27 Dec 2027',[G[e]['end'] for e in GE],'b');r+=1
  ws.freeze_panes='B4'
# detail
ws=wb.create_sheet('Adjustments detail');ws.column_dimensions['A'].width=12;ws.column_dimensions['B'].width=10;ws.column_dimensions['C'].width=110
cats=['rev','stk','log','mkt','ovh','tax','fin','int','exc','fund']
hdr(ws,1,['Entity','Only in this case','Adjustment (dashboard label)','Collections','Stock','Logistics','Marketing','Overheads','Tax','Financing','Interest','Exceptionals','Funding','Total 2027'],'Case')
r=2
for ck,cl in CASES:
  for e in ['TUT','ILT','SMO','HTL']:
    for it in sorted([i for i in D[ck][e]['items'] if i['case']],key=lambda i:-abs(sum(i['c'].values()))):
      vals=[ENTN[e],'yes' if it['case'] else 'no',it['label']]+[it['c'].get(k,0) for k in cats]
      ws.cell(r,1,cl)
      for j,v in enumerate(vals):
        c=ws.cell(r,2+j,v if isinstance(v,str) else round(v,1));c.number_format=NUM
      c=ws.cell(r,2+3+len(cats),f'=SUM({L(5)}{r}:{L(4+len(cats))}{r})');c.number_format=NUM
      r+=1
ws.column_dimensions['D'].width=110;ws.column_dimensions['B'].width=16;ws.column_dimensions['C'].width=10
ws.freeze_panes='E2'
# notes
ws=wb.create_sheet('Notes');ws.column_dimensions['A'].width=150
N=["How to read it (USD k).",
"Section 1: Tutti, Il Tutto, Snuggle Me and HTL against the FY27 budget (dashboard EBE27: revenue, cost of sales, logistics, marketing, overheads by month), 2027 weeks 4 Jan–27 Dec (the week of 27 Dec includes 31 Dec). Each cash line minus its budget line, split into: Tutti Amazon EU/US that the legal entities Onco/Boba collect and pay (TUT budget includes them), VAT charged on sales, the Base case vs budget (B2B invoices incl. VAT, AR/AP timing, phasing, Base items) and, in Upside and Downside, the case vs Base. Budget by entity (Joanna 10 Dec): Tutti AU in Il Tutto, iL Tutto UK in Tutti, Tutti Amazon EU/US in Onco/Boba; the legal-entity row shows the items that move her model to that basis (the Tutti AU stock: Tutti stops buying it from Jan, Il Tutto buys it from May, 185k gap).",
"Sheet 'Adjustments detail' lists the dashboard items that exist only in each case (gross: some of them replace her original lines, so they explain the 'vs Base' rows, not add to them).",
"Then VAT/corporate tax, financing (HSBC loan bonds and ID, Flexport, Shopify), interest, exceptionals, intercompany sweeps to HTL, opening and closing cash. Il Tutto includes Tutti AU (HAP buys and sells it).",
"Section 2: Onco, KG Physio, Boba against Joanna's file 'Amazon brands Top 20 SKUs weekly cash' (28 Dec 2026–27 Dec 2027, all their brands except Tutti), plus what the legal entity has on top: Tutti Amazon EU/US, Flexport (old stock financing still repaid, new freight facility), opex, VAT refunds, interest, sweeps to HTL. Amazon logistics now only her fulfilment line (15 Dec: 'mi fulfillment incluye todo').",
"Section 3: every entity, same 2027 window; intercompany = sweeps to HTL, sums to zero at group.",
"Base and Upside are shown with the Nexxus button OFF (Onco, KG Physio, Boba follow the Downside). With Nexxus ON those three are sold and have no budget to bridge to.",
"Built from the scratch build with your 15 Dec answers (logistics removed, 13-week POs and opening AR as in your file, 28 Dec Flexport draws kept). Not yet loaded in the dashboard."]
for i,t in enumerate(N): ws.cell(i+1,1,t).alignment=Alignment(wrap_text=True)
ws['A1'].font=B
import os;os.makedirs('/mnt/project-files/outputs/wk51/',exist_ok=True)
p='/mnt/project-files/outputs/wk51/Heroes_bridge_budget_2027_WK51.xlsx';wb.save(p);print(p)
