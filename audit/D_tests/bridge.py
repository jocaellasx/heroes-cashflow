"""D-workstream independent EBITDA-to-cash bridge, built from the weekly entity lines dumped by dump.js
(not from the app's ebEnt). Read-only. Usage: python3 -I bridge.py [dumpdir] > out.txt ; writes /tmp/audD/out/bridge.json
FY27 window = weeks starting 4 Jan 2027 .. 27 Dec 2027 (same convention as the app, so that end cash is comparable).
Definitions (independent of ebEnt):
  gross collections G = cobros lines excl. VAT/GST lines and excl. 'TUT- ILT'
  VAT in collections = explicit (+) VAT/GST lines; TUT UK VAT inside receipts: estimate = 1/6 of UK-domestic lines (sensitivity shown)
  opening AR (ONC/KGP/BOB, her file) when her file applies (Nexxus off / Downside)
  stock purchases P = pos lines excl. financing (HSBC/FXPC/Shopify/loan bond/ID facility) and import VAT
  COGS = K x gross collections incl VAT, excl. 2026 opening AR (K = owner's stock-only ratios; K was calibrated as FY27 budget COGS / Base gross collections)
  costs = log+mkt+opex (+oth) excl. VAT/GST lines
  case EBITDA (cash proxy) = net revenue - COGS + costs
Expected case EBITDA = FY27 budget (EBE27, legal entity) restated at the model's FX + documented case cuts (caseNote) ;
  ONC/KGP/BOB = owner's v3 file (inputs/up22/her.json) at K, minus model 3PL/opex.
"""
import json,sys,os,re
DD=sys.argv[1] if len(sys.argv)>1 else '/tmp/audD/dump'
EBE=json.load(open('/tmp/audD/EBE27.json'))
HER=json.load(open('/home/user/heroes-cashflow/inputs/up22/her.json'))
K={'TUT':.487,'ILT':.465,'SMO':.443,'ONC':.39,'KGP':.435,'BOB':.58}
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I)
IV=re.compile(r'import vat|import gst',re.I);VAT=re.compile(r'(^|\W)(vat|gst)(\W|$)',re.I)
UKX=re.compile(r'export|smyth|ireland|exhibitions|vat|returns|commission|comission|tutti\.com',re.I)
CT=re.compile(r'income tax|corporat|corp\.? ?tax|^HTL TAX',re.I)
BUDFX={'TUT':1.342630597,'HTL':1.342630597,'ILT':1.342630597/1.8989}  # USD per GBP / per AUD used in bud_gbp.xlsx
ENTS=['TUT','ILT','SMO','ONC','KGP','BOB','HTL']
def fy(W): return [i for i,w in enumerate(W) if '2027-01-01'<=w<='2027-12-31']
def T(v,yi): return sum((v[i] or 0) for i in yi) if v else 0
def her(e,key,a='2027-01-01',b='2027-12-31',upto=None):
    s=0
    for k,v in HER[e].items():
        if key(k):
            s+=sum(x for w,x in v.items() if a<=w<=b and (upto is None or w<upto))
    return s
