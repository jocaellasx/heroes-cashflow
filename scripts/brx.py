import json
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as CL
d=json.load(open('/tmp/brall.json'))
NM={"Base_NexxusOff":"Base (Nexxus off)","Upside_NexxusOff":"Upside (Nexxus off)","Base_NexxusOn":"Base (Nexxus on)","Upside_NexxusOn":"Upside (Nexxus on)","Downside":"Downside"}
wb=Workbook();S=wb.active;S.title="Summary"
B=Font(bold=True);H=PatternFill("solid",fgColor="E6EEF5");R=Font(color="B4573A",bold=True)
sumrows=[("start","Starting cash (4 Jan 2027)"),("eb0","Starting EBITDA (Base/Up: FY27 budget; Downside: FY26 landing + Amazon Lite Top 20)"),("cut","Documented case cuts"),("exp","Expected EBITDA"),("ebc","EBITDA of this case (from the cash lines)"),("unx","Unexplained (case − expected)"),("nwc","Change in working capital"),("ct","Corporate tax"),("exc","Exceptionals"),("nx","Nexxus proceeds"),("fin","HSBC / Flexport / Shopify balance"),("int","Net interest"),("fund","Funding"),("ic","Intercompany"),("end","Ending cash 27 Dec 2027")]
S["A1"]="EBITDA to cash 2027 by case · group · USD k · live dashboard v210 (WK51)";S["A1"].font=Font(bold=True,size=12)
S.cell(3,1,"USD k").font=B
for j,n in enumerate(d):S.cell(3,2+j,NM[n]).font=B;S.cell(3,2+j).fill=H
sheetrow={}
for n,x in d.items():
  ws=wb.create_sheet(NM[n][:31]);ws["A1"]="EBITDA to cash 2027 by legal entity · "+NM[n]+" · USD k";ws["A1"].font=Font(bold=True,size=12)
  nc=len(x['cols']);ws.cell(3,1,"USD k").font=B
  for j,c in enumerate(x['cols']):ws.cell(3,2+j,c).font=B;ws.cell(3,2+j).fill=H
  r=4;rr={};kids=[];
  for row in x['rows']:
    k=row['k'];ws.cell(r,1,("    " if row['kid'] else "")+row['t'])
    if row['b']:ws.cell(r,1).font=B
    rr[k]=r
    for j,v in enumerate(row['v'][:-1]):
      c=CL(2+j)
      if k=="exp" and v is not None:f=f"={c}{rr['eb0']}+{c}{rr['cut']}"
      elif k=="unx" and v is not None:f=f"={c}{rr['ebc']}-{c}{rr['exp']}"
      elif k=="calc":f="="+"+".join(f"{c}{rr[q]}" for q in ["start","ebc","nwc","ct","exc","nx","fin","int","fund","ic"] if q in rr)
      elif k=="chk":f=f"={c}{rr['end']}-{c}{rr['calc']}"
      else:f=None if v is None else round(v,1)
      ws.cell(r,2+j,f).number_format='#,##0;[Red]-#,##0'
      if k=="unx" and v is not None and abs(v)>300:ws.cell(r,2+j).font=R
    gc=CL(1+nc);ws.cell(r,1+nc,f"=SUM(B{r}:{CL(nc)}{r})").number_format='#,##0;[Red]-#,##0';ws.cell(r,1+nc).font=B
    r+=1
  ws.column_dimensions['A'].width=95
  for j in range(nc):ws.column_dimensions[CL(2+j)].width=13
  ws.freeze_panes="B4";sheetrow[n]=(ws.title,rr,CL(1+nc))
for i,(k,t) in enumerate(sumrows):
  r=4+i;S.cell(r,1,t)
  if k in("exp","ebc","end","unx"):S.cell(r,1).font=B
  for j,n in enumerate(d):
    tl,rr,gc=sheetrow[n]
    S.cell(r,2+j,f"='{tl}'!{gc}{rr[k]}" if k in rr else 0).number_format='#,##0;[Red]-#,##0'
r=4+len(sumrows)+1
S.cell(r,1,"Check: ending cash − (start + rows)").font=Font(italic=True)
for j in range(len(d)):
  c=CL(2+j);S.cell(r,2+j,f"={c}{4+len(sumrows)-1}-({c}4+{c}8+SUM({c}10:{c}{4+len(sumrows)-2}))").number_format='#,##0;[Red]-#,##0'
r+=2
notes=["Rows from the live dashboard (EBITDA to cash · 2027 by entity), same model, per case. FX: GBP 1.2935, AUD 0.6535 (WK51), budget translated at these rates.",
"Base/Upside: start = FY27 budget by legal entity (Tutti AU in Il Tutto, Il Tutto UK in Tutti, Tutti Amazon EU/US in Onco/Boba; HTL = HTL Lite); Onco/KG Physio/Boba with Nexxus off = her top-20 SKUs file; Nexxus on = sold, no expectation.",
"Downside: start = FY26 landing (TTBG artifact, Jan–Nov 2026 actual + Dec forecast) mapped to legal entity with the brand's landing/budget ratio per P&L block; Onco/KG Physio/Boba = Amazon Lite FY27 Top 20 SKUs; HTL = HTL Lite. No extra case cuts.",
"HTL unexplained = HTL as today in the cash vs HTL Lite in the starting EBITDA (Lite is a memo, not in cash).",
"Unexplained over ±300 in red."]
for t in notes:S.cell(r,1,t).alignment=Alignment(wrap_text=False);r+=1
S.column_dimensions['A'].width=80
for j in range(len(d)):S.column_dimensions[CL(2+j)].width=19
S.freeze_panes="B4"
wb.save('/mnt/project-files/outputs/wk51/Heroes_EBITDA_to_cash_bridges_all_cases_WK51.xlsx')
