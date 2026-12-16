"""16 Dec: reconcile EBITDA tab 'Unexplained vs budget' per entity: month gaps by component, Jan-Feb vs Mar-Dec."""
import json,sys,re
R=json.load(open(sys.argv[1]));PAGE=sys.argv[2]
EBE=json.loads(re.search(r'const EBE27=(\{.*?\});',open(PAGE).read()).group(1))
F={'TUT':1.2935/1.342630597,'ILT':0.65352/0.7024348669,'SMO':1.0}
for c in sys.argv[3:]:
  M=R[c]['M'];P=M['P']
  for e in ('TUT','ILT','SMO'):
    B=EBE[e];f=F[e];EP=M['EP'][e];L=M['L'][e]
    acc={'JF':[0]*6,'MD':[0]*6}
    for m in range(12):
      idx=P[m]['idx'];T=lambda a:sum(a[i] for i in idx)
      logv=sum(T(l['v']) for l in L.get('log',[]) if not re.search(r'^(\(\+\) )?(VAT|GST)$',l['label']))
      p=EP[m]
      g=[p['net']-B['rev'][m]*f, p['cogs']-B['cogs'][m]*f, logv-B['log'][m]*f, p['mk']-B['mkt'][m]*f, (p['costs']-p['mk']-logv)-B['ovh'][m]*f]
      g.append(sum(g))
      k='JF' if m<2 else 'MD'
      acc[k]=[a+b for a,b in zip(acc[k],g)]
    fy=[a+b for a,b in zip(acc['JF'],acc['MD'])]
    print(f"{c:16} {e} gap vs budget (rev, cogs, log, mkt, ovh, EBITDA):  JF {[round(x) for x in acc['JF']]}  MarDec {[round(x) for x in acc['MD']]}  FY {[round(x) for x in fy]}")
