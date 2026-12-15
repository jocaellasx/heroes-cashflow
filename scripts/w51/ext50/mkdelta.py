import json,sys
N=56
A=json.load(open('ext/sale/entdetail.json'))['entities'];B=json.load(open('ext/nos/entdetail.json'))['entities']
FA=json.load(open('ext/sale/wk50.json'))['forecast'];FB=json.load(open('ext/nos/wk50.json'))['forecast']
sub=lambda b,a:[round(y-x,3) for x,y in zip(a,b)]
nz=lambda v:any(abs(x)>=0.0005 for x in v)
ent={}
oneD=[0]*N
for e in A:
  cats={};lines={}
  for c in A[e]['cats']:
    if c=='one': continue
    d=sub(B[e]['cats'][c],A[e]['cats'][c])
    if nz(d): cats[c]=d
  for c in set(A[e]['lines'])|set(B[e]['lines']):
    if c=='one': continue
    la=A[e]['lines'].get(c,[]);lb=B[e]['lines'].get(c,[])
    # match by label occurrence
    from collections import defaultdict
    occ=defaultdict(list)
    for l in lb: occ[l['label']].append(l['v'])
    out=[]
    for i,l in enumerate(la):
      vb=occ[l['label']].pop(0) if occ[l['label']] else [0]*N
      d=sub(vb,l['v'])
      if nz(d): out.append({'i':i,'label':l['label'],'d':d})
    for lab,vs in occ.items():
      for v in vs:
        if nz(v): out.append({'i':None,'label':lab,'d':[round(x,3) for x in v]})
    if out: lines[c]=out
  flowD=[0]*N
  for c,v in cats.items(): flowD=[x+y for x,y in zip(flowD,v)]
  oneD=[x+y for x,y in zip(oneD,sub(B[e]['cats']['one'],A[e]['cats']['one']))]
  if cats or lines: ent[e]={'cats':cats,'lines':lines,'flow':[round(x,3) for x in flowD]}
# check cats sum vs lines sum
for e,x in ent.items():
  for c,v in x['cats'].items():
    ls=x['lines'].get(c,[])
    s=[sum(l['d'][k] for l in ls) for k in range(N)]
    m=max(abs(a-b) for a,b in zip(s,v))
    if m>0.01: print('WARN lines!=cats',e,c,round(m,2))
secs={}
for sa,sb in zip(FA['sections'],FB['sections']):
  if sa['id']=='one': continue
  t=sub(sb['total'],sa['total']);ls={}
  for la,lb in zip(sa['lines'],sb['lines']):
    d=sub(lb['v'],la['v']);by={}
    ba={k['e']:k['v'] for k in la.get('by',[])};bb={k['e']:k['v'] for k in lb.get('by',[])}
    for E2 in set(ba)|set(bb):
      dd=sub(bb.get(E2,[0]*N),ba.get(E2,[0]*N))
      if nz(dd): by[E2]=dd
    if nz(d) or by: ls[la['id']]={'v':d,'by':by}
  if nz(t) or ls: secs[sa['id']]={'total':t,'lines':ls}
oneSec=sub([s for s in FB['sections'] if s['id']=='one'][0]['total'],[s for s in FA['sections'] if s['id']=='one'][0]['total'])
net=[round(x-y,3) for x,y in zip(sub(FB['net'],FA['net']),oneSec)]
opf=sub(FB['opfcf'],FA['opfcf'])
# checks
sflow=[sum(ent[e]['flow'][k] for e in ent) for k in range(N)]
print('net vs sum entity flow max',round(max(abs(a-b) for a,b in zip(net,sflow)),2))
print('one sec vs one ent',round(max(abs(a-b) for a,b in zip(oneSec,oneD)),2))
print('net 13w',round(sum(net[:13])),'29w',round(sum(net)),'opfcf',round(sum(opf[:13])),{e:round(sum(x['flow'][:13])) for e,x in ent.items()})
doc={'weekId':'2026-12-07','name':'No Nexxus sale','fc':{'sections':secs,'net':net,'opfcf':opf},'ent':ent,
 'saleOnly':{'cats':['Nexxus proceeds'],'labels':['Severance Payments AMZ'],'prefixes':['eln-newpo-','ic-swk-','ic-swrm-'],'amzPayroll':True},
 'how':"Her model recalculated with the Nexxus Deal dates set to 'Never' (B11 Amazon payroll cut, B15–B20 and C15–C20: Amazon, B2B, D2C, new POs, tax, interest, logistics, payroll stop dates), Nexxus proceeds (Except. rows 31–47) and Severance Payments AMZ (Except. row 15) at 0. Stored as the difference against the sale case, line by line; One-offs are handled by leaving the proceeds and AMZ severance items out. Formula fix: ONC Other Opex and KGP J+R Wirths, ATC, Other Opex (monthly on day 30) are paid in the week of 22 Feb 2027 (EOMONTH skips February).",
 'by':'Claude','updatedAt':'2026-12-07'}
json.dump(doc,open('ext/scen_full.json','w'),separators=(',',':'))
import os;print(os.path.getsize('ext/scen_full.json'))
