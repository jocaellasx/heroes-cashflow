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
  FY26={'TUT':4026.2,'ILT':1863.6,'SMO':1426.6,'HTL':-5040.5};BRB={'TUT':6351.4,'ILT':2309.5,'SMO':2496.7,'HTL':-2843.7};GBP=1.31
  hdr(ws,r,[ENTN[e] for e in E]+['Total'],'1 · Budget EBITDA 2027 → assumptions of this case → EBITDA of this case → cash, 4 Jan–27 Dec 2027');r+=1
  row(ws,r,'Budget EBITDA 2027 (FY27 budget by legal entity; HTL = HTL Lite)',[R[e]['eb'] for e in E],'b');r0=r;r+=1
  cr={e:(-R[e]['B']['cogs']/R[e]['B']['rev'] if R[e]['B']['rev'] else 0) for e in E}
  Bs=D['base']
  # revenue assumptions
  revA={}
  for e in E:
    base_cuts=sum(v for _,v in Bs[e]['cuts']) if e in Bs and 'cuts' in Bs[e] else 0
    revA[e]=(R[e]['m']['rev']-Bs[e]['m']['rev'])+base_cuts
  # list explicit cut lines
  labs=[]
  for e in E:
    for l,v in R[e].get('cuts',[]):
      if abs(v)>=0.5: labs.append((e,l,v))
  for e,l,v in labs:
    row(ws,r,'Sales assumption: '+l.split(' · ',1)[-1]+f' (at {1-cr[e]:.0%} margin after cost of sales)',[v*(1-cr[x]) if x==e else 0 for x in E],'i');r+=1
  if ck!='base':
    oth=[ (revA[e]-sum(v for _,v in R[e].get('cuts',[])))*(1-cr[e]) for e in E]
    row(ws,r,f'Sales assumption: {cl.split(" (")[0]} vs Base (Downside: Tutti, Il Tutto, Snuggle Me at their 2026 cash level), at budget margin after cost of sales',oth,'i');r+=1
  for k,t in [('log','Logistics'),('mkt','Marketing'),('ovh','Overheads')]:
    vb=[Bs[e]['m'][k]-R[e]['B'][BK[k]] for e in E]
    row(ws,r,f'{t}: cashflow lines vs budget in the Base'+(' (HTL: kept as today, not HTL Lite)' if k=='ovh' else ''),vb,'i');r+=1
    if ck!='base':
      row(ws,r,f'{t}: {cl.split(" (")[0]} vs Base',[R[e]['m'][k]-Bs[e]['m'][k] for e in E],'i');r+=1
  ceb=[R[e]['eb']+revA[e]*(1-cr[e])+sum(R[e]['m'][k]-R[e]['B'][BK[k]] for k in ['log','mkt','ovh']) for e in E]
  row(ws,r,f'EBITDA 2027 of this case ({cl})',ceb,'b');r+=1
  f26=[FY26[e]*GBP for e in E];f26e=[FY26[e]*GBP*(R[e]['eb']/(BRB[e]*GBP)) for e in E]
  row(ws,r,'Memo: FY2026 EBITDA reforecast, brand basis (budget file, GBP × 1.31)',f26,'i');r+=1
  row(ws,r,'Memo: FY2026 EBITDA on legal-entity basis (brand × budget entity/brand ratio, approximate)',f26e,'i');r+=1
  row(ws,r,'Memo: EBITDA of this case vs FY2026 (legal-entity basis)',[a-b for a,b in zip(ceb,f26e)],'i');r+=1
  # cash bridge
  crev=[R[e]['B']['rev']+revA[e] for e in E]
  cv=[R[e]['m']['rev']-crev[i] for i,e in enumerate(E)]
  row(ws,r,'Collections vs sales of this case',cv,'s');r+=1
  vt=[R[e]['vatc'] for e in E];le=[R[e]['le'].get('rev',0) for e in E]
  row(ws,r,'of which VAT/GST charged on sales (paid out in the VAT row below)',vt,'i');r+=1
  row(ws,r,'of which legal entity / intercompany: Tutti receives nothing from Il Tutto for Tutti AU (Il Tutto sells it)',le,'i');r+=1
  row(ws,r,'of which AR timing, B2B invoices incl. VAT, Amazon payouts net of fees (Snuggle Me), rebates',[a-b-c for a,b,c in zip(cv,vt,le)],'i');r+=1
  sv=[R[e]['m']['stk']+cr[e]*crev[i] for i,e in enumerate(E)]
  row(ws,r,'Stock: purchases paid vs cost of sales of this case (− = stock build, + = stock release)',sv,'s');r+=1
  ls=[R[e]['le'].get('stk',0) for e in E]
  row(ws,r,'of which legal entity / intercompany stock (Tutti AU, iL Tutto UK, Tutti Amazon EU/US paid by Onco/Boba)',ls,'i');r+=1
  row(ws,r,'of which stock build (−) / release (+)',[a-b for a,b in zip(sv,ls)],'i');r+=1
  ops=[R[e]['m']['rev']+R[e]['m']['stk']+R[e]['m']['log']+R[e]['m']['mkt']+R[e]['m']['ovh'] for e in E]
  row(ws,r,'Operating cash 2027',ops,'b');r+=1
  row(ws,r,'Check: EBITDA of this case + collections + stock − operating cash',[a+b+c-d for a,b,c,d in zip(ceb,cv,sv,ops)],'i');r+=1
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
