import json,re
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as CL
s=open('/home/user/heroes-cashflow/page/index_dnl.html').read()
g=lambda k:json.loads(s[s.find(k)+len(k):s.find(';',s.find(k))])
EBE=g('const EBE27=');HERB=g('const HERB=');CUTS=json.loads(re.sub(r'(\w+):',r'"\1":',g.__call__('const EB_CUTS=') if False else '{}') or '{}') if False else None
i=s.find('const EB_CUTS=')+14;j=s.find(';',i);CUTS=json.loads(re.sub(r'([{,])(\w+):',r'\1"\2":',s[i:j]))
d=json.load(open('/tmp/brx2.json'))
F={"TUT":1.2935/1.342630597,"ILT":0.65352/0.7024348669}
GB=1.342630597;GC=1.2935
X={"tutti_in_ILT":1101,"ilt_in_TUT":207,"tutti_in_ONC":120,"tutti_in_BOB":281}
AL={"ONC":161,"BOB":377}
NM={"Base_NexxusOff":"Base (Nexxus off)","Upside_NexxusOff":"Upside (Nexxus off)","Base_NexxusOn":"Base (Nexxus on)","Upside_NexxusOn":"Upside (Nexxus on)","Downside":"Downside"}
CK={"Base_NexxusOff":"base","Upside_NexxusOff":"up","Base_NexxusOn":"base","Upside_NexxusOn":"up","Downside":"down"}
SMO_TEAM=1190
BR=["TB","IT","SM","AMZ","HTL"];BN=["Tutti Bambini","Il Tutto","Snuggle Me","Amazon brands (Onco, KG Physio, Boba)","HTL central"]
def cutparts(ck,e):
  B=EBE.get(e);f=F.get(e,1)
  if not B or not sum(B["rev"]):return 0
  br=sum(B['rev']);bc=sum(B['cogs']);bl=sum(B['log'])+sum(B['mkt'])
  c=-bc/br;vv=-bl/br;t=0
  for ce,ms,sh,mg in CUTS.get(ck,[]):
    if ce!=e:continue
    r=sum(B['rev'][m] for m in ms)*sh*f;t+=r-c*r-(vv*r if mg=="var" else 0)
  return t
res={}
for n,x in d.items():
  E=x['X'];ck=CK[n];on="NexxusOn" in n
  L={k:{b:0.0 for b in BR} for k in ["bud","fx","cut","rev","cogs","cost","smo","htl","xb","amzsold","ebitda","stk","vat","ar","ct","exc","nx","fin","int","fund","gen"]}
  m={"TUT":"TB","ILT":"IT","SMO":"SM","ONC":"AMZ","KGP":"AMZ","BOB":"AMZ","HTL":"HTL"}
  for e,v in E.items():
    b=m[e];f=F.get(e,1)
    for k in ["stk","vat","ar","ct","exc","nx","fin","int","fund"]:L[k][b]+=v[k]
    L["ebitda"][b]+=v["ebitda"]
    if e in("ONC","KGP","BOB"):
      bud=v['bud'] or {"rev":0,"cogs":0,"lm":0,"ovh":0}
      if on:
        L["amzsold"][b]+=v["ebitda"];continue
      H=HERB[e];K=v['K']
      rr=H['rec']+bud['rev'];rc=-K*H['rec']+bud['cogs'];rl=H['mkt']+H['ful']+v['mc']+bud['lm']
      L["bud"][b]+=rr+rc+rl
      L["rev"][b]+=v['net']-rr;L["cogs"][b]+=v['cogs']-rc;L["cost"][b]+=v['costs']-rl
      continue
    bud=v['bud'];tot=bud['rev']+bud['cogs']+bud['lm']+bud['ovh']
    L["bud"][b]+=tot;L["fx"][b]+=tot*(f-1)
    cp=cutparts(ck,e);L["cut"][b]+=cp
    dr=v['net']-bud['rev']*f;dc=v['cogs']-bud['cogs']*f;dl=v['costs']-(bud['lm']+bud['ovh'])*f
    # cuts are split into rev/cogs/cost proportionally: take them out of the residuals in proportion of their effect
    B=EBE[e] if e in EBE else None
    if B and cp:
      br=sum(B['rev']);c=-sum(B['cogs'])/br;vv=-(sum(B['log'])+sum(B['mkt']))/br;r=0;cv=0
      for ce,ms,sh,mg in CUTS.get(ck,[]):
        if ce==e:rr_=sum(B['rev'][mm] for mm in ms)*sh*f;r+=rr_;cv+=(vv*rr_ if mg=="var" else 0)
      dr-=r;dc-=(-c*r);dl-=(-cv)
    if e=="HTL":L["htl"][b]+=dl
    elif e=="SMO":L["smo"][b]+=SMO_TEAM;L["rev"][b]+=dr;L["cogs"][b]+=dc;L["cost"][b]+=dl-SMO_TEAM
    else:L["rev"][b]+=dr;L["cogs"][b]+=dc;L["cost"][b]+=dl
  L["smo"]["HTL"]=-SMO_TEAM;L["htl"]["HTL"]+=SMO_TEAM
  # cross-brand: budget pieces (budget FX) and case pieces (host case level)
  hostf=lambda e:E[e]['ebitda']/(sum(sum(v) for v in EBE[e].values())*F[e])
  bTA=X["tutti_in_ILT"]*GB;bIU=X["ilt_in_TUT"]*GB;bON=X["tutti_in_ONC"]*GB;bBO=X["tutti_in_BOB"]*GB
  cTA=X["tutti_in_ILT"]*GC*hostf("ILT");cIU=X["ilt_in_TUT"]*GC*hostf("TUT")
  if ck=="down":cON,cBO=AL["ONC"],AL["BOB"]
  elif on:cON=cBO=bON=bBO=0
  else:cON,cBO=bON*GC/GB,bBO*GC/GB
  rb={"TB":bTA+bON+bBO-bIU,"IT":bIU-bTA,"SM":0,"AMZ":-(bON+bBO),"HTL":0}
  rc={"TB":cTA+cON+cBO-cIU,"IT":cIU-cTA,"SM":0,"AMZ":-(cON+cBO),"HTL":0}
  for b in BR:L["bud"][b]+=rb[b];L["xb"][b]=rc[b]-rb[b]
  # FX on the budget realloc for TB/IT (GBP)
  for b in ["TB","IT"]:L["fx"][b]+=rb[b]*(GC/GB-1);L["xb"][b]-=rb[b]*(GC/GB-1)
  for b in BR:
    calc=sum(L[k][b] for k in ["bud","fx","cut","rev","cogs","cost","smo","htl","xb","amzsold"])
    L["ebitda"][b]+=rc[b]
    assert abs(calc-L["ebitda"][b])<1,(n,b,calc,L["ebitda"][b])
  st=sum(v['start'] for v in E.values());en=sum(v['end'] for v in E.values())
  res[n]=(L,st,en)
