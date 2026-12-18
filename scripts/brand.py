import json
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as CL
d=json.load(open('/tmp/brall.json'))
GBP=1.2935
# budget FY27 cross-brand PC3 (TTBG budget artifact, k GBP)
X={"tutti_in_ILT":1101,"ilt_in_TUT":207,"tutti_in_ONC":120,"tutti_in_BOB":281}
AL={"ONC":161,"BOB":377}  # Amazon Lite Top 20 Tutti PC3 in entity, USD k
NM={"Base_NexxusOff":"Base (Nexxus off)","Upside_NexxusOff":"Upside (Nexxus off)","Base_NexxusOn":"Base (Nexxus on)","Upside_NexxusOn":"Upside (Nexxus on)","Downside":"Downside"}
ENT=["Tutti Bambini","Il Tutto","Snuggle Me","Onco Group","KG Physio","Boba","HTL central"];CODE=["TUT","ILT","SMO","ONC","KGP","BOB","HTL"]
BR=["Tutti Bambini","Il Tutto","Snuggle Me","Amazon brands (Onco, KG Physio, Boba)","HTL central"]
BUD={"TUT":6655,"ILT":3958}  # FY27 budget EBITDA by entity at cash FX (v210)
out={}
for n,x in d.items():
  V={r['k']:dict(zip(x['cols'],r['v'])) for r in x['rows']}
  g=lambda k,e:(V.get(k,{}).get(ENT[CODE.index(e)]) or 0)
  down=n=="Downside"
  def realloc(k):
    # amounts moved FROM host entity TO brand (USD k)
    fS=lambda e:(g(k,e)/BUD[e]) if k in('eb0','exp') else g('ebc',e)/BUD[e]
    tAU=X["tutti_in_ILT"]*GBP*fS("ILT"); iUK=X["ilt_in_TUT"]*GBP*fS("TUT")
    if down: tON,tBO=AL["ONC"],AL["BOB"]
    elif "NexxusOn" in n: tON,tBO=0,0
    else: tON,tBO=X["tutti_in_ONC"]*GBP,X["tutti_in_BOB"]*GBP
    return tAU,iUK,tON,tBO
  rows=[]
  def brandrow(k,label,re=None):
    ent={e:g(k,e) for e in CODE}
    v={"TUT":ent["TUT"],"ILT":ent["ILT"],"SMO":ent["SMO"],"AMZ":ent["ONC"]+ent["KGP"]+ent["BOB"],"HTL":ent["HTL"]}
    nul=all(V.get(k,{}).get(ENT[CODE.index(e)]) is None for e in ["ONC","KGP","BOB"])
    out=[v["TUT"],v["ILT"],v["SMO"],None if (nul and k in('eb0','cut','exp','unx')) else v["AMZ"],v["HTL"]]
    rows.append((k,label,out))
  for k,l in [("eb0","Starting EBITDA by legal entity (Base/Up: FY27 budget; Downside: FY26 landing + Amazon Lite Top 20; HTL Lite)")]:brandrow(k,l)
  a=realloc('eb0');rows.append(("re0","  Brand reallocation of starting EBITDA (other brands' sales inside the entity, PC3)",[a[0]+a[2]+a[3]-a[1],a[1]-a[0],0,None if rows[0][2][3] is None else -(a[2]+a[3]),0]))
  brandrow("cut","Documented case cuts")
  rows.append(("exp","Expected EBITDA by brand",None))
  brandrow("ebc","EBITDA of this case by legal entity (from the cash lines)")
  c=realloc('ebc');rows.append(("rec","  Brand reallocation of case EBITDA (same pieces, at the host entity's case level)",[c[0]+c[2]+c[3]-c[1],c[1]-c[0],0,-(c[2]+c[3]),0]))
  rows.append(("ebb","EBITDA of this case by brand",None))
  rows.append(("unx","Unexplained by brand (case − expected; HTL = HTL as today vs Lite)",None))
  for k,l in [("nwc","Change in working capital"),("ct","Corporate tax paid"),("exc","Exceptionals paid"),("nx","Nexxus sale proceeds"),("fin","Change in HSBC, Flexport, Shopify balance"),("int","Net interest paid"),("fund","Funding (Shopify loan, CH)")]:
    if k in V:brandrow(k,l)
  rows.append(("cash","Cash generated in 2027 before intercompany sweeps",None))
  out[n]=rows
