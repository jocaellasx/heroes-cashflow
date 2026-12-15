import json,openpyxl
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as L
D=json.load(open('/tmp/q8b/br.json'));F=json.load(open('/tmp/q11/f_.json'))
BW=openpyxl.load_workbook('/tmp/q8b/bridge.xlsx')
CASES=[('base','sale_budget','Base','Base (Nexxus off)'),('up','upside_budget','Upside','Upside (Nexxus off)'),('down','harvest_budget','Downside','Downside')]
E4=['TUT','ILT','SMO','HTL'];AM=['ONC','KGP','BOB'];ALL=['TUT','ILT','SMO','ONC','KGP','BOB','HTL']
NAME={'TUT':'Tutti Bambini (TUT)','ILT':'Il Tutto (HAP)','SMO':'Snuggle Me (HUS)','ONC':'Onco','KGP':'KG Physio','BOB':'Boba','HTL':'HTL central'}
K={'ONC':.39,'KGP':.435,'BOB':.58};KT=.487
def rows(ws):
  out={}
  for r in ws.iter_rows(values_only=True):
    if r[0] and isinstance(r[1],(int,float)) and r[0] not in out: out[r[0]]=[r[i] or 0 for i in range(1,5)]
  return out
def get(R,pre):
  for k,v in R.items():
    if k.startswith(pre): return v
  return [0]*4