# ---- workbook
wb=Workbook();S=wb.active;S.title="Summary"
Bd=Font(bold=True);H=PatternFill("solid",fgColor="E6EEF5");fmt='#,##0;[Red]-#,##0';TOT=PatternFill("solid",fgColor="F2F2F2")
ROWS=[("bud","EBITDA budget FY27 (budget FX; Amazon brands = your top-20 SKUs file v3)",1),("fx","FX: budget at the cash model's rates (GBP 1.2935, AUD 0.6535)",0),
("cut","Documented case cuts (Base: Tutti −5% Q1, Snuggle Me −5% Jan–Jun; Up: Snuggle Me −5% Q1; Down: Tutti −14%, Il Tutto −10%, Snuggle Me −23% Apr–Dec, at budget margin)",0),
("rev","Net revenue vs budget (other: Q1 trend, Baby Bunting move, Amazon net payouts, 2026 receivables timing)",0),("cogs","Cost of sales vs budget (stock-only cost ratio on collections)",0),
("cost","Logistics, marketing and overheads vs budget",0),("smo","Snuggle Me team paid by HTL (budget has it in Snuggle Me; ≈1.19M)",0),("htl","HTL as today vs HTL Lite budget (Lite is a memo, not in cash)",0),
("xb","Cross-brand sales vs budget (Tutti AU in Il Tutto, iL Tutto UK in Tutti, Tutti on Amazon in Onco/Boba)",0),("amzsold","Amazon brands until completion (sold to Nexxus; no budget)",0),
("ebitda","EBITDA of this case (from the cash lines)",2),("stk","Stock: cost of sales less supplier payments",0),("vat","VAT / GST: collected less paid",0),("ar","Receivables: 2026 collected less Dec 2027 open",0),
("ct","Corporate tax",0),("exc","Exceptionals",0),("nx","Nexxus proceeds",0),("fin","HSBC, Flexport, Shopify balance",0),("int","Net interest",0),("fund","Funding",0),("gen","Cash generated in 2027 before intercompany sweeps",2)]
SR={}
for n,(L,st,en) in res.items():
  ws=wb.create_sheet(NM[n]);ws["A1"]=f"Budget FY27 → EBITDA → cash 2027, by brand · {NM[n]} · USD k (4 Jan – 2 Jan 2028, 52 weeks)";ws["A1"].font=Font(bold=True,size=12)
  for j,b in enumerate(BN+["Group"]):c=ws.cell(3,2+j,b);c.font=Bd;c.fill=H;c.alignment=Alignment(wrap_text=True)
  r=4;rr={}
  for k,t,sty in ROWS:
    if k in("amzsold",) and not any(abs(L[k][b])>0.5 for b in BR):continue
    if k=="nx" and not any(abs(L[k][b])>0.5 for b in BR):continue
    if k=="fund" and not any(abs(L[k][b])>0.5 for b in BR):continue
    rr[k]=r;ws.cell(r,1,t)
    for j,b in enumerate(BR):
      col=CL(2+j)
      if k=="ebitda":f="="+"+".join(f"{col}{rr[q]}" for q in ["bud","fx","cut","rev","cogs","cost","smo","htl","xb","amzsold"] if q in rr)
      elif k=="gen":f="="+"+".join(f"{col}{rr[q]}" for q in ["ebitda","stk","vat","ar","ct","exc","nx","fin","int","fund"] if q in rr)
      else:f=round(L[k][b],1)
      ws.cell(r,2+j,f).number_format=fmt
    ws.cell(r,7,f"=SUM(B{r}:F{r})").number_format=fmt
    if sty:
      for cc in range(1,8):ws.cell(r,cc).font=Bd;ws.cell(r,cc).fill=TOT
    r+=1
  r+=1;ws.cell(r,1,"Group cash: opening 4 Jan 2027").font=Bd;ws.cell(r,7,round(st,1)).number_format=fmt;o=r;r+=1
  ws.cell(r,1,"+ cash generated in 2027");ws.cell(r,7,f"=G{rr['gen']}").number_format=fmt;r+=1
  ws.cell(r,1,"= closing cash (week of 27 Dec 2027)").font=Bd;ws.cell(r,7,f"=G{o}+G{r-1}").number_format=fmt;cl=r;r+=1
  ws.cell(r,1,"Check vs dashboard closing (should be 0)");ws.cell(r,7,f"=G{cl}-{round(en,1)}").number_format=fmt;r+=2
  for t in ["Every line is computed from the live dashboard v210 (WK51); the bridge has no unexplained row: the residual vs budget sits in the revenue / cost of sales / costs lines, which you can drill in the dashboard's EBITDA to cash tab.",
            "Brand = legal entity plus cross-brand sales (PC3 only, TTBG FY27 budget: Tutti AU £1,101k, iL Tutto UK £207k, Tutti Amazon EU £120k / US £281k), case level scaled by the host entity. Overheads, working capital, tax and financing stay with the paying entity.",
            "Amazon brands have no FY27 budget by entity: the reference is your top-20 SKUs file v3 at stock-only cost plus their 3PL/overheads as in the model. With Nexxus on they are sold, so their EBITDA until completion is shown on its own line.",
            "Snuggle Me team paid by HTL ≈1.19M is an estimate (16 Dec analysis); it moves between the two columns only, group unchanged.",
            "Downside cuts are the documented ones at budget margin (vs budget, not vs the FY26 landing shown on the dashboard)."]:
    ws.cell(r,1,t);r+=1
  ws.column_dimensions['A'].width=100
  for j in range(6):ws.column_dimensions[CL(2+j)].width=15
  ws.freeze_panes="B4";SR[n]=(NM[n],rr)