wb=Workbook();S=wb.active;S.title="Summary"
B=Font(bold=True);H=PatternFill("solid",fgColor="E6EEF5");RD=Font(color="B4573A",bold=True);fmt='#,##0;[Red]-#,##0'
refs={}
for n,rows in out.items():
  ws=wb.create_sheet(NM[n]);ws["A1"]="EBITDA to cash 2027 by BRAND · "+NM[n]+" · USD k";ws["A1"].font=Font(bold=True,size=12)
  for j,b in enumerate(BR+["Group"]):ws.cell(3,2+j,b).font=B;ws.cell(3,2+j).fill=H;ws.cell(3,2+j).alignment=Alignment(wrap_text=True)
  r=4;rr={}
  for k,l,v in rows:
    rr[k]=r;ws.cell(r,1,l)
    if k in("exp","ebb","unx","cash"):ws.cell(r,1).font=B
    for j in range(5):
      c=CL(2+j)
      if k=="exp":f=f'=IF({c}{rr["eb0"]}="","",{c}{rr["eb0"]}+{c}{rr["re0"]}+{c}{rr["cut"]})'
      elif k=="ebb":f=f"={c}{rr['ebc']}+{c}{rr['rec']}"
      elif k=="unx":f=f'=IF({c}{rr["exp"]}="","",{c}{rr["ebb"]}-{c}{rr["exp"]})'
      elif k=="cash":f="="+"+".join(f"{c}{rr[q]}" for q in ["ebb","nwc","ct","exc","nx","fin","int","fund"] if q in rr)
      else:f=None if v[j] is None else round(v[j],1)
      ws.cell(r,2+j,f).number_format=fmt
      if k in("exp","ebb","unx","cash"):ws.cell(r,2+j).font=B
    ws.cell(r,7,f"=SUM(B{r}:F{r})").number_format=fmt;ws.cell(r,7).font=B
    r+=1
  r+=1
  for t in ["Brands: Tutti Bambini = TUT + Tutti AU (sold by Il Tutto/HAP) + Tutti on Amazon EU/US (sold by Onco/Boba) − iL Tutto UK (sold by TUT). Il Tutto = HAP − Tutti AU + iL Tutto UK. Amazon brands = Onco + KG Physio + Boba less Tutti.",
            "Reallocation = FY27 budget PC3 of those sales (TTBG budget artifact: Tutti AU £1,101k, iL Tutto UK £207k, Tutti Amazon EU £120k / US £281k; at GBP 1.2935), scaled by the host entity's EBITDA vs its budget (starting point and case separately). Downside Tutti on Amazon = Amazon Lite Top 20 (Onco $161k, Boba $377k).",
            "Only PC3 moves between brands; overheads, working capital, tax and financing stay with the paying entity. Cash is held by legal entity, so this view stops at cash generated before intercompany sweeps (no opening/closing cash by brand).",
            "Nexxus on: Amazon brands are sold, so Onco/KG Physio/Boba have no starting EBITDA; Tutti on Amazon is left inside them (no expectation)."]:
    ws.cell(r,1,t);r+=1
  ws.column_dimensions['A'].width=92
  for j in range(6):ws.column_dimensions[CL(2+j)].width=16
  ws.freeze_panes="B4";refs[n]=(NM[n],rr)
S["A1"]="EBITDA to cash 2027 by BRAND · all cases · USD k (live dashboard v210, WK51)";S["A1"].font=Font(bold=True,size=12)
r=3
for k,l in [("exp","Expected EBITDA"),("ebb","EBITDA of the case"),("unx","Unexplained"),("cash","Cash generated before intercompany")]:
  S.cell(r,1,l).font=Font(bold=True,size=11);r+=1
  for j,b in enumerate(BR+["Group"]):S.cell(r,2+j,b).font=B;S.cell(r,2+j).fill=H;S.cell(r,2+j).alignment=Alignment(wrap_text=True)
  r+=1
  for n in out:
    tl,rr=refs[n];S.cell(r,1,NM[n])
    for j in range(6):S.cell(r,2+j,f"='{tl}'!{CL(2+j)}{rr[k]}").number_format=fmt
    r+=1
  r+=1
S.column_dimensions['A'].width=26
for j in range(6):S.column_dimensions[CL(2+j)].width=16
wb.save('/mnt/project-files/outputs/wk51/Heroes_EBITDA_to_cash_by_brand_all_cases_WK51.xlsx')
