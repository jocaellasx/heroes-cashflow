#!/bin/bash
set -e
cd /tmp/w51
python3 carry51.py
python3 absorb.py
python3 iltjan51.py
python3 ph51.py >/dev/null
python3 tutitems51.py >/dev/null
python3 ovr51.py
python3 assemble.py >/dev/null
rm -rf bis/nokgp; cp -r sim51 bis/nokgp; rm -f bis/nokgp/items/adj-kgp-share-*-w51.json
(cd /tmp/stk/sc; NODE_PATH=$(npm root -g) VIEWS=sale,upside LEV={} OUT=/tmp/w51/bis/nokgp.json node /tmp/stk/fix10/aud4_14.js /tmp/w51/bis/nokgp p4.html)
python3 kgpshare51.py
python3 assemble.py
rm -f sim51/items/adj-livenet-*.json
(cd /tmp/stk/sc; NODE_PATH=$(npm root -g) VIEWS=sale,upside,harvest LEV={} OUT=/tmp/w51/bis/nonet.json node /tmp/stk/fix10/aud4_14.js /tmp/w51/sim51 p4.html >/dev/null)
python3 newnet51.py
python3 assemble.py
rm -rf bis/nocov; cp -r sim51 bis/nocov; rm -f bis/nocov/items/adj-ilt-cover3-*-w51.json
(cd /tmp/stk/sc; NODE_PATH=$(npm root -g) VIEWS=sale,upside,harvest LEV={} OUT=/tmp/w51/bis/nocov.json node /tmp/stk/fix10/aud4_14.js /tmp/w51/bis/nocov p4.html >/dev/null)
python3 iltcov51.py
python3 iltapply51.py
python3 assemble.py
python3 sw51.py
python3 assemble.py
cp /tmp/w51/rec/recon_2026-12-14.json /tmp/w51/sim51/recon/2026-12-14.json