def run(case):
    d=json.load(open(os.path.join(DD,case+'.json')));W=d['W'];yi=fy(W);i0,i1=yi[0],yi[-1]
    fx=d['fx'];herOn=(d['scen']=='nosale') or not d['lev'].get('nexxus')
    items=d['items'];out={}
    def itot(f,e):
        s=0
        for it in items:
            if it['e']!=e or not f(it):continue
            s+=sum(v for w,v in (it['pay'] or {}).items() if '2027-01-01'<=w<='2027-12-31' and w in W)
        return s
    for e in ENTS:
        x=d['ent'][e];c=x['cats'];L=x['lines']
        cat={k:T(v,yi) for k,v in c.items()}
        g=lambda k:cat.get(k,0)
        r={}
        cob=L.get('cobros',[]);G=vin=ukdom=icl=0
        for l in cob:
            t=T(l['v'],yi)
            if VAT.search(l['label']):vin+=t
            elif l['label']=='TUT- ILT':icl+=t
            else:
                G+=t
                if e=='TUT' and not UKX.search(l['label']):ukdom+=t
        r['lines_vs_cat_cobros']=g('cobros')-(G+vin+icl)
        G+=r['lines_vs_cat_cobros']  # any line/cat residual kept in gross (shown)
        ukv=ukdom/6 if e=='TUT' else 0
        oar=her(e,lambda k:k.startswith('Opening receivables')) if (e in HER and herOn) else 0
        fin=imp=0
        for l in L.get('pos',[]):
            t=T(l['v'],yi)
            if FIN.search(l['label']):fin+=t
            elif IV.search(l['label']):imp+=t
        P=g('pos')-fin-imp
        vc=0
        for k in ['log','mkt','opex']:
            for l in L.get(k,[]):
                if VAT.search(l['label']):vc+=T(l['v'],yi)
        costs=g('log')+g('mkt')+g('opex')+g('oth')-vc
        nx=itot(lambda it:it['kind']=='exc' and it.get('cat')=='Nexxus proceeds',e)
        ct=itot(lambda it:it['kind'] in('tax','tim') and CT.search(it.get('label') or ''),e)
        Gc=g('cobros')  # gross collections incl VAT (basis of K)
        netrev=G+icl-ukv-oar
        cogs=K.get(e,0)*(Gc-oar)  # 2026 AR collected in 2027 carries no 2027 COGS
        ebitda=netrev-cogs+costs
        stock=cogs+P   # P negative
        vat=vin+ukv+vc+imp+(g('tax')-ct)
        r.update(dict(G=G,vin=vin,ukv=ukv,ukdom=ukdom,oar=oar,netrev=netrev,cogs=-cogs,costs=costs,ebitda=ebitda,P=P,stock=stock,vat=vat,ct=ct,
            exc=g('one')-nx,nx=nx,fin=fin,int=g('int'),fund=g('fund'),ic=g('ic'),log=g('log'),mkt=g('mkt'),opex=g('opex'),oth=g('oth'),imp=imp,vc=vc,tax=g('tax')))
        start=x['bop'][i0];end=x['eop'][i1];r['start']=start;r['end']=end
        r['calc']=start+ebitda+stock+vat+oar+ct+r['exc']+nx+fin+r['int']+r['fund']+r['ic']
        r['residual']=end-r['calc']
        # expected EBITDA
        B=EBE.get(e);exp=None;notes=[]
        if B:
            bud=sum(sum(v) for v in B.values());rate=(fx.get('GBP') if e in('TUT','HTL') else fx.get('AUD') if e=='ILT' else None)
            f=rate/BUDFX[e] if rate else 1.0
            r['bud']=bud;r['bud_fx']=bud*f;r['fxadj']=bud*f-bud
            rev=[v*f for v in B['rev']];cm=1-(-sum(B['cogs'])/sum(B['rev'])) if sum(B['rev']) else 0
            cut=0
            up=d['up'];down=d['scen']=='nosale'
            if e=='TUT' and not up and not down: cut=-0.05*sum(rev[0:3])*cm;notes.append('Base: Q1 -5%')
            if e=='SMO' and not down: 
                cut=-0.05*sum(rev[0:3 if up else 6])*cm;notes.append('Q1 -5%' if up else 'H1 -5%')
            r['cut_doc']=cut;exp=bud*f+cut
            if down and e!='HTL': exp=None;notes.append('Downside: 2026 level from April (no budget-based expectation)')
            r['bud_rev_fx']=sum(rev);r['bud_costs_fx']=(sum(B['log'])+sum(B['mkt'])+sum(B['ovh']))*f;r['cm']=cm
        elif e in HER:
            if herOn:
                rec=her(e,lambda k:'receipts' in k)
                mk=her(e,lambda k:'marketing' in k or 'PPC' in k);fl=her(e,lambda k:'fulfilment' in k)
                r['her_ebitda_preopex']=rec*(1-K[e])+mk+fl
                r['her_ebitda_preopex_K42']=rec*(1-.42)+mk+fl if e=='ONC' else None
                r['her_pos']=her(e,lambda k:'PO' in k)
                exp=r['her_ebitda_preopex']+ (g('log')+g('opex')+g('oth'))
                tl=itot(lambda it:it['kind']=='adj' and ('tutti' in it['id'] or 'ic-tut-stock' in it['id']),e)
                r['tutti_layer']=tl;exp+=tl
                if abs(tl)>0.5: notes.append('plus Tutti Amazon EU/US layer (payouts - PPC - stock at Tutti cost) %.0f'%tl)
                notes.append('her v3 file at K, less model 3PL/opex')
        r['exp']=exp;r['gap']=(ebitda-exp) if exp is not None else None;r['notes']=notes
        out[e]=r
    eb={row['k']:row['v'] for row in d['ebE']['rows']}
    cols=d['ebE']['cols']
    return out,eb,d
if __name__=='__main__':
    cases=sys.argv[2].split(',') if len(sys.argv)>2 else ['Base_NxOff','Up_NxOff','Base_NxOn','Up_NxOn','Down']
    allr={}
    for cs in cases:
        o,eb,d=run(cs);allr[cs]={'mine':o,'app':eb}
        print('\n=== ',cs)
        hdr='%-5s'+'%9s'*14
        print(hdr%('ent','budget','bud@FX','docCut','expEBITDA','myEBITDA','GAP','appEBITDA','stock','VAT','AR26','CT','exc','nx','fin+int'))
        for j,e in enumerate(ENTS):
            r=o[e];f=lambda k:('%9.0f'%r[k]) if r.get(k) is not None else '%9s'%'-'
            print('%-5s'%e+f('bud')+f('bud_fx')+f('cut_doc')+f('exp')+f('ebitda')+f('gap')+'%9.0f'%eb['ebc'][j]+f('stock')+f('vat')+f('oar')+f('ct')+f('exc')+f('nx')+'%9.0f'%(r['fin']+r['int']))
        print('%-5s'%'chk','residual end-calc per entity:',[round(o[e]['residual'],1) for e in ENTS])
    json.dump(allr,open('/tmp/audD/out/bridge.json','w'),default=str)
