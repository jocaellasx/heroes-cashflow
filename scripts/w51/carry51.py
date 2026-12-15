# Carry the WK50 dashboard items into WK51 (week 2026-12-14); same rules as carry50 + id suffix -w51 + eline re-index by label
import json,glob,re,collections
W0='2026-12-14';OLD='2026-12-07';N=55
base=json.load(open('/tmp/w51/out/sale/base.json'))
ED=json.load(open('/tmp/w51/out/sale/entdetail.json'))['entities']
EDO=json.load(open('/tmp/ffa/sim3/entdetail/2026-12-07.json'))['entities']
w50=json.load(open('/tmp/ffa/sim3/weeks/2026-12-07.json'))
its={}
for f in glob.glob('/tmp/ffa/sim3/items/*.json'):
    d=json.load(open(f))
    if d.get('week')==OLD: its[d['id']]=d
LOG=[];MAP={}
END='2027-12-27'
fut=lambda d:{k:v for k,v in (d or {}).items() if W0<=k<=END}
def nid(o):
    if o.endswith('-w50'): return o[:-4]+'-w51'
    if o.startswith('w50-'): return 'w51-'+o[4:]
    if '-w50-' in o: return o.replace('-w50-','-w51-')
    return o+'-w51'
nb={'exc':[],'tax':[]};bkey={}
for k in ('exc','tax'):
    for i,b in enumerate(base[k]):
        b=dict(b);b['id']=f'w51-{k}-{i+1:02d}';b['week']=W0
        b['pay']=fut(b['pay'])
        if k=='exc' and not b.get('cat'):b['cat']='Other'
        nb[k].append(b);bkey[(k,b['e'],b['label'])]=b
old_base={b['id']:b for k in ('exc','tax') for b in w50['base'][k]}
out={b['id']:dict(b) for k in ('exc','tax') for b in nb[k]}
# a WK50 base row with no WK50 item was deleted on the page: keep it deleted
for ob in old_base.values():
    if ob['id'] not in its:
        k='tax' if '-tax-' in ob['id'] else 'exc';nbase=bkey.get((k,ob['e'],ob['label']))
        if nbase and nbase['id'] in out: del out[nbase['id']];LOG.append(f"{ob['id']} deleted in WK50: {nbase['id']} not recreated ({ob['label']})")
def reidx(el,e):
    cat,idx,lab=el['cat'],el['idx'],el['label']
    old=EDO[e]['lines'].get(cat,[]);occ=sum(1 for l in old[:idx] if l['label']==lab)
    new=ED.get(e,{}).get('lines',{}).get(cat,[]);hits=[i for i,l in enumerate(new) if l['label']==lab]
    if len(hits)>occ: return hits[occ]
    return None
def fixsplit(x):
    if not x.get('split'):return
    for s in x['split']:
        if 'v' in s: s['v']=fut(s['v'])
        if 'lv' in s: s['lv']=fut(s['lv'])
for oid,it in sorted(its.items()):
    ob=old_base.get(oid)
    if ob:
        k=it['kind'];nbase=bkey.get((k,ob['e'],ob['label']))
        edited=not(ob.get('pay')==it.get('pay') and ob.get('label')==it.get('label') and not it.get('removed') and all(ob.get(k)==it.get(k) for k in ('scen','hscen','gscen','lever')))
        if nbase and not edited:
            MAP[oid]=nbase['id'];LOG.append(f"{oid} -> {nbase['id']} model value ({it['label']})");continue
        f=fut(it.get('pay'))
        if nbase:
            x=json.loads(json.dumps(it));x['id']=nbase['id'];x['week']=W0;x['pay']=f
            if 'lcpay' in x:x['lcpay']=fut(x['lcpay'])
            x['carriedFrom']=oid;out[x['id']]=x;MAP[oid]=x['id']
            LOG.append(f"{oid} -> {x['id']} kept your edit ({it['label']})")
        else:
            if f:
                x=json.loads(json.dumps(it));x['id']=nid(oid)+'-x' if not oid.endswith('-x') else nid(oid);x['week']=W0;x['pay']=f;x['carriedFrom']=oid
                if 'lcpay' in x:x['lcpay']=fut(x['lcpay'])
                out[x['id']]=x;MAP[oid]=x['id']
                LOG.append(f"{oid} model row gone, edit has future payments, carried as {x['id']}")
            else: LOG.append(f"{oid} ({it['label']}) only in past weeks: dropped")
        continue
    x=json.loads(json.dumps(it));x['week']=W0;n=nid(oid);x['id']=n;x['carriedFrom']=oid
    if x.get('mode')=='set':
        x['set']=fut(x.get('set'));x['lcset']=fut(x.get('lcset'))
    if x.get('eline'):
        ni=reidx(x['eline'],x['e'])
        if ni is None: LOG.append(f"{oid} line '{x['eline']['label']}' not found in WK51 {x['e']} {x['eline']['cat']}: dropped");continue
        if ni!=x['eline']['idx']: LOG.append(f"{oid} eline idx {x['eline']['idx']} -> {ni}")
        x['eline']['idx']=ni
        if x.get('mode')=='set': out[n]=x;MAP[oid]=n;continue
        x['pay']={};out[n]=x;MAP[oid]=n;continue
    if x.get('mode') in ('set',):
        out[n]=x;MAP[oid]=n;continue
    if x.get('mode')=='idf':
        out[n]=x;MAP[oid]=n;LOG.append(f"{oid} carried (HSBC ID, balance to update)");continue
    f=fut(x.get('pay'))
    fixsplit(x)
    if not f and not any(s.get('v') for s in x.get('split') or []):
        LOG.append(f"{oid} ({x.get('label')}) no future payments: dropped");continue
    x['pay']=f
    if 'lcpay' in x:x['lcpay']=fut(x['lcpay'])
    if x.get('ovr') and not f: continue
    out[n]=x;MAP[oid]=n
json.dump(nb,open('/tmp/w51/s/base51.json','w'),separators=(',',':'))
json.dump(list(out.values()),open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
json.dump(MAP,open('/tmp/w51/s/idmap.json','w'))
open('/tmp/w51/s/carry.log','w').write('\n'.join(LOG))
print(len(its),'WK50 items ->',len(out),'WK51 items;',collections.Counter(l.split(' ')[-1] if 'dropped' in l else 'ok' for l in LOG))
