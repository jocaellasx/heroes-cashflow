import json,re,openpyxl,collections,datetime as dt
raw=open('/tmp/claude-tool-results/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/toolu_01Pno2pG6ohjmGu38PFCdvHa-bad3f253.json').read()
j=json.loads(raw); t=j[0]['text'] if isinstance(j,list) else raw; d=json.loads(t)['data']
unb={r['tranid']:(r['unb'] or 0)*r['fx'] for r in d}   # entity ccy
# bond set: Olga existing + pending, Ryan loan bond list
bond=set()
wb=openpyxl.load_workbook('/mnt/project-files/inputs/wk50/orderwise_v9.xlsm',read_only=True,data_only=True)
for r in wb['Loan Bonds'].iter_rows(min_row=5,max_row=31,max_col=22,values_only=True):
  for c in (r[9],r[17]):
    if c: bond|=set('PO-TUT-'+x[-5:] for x in re.findall(r'PO-[A-Z]UT-\d+',str(c).replace('PO-TUT-1050','PO-TUT-01050')))
S='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ryan1207'
rw=openpyxl.load_workbook(S+'/in/r.xlsx',read_only=True,data_only=True)
bondR={r[1] for r in rw['Loan Bond PO List'].iter_rows(values_only=True) if r[1]}
# Ryan Open POs col T bonds
print('olga bond POs',len(bond),'ryan list',len(bondR))
bond_all=bond|bondR
f=[r for r in openpyxl.load_workbook('/tmp/up5/po.xlsx',data_only=True)['Open_POs'].iter_rows(min_row=4,values_only=True) if r[0] in('TUT','ILT','SMO')]
ent=lambda r: {'TUTTI FRUTTI DIRECT LIMITED':'TUT','HEROES AUSTRALIA PTY LTD':'ILT','HEROES TECHNOLOGY (US) LLC':'SMO'}.get(r[3], r[3][:10])
fxgbp={'GBP':1,'AUD':0.50531,'USD':0.770241}
byPO=collections.defaultdict(list)
for r in f: byPO[r[1]].append(r)
out=collections.defaultdict(float); det=collections.defaultdict(float)
NOW=dt.datetime(2026,12,8)
for po,rs in byPO.items():
  e=ent(rs[0]); ccy=rs[0][5]
  openamt=sum(r[10] for r in rs); ratio=min(1,unb.get(po,0)/openamt) if openamt else 0
  onbond=po in bond_all and po.startswith('PO-TUT')
  for r in rs:
    v=r[14]*ratio  # GBP k to pay unbilled
    m=r[15].strftime('%Y-%m')
    k='bond' if onbond else 'cash'
    out[(e,k,'unbilled',m)]+=v
for line in open('/tmp/stk/po5/bills.txt'):
  po,u,fx,due=line.split(); u=float(u)*float(fx); due=dt.datetime.fromisoformat(due)
  if po not in byPO: det[('bill_not_in_file',po[:6])]+=u; continue
  e=ent(byPO[po][0]); ccy=byPO[po][0][5]
  g=u*fxgbp[ccy]/1000
  m=max(due,NOW).strftime('%Y-%m')
  k='bond' if (po in bond_all and po.startswith('PO-TUT')) else 'cash'
  out[(e,k,'openbill',m)]+=g
for k in sorted(out): 
  if abs(out[k])>0.5: print(k,round(out[k]))
print(dict(det))
json.dump({'|'.join(k):v for k,v in out.items()},open('/tmp/stk/po5/out.json','w'))
print('---check')
for e0 in ('ILT','SMO','TUT'):
  rows=[]
  for po,rs in byPO.items():
    if ent(rs[0])!=e0: continue
    oa=sum(r[10] for r in rs); u=unb.get(po,None)
    rows.append((po,rs[0][4],round(oa),None if u is None else round(u),round(sum(r[14] for r in rs))))
  diff=[x for x in rows if x[3] is None or abs(x[2]-x[3])>1]
  print(e0,len(rows),'diff',len(diff),'missing in NS',sum(1 for x in rows if x[3] is None))
  for x in sorted(diff,key=lambda x:-x[4])[:8]: print('  ',x)