wb=openpyxl.Workbook();wb.remove(wb.active)
H=PatternFill('solid',fgColor='101828');HF=Font(bold=True,color='FFFFFF');B=Font(bold=True);IT=Font(italic=True,color='667085');TOT=PatternFill('solid',fgColor='E4E7EC')
NUM='#,##0;[Red]-#,##0;"–"';summary={}
for ck,key,sh,cl in CASES:
  R=rows(BW[sh]);X=F[key];W=X['W'];ie=W.index('2027-12-27')
  v={k:{e:0.0 for e in ALL} for k in ['bud','adj','eb','wc','ctax','exc','fin','unx','pre','ic','open','close','dash']}
  bud=get(R,'Budget EBITDA');tgt=get(R,'EBITDA 2027 of this case');stk=get(R,'Stock');vat=get(R,'VAT/GST');rest=get(R,'Rest');
  reb=get(R,'Tutti B2B rebates');ait=[a+b for a,b in zip(get(R,'Il Tutto Australian income tax 2027 (Downside)') if ck=='down' else get(R,'Il Tutto Australian income tax 2027'),[0]*4)]
  n13=[sum(x) for x in zip(get(R,'Tutti month-end'),get(R,'Tutti logistics'),get(R,'Tutti PAYE'))]
  for i,e in enumerate(E4):
    m=D[ck][e]['m']
    v['bud'][e]=bud[i]
    v['adj'][e]=tgt[i]-bud[i]+(rest[i] if e=='HTL' else 0)
    v['eb'][e]=v['bud'][e]+v['adj'][e]
    v['ctax'][e]=ait[i]+(m['tax'] if e=='HTL' else 0)
    v['wc'][e]=stk[i]+(vat[i] if e!='HTL' else 0)+reb[i]
    v['exc'][e]=m['exc'];v['fin'][e]=m['fin']+m['int']+m['fund']
  for e in AM:
    m=D[ck][e]['m'];h=D[ck][e]['her'];t=D[ck][e]['tut']
    rec=h['Amazon receipts (net of Amazon fees)']+h['DTC receipts']+h['B2B receipts'];oar=h['Opening receivables collected']
    hm=h['Amazon PPC']+h['DTC marketing']+h['B2B marketing'];hf=h['DTC & B2B fulfilment and commissions']
    v['bud'][e]=rec*(1-K[e])+hm+hf
    tr=t.get('rev',0);tm=t.get('mkt',0)
    v['adj'][e]=tr*(1-KT)+tm+(m['log']-hf)+(m['mkt']-hm-tm)+m['ovh']
    v['eb'][e]=v['bud'][e]+v['adj'][e]
    v['wc'][e]=oar+(m['rev']-rec-oar-tr)+m['stk']+K[e]*rec+KT*tr+m['tax']
    v['exc'][e]=m['exc'];v['fin'][e]=m['fin']+m['int']+m['fund']
  for e in ALL:
    m=D[ck][e]['m'];pre=sum(x for k,x in m.items() if k!='ic')
    v['pre'][e]=pre;v['ic'][e]=m['ic'];v['open'][e]=D[ck][e]['start'];v['close'][e]=D[ck][e]['start']+pre+m['ic']
    v['dash'][e]=X['ent'][e]['eop'][ie]
    v['unx'][e]=pre-v['eb'][e]-v['wc'][e]-v['ctax'][e]-v['exc'][e]-v['fin'][e]
  summary[sh]=v
  ws=wb.create_sheet(sh);ws.column_dimensions['A'].width=70
  for j in range(2,11): ws.column_dimensions[L(j)].width=14
  ws['A1']=f'EBITDA budget → cash by legal entity · {cl} · 2027 (4 Jan–27 Dec) · USD k';ws['A1'].font=Font(bold=True,size=14)
  ws['A2']='Budget: FY27 budget by legal entity (Tutti AU in Il Tutto, iL Tutto UK in TUT, Tutti Amazon EU/US in Onco/Boba; HTL = HTL Lite). Amazon brands: Joanna\'s "Top 20 SKUs" file at stock-only cost (Onco 39%, KG Physio 43.5%, Boba 58%). Everything else from this cashflow.';ws['A2'].font=IT;ws['A2'].alignment=Alignment(wrap_text=True);ws.row_dimensions[2].height=45
  r=4;ws.cell(r,1,'USD k').font=HF
  for j,e in enumerate(ALL+['Group']): ws.cell(r,2+j,NAME.get(e,e)).font=HF
  for j in range(1,10): ws.cell(r,j).fill=H;ws.cell(r,j).alignment=Alignment(wrap_text=True)
  ws.row_dimensions[r].height=30
  LAB=[('bud','EBITDA budget 2027 (Amazon brands: her top-20 file)',0),('adj','Case changes vs budget (sales cuts, 2026 level in Downside; HTL kept as today vs HTL Lite; Amazon: Tutti EU/US, 3PL, entity opex)',0),('eb','= EBITDA of this case',1),
       ('wc','Working capital (cashflow): stock bought vs sold, VAT/GST, opening receivables, rebates of 2026',0),('ctax','Corporate tax (cashflow): Il Tutto AU income tax; HTL UK tax',0),('exc','Exceptionals (cashflow)',0),('fin','Financing and interest (HSBC bonds/ID, Flexport, Shopify)',0),
       ('unx','Not explained: her cost/sales lines vs budget (TUT: VAT estimate + Jan–Feb run-rate items; ILT: opex above budget)',0),('pre','= Cash generated before intercompany (cashflow)',1),('ic','Intercompany sweeps to HTL (Onco/KG Physio/Boba include the 28 Dec 2026 sweep, which HTL received before 4 Jan)',0),('open','Opening cash (TUT/ILT/SMO/HTL week of 28 Dec 2026; Onco/KG Physio/Boba week of 21 Dec, as her file starts on 28 Dec)',0),('close','= Closing cash 27 Dec 2027 (bridge)',1),('dash','Closing cash 27 Dec 2027 in the dashboard',1),('chk','Difference',0)]
  rr={}
  for k,lab,bold in LAB:
    r+=1;rr[k]=r;ws.cell(r,1,lab)
    for j,e in enumerate(ALL):
      c=ws.cell(r,2+j)
      if k=='eb': c.value=f'={L(2+j)}{rr["bud"]}+{L(2+j)}{rr["adj"]}'
      elif k=='pre': c.value=f'=SUM({L(2+j)}{rr["eb"]}:{L(2+j)}{rr["unx"]})-{L(2+j)}{rr["bud"]}-{L(2+j)}{rr["adj"]}'
      elif k=='close': c.value=f'={L(2+j)}{rr["pre"]}+{L(2+j)}{rr["ic"]}+{L(2+j)}{rr["open"]}'
      elif k=='chk': c.value=f'={L(2+j)}{rr["close"]}-{L(2+j)}{rr["dash"]}'
      else: c.value=round(v[k][e],1)
      c.number_format=NUM
    g=ws.cell(r,2+len(ALL),f'=SUM(B{r}:{L(1+len(ALL))}{r})');g.number_format=NUM;g.font=B
    if bold:
      for j in range(1,10): ws.cell(r,j).font=B;ws.cell(r,j).fill=TOT
  ws.freeze_panes='B5'
p='/mnt/project-files/outputs/wk51/Heroes_EBITDA_to_cash_by_entity_WK51.xlsx';wb.save(p);print(p)
for sh,v in summary.items():
  print('==',sh)
  for k in ['bud','adj','eb','wc','ctax','exc','fin','unx','pre','ic','open','close','dash']:
    print(k.ljust(5),[round(v[k][e]) for e in ALL],round(sum(v[k].values())))
