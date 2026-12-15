"""Builds the markdown bridge tables for D_business_logic.md from /tmp/audD/out/bridge.json. Read-only."""
import json
b=json.load(open('/tmp/audD/out/bridge.json'));E=['TUT','ILT','SMO','ONC','KGP','BOB','HTL']
R=[('Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB)','B'),('FX restatement of budget to model rates','fxadj'),('Documented case cuts (caseNote) at entity CM','cut_doc'),('Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec)','tutti_layer'),
('= Expected case EBITDA','exp'),('Case EBITDA built from weekly lines (K basis)','ebitda'),('UNEXPLAINED GAP (built − expected)','gap'),('App ebEnt "EBITDA of this case"','app'),
('Stock: COGS − supplier payments','stock'),('VAT / GST / import VAT','vat'),('2026 receivables collected (her file)','oar'),('Corporate tax','ct'),('Exceptionals','exc'),('Nexxus proceeds','nx'),
('Financing principal + interest','finint'),('Capital injection','fund'),('Sweeps / IC','ic'),('Δ cash 4 Jan–27 Dec 2027 (= app entity cash)','dcash'),('Residual (end − my calc)','residual')]
def val(r,k,app,j):
    if k=='B': return r.get('bud') if r.get('bud') is not None else (r['exp']-0 if r.get('exp') is not None and r.get('her_ebitda_preopex') is not None else None)
    if k=='app': return app['ebc'][j]
    if k=='finint': return r['fin']+r['int']
    if k=='dcash': return r['end']-r['start']
    return r.get(k)
out=[]
for cs in ['Base_NxOff','Up_NxOff','Base_NxOn','Up_NxOn','Down']:
    m=b[cs]['mine'];app=b[cs]['app']
    out.append('\n**%s** (USD\'000, FY27 = weeks 4 Jan–27 Dec 2027)\n'%cs.replace('_',' '))
    out.append('| Row | '+' | '.join(E)+' | Group |');out.append('|'+'---|'*(len(E)+2))
    for t,k in R:
        vs=[val(m[e],k,app,j) for j,e in enumerate(E)]
        tot=sum(v for v in vs if v is not None) if any(v is not None for v in vs) else None
        f=lambda v:'–' if v is None else ('**%+.0f**'%v if k=='gap' and abs(v)>300 else '%.0f'%v)
        out.append('| %s | '%t+' | '.join(f(v) for v in vs)+' | %s |'%f(tot))
open('/tmp/audD/out/tables.md','w').write('\n'.join(out));print('\n'.join(out)[:3000])