S["A1"]="Budget FY27 → EBITDA → cash 2027 by brand · all cases · USD k · fully reconciled (no unexplained row)";S["A1"].font=Font(bold=True,size=12)
r=3
for k,t in [("bud","Budget EBITDA"),("ebitda","EBITDA of the case"),("gen","Cash generated before intercompany")]:
  S.cell(r,1,t).font=Font(bold=True,size=11);r+=1
  for j,b in enumerate(BN+["Group"]):c=S.cell(r,2+j,b);c.font=Bd;c.fill=H;c.alignment=Alignment(wrap_text=True)
  r+=1
  for n in res:
    tl,rr=SR[n];S.cell(r,1,NM[n])
    for j in range(6):S.cell(r,2+j,f"='{tl}'!{CL(2+j)}{rr[k]}").number_format=fmt
    r+=1
  r+=1
S.column_dimensions['A'].width=34
for j in range(6):S.column_dimensions[CL(2+j)].width=16
wb.save('/mnt/project-files/outputs/wk51/Heroes_budget_to_cash_by_brand_all_cases_WK51.xlsx')
for n,(L,st,en) in res.items():
  print(n)
  for k in ["bud","fx","cut","rev","cogs","cost","smo","htl","xb","amzsold","ebitda"]:print('  ',k,[round(L[k][b]) for b in BR],round(sum(L[k].values())))
  print('   gen',round(sum(L[k][b] for k in ["stk","vat","ar","ct","exc","nx","fin","int","fund"] for b in BR)+sum(L["ebitda"].values())),'end-st',round(en-st))
