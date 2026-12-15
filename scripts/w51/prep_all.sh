#!/bin/bash
# WK51 prep: inputs -> w51_{sale,nos}_in.json and blanks; then model.sh
set -e; cd /tmp/w51
python3 prep51.py ext50/sale_ext_in.json w51_sale_in.json w50_sale_c.json >/dev/null
python3 prep51.py ext50/ns_ext_in.json w51_nos_in.json w50_nos_c.json >/dev/null
python3 - <<'P'
import json
for v in ('sale','nos'):
    f=f'/tmp/w51/w51_{v}_in.json';m=json.load(open(f));S={s['name']:s for s in m['sheets']}
    B={s['name']:s for s in json.load(open(f'/tmp/w51/bk0/w51_{v}_in.json'))['sheets']}
    for k,c in B['Consol. FCF']['cells'].items():
        if k[-2:]=='65' and k[:-2].isalpha(): S['Consol. FCF']['cells'][k]=c
    json.dump(m,open(f,'w'))
P
python3 prep51_ar.py w51_sale_in.json >/dev/null; python3 prep51_ar.py w51_nos_in.json >/dev/null
python3 fixyear51.py w51_sale_in.json w51_nos_in.json
python3 fixwk51.py w51_sale_in.json w51_nos_in.json
python3 fixdtc51.py w51_sale_in.json w51_nos_in.json
python3 fixstart51.py w51_sale_in.json w51_nos_in.json
python3 fixform51.py w51_sale_in.json w51_nos_in.json
# blanks = blank data rows from bk0 blanks + new Input + formula fixes
python3 - <<'P'
import json
for v in ('sale','nos'):
    a={s['name']:s for s in json.load(open(f'/tmp/w51/w51_{v}_in.json'))['sheets']}
    f=f'/tmp/w51/b51_{v}_in.json';m=json.load(open(f'/tmp/w51/bk0/b51_{v}_in.json'));S={s['name']:s for s in m['sheets']}
    S['Input']['cells']=a['Input']['cells']
    json.dump(m,open(f,'w'))
P
python3 fixyear51.py b51_sale_in.json b51_nos_in.json >/dev/null
python3 fixwk51.py b51_sale_in.json b51_nos_in.json
python3 fixdtc51.py b51_sale_in.json b51_nos_in.json
python3 fixstart51.py b51_sale_in.json b51_nos_in.json
python3 fixform51.py b51_sale_in.json b51_nos_in.json
