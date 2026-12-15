set -e
cd /tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/wk50
python3 ext/fixwk.py ext/ns_ext.json ext/ns_ext_in.json
node --max-old-space-size=7000 compute.js ext/sale_ext_in.json ext/sale_ext_c.json > ext/csale.log 2>&1 &
node --max-old-space-size=7000 compute.js ext/ns_ext_in.json ext/ns_ext_c.json > ext/cns.log 2>&1 &
wait; cat ext/csale.log ext/cns.log
cd ..; for v in sale nos; do for s in seed seed2 seed3; do python3 wk50/ext/${s}_$v.py > wk50/ext/$v.$s.log 2>&1; done; done; cd wk50
python3 ext/mkdelta.py | tail -2
python3 ext/merge.py
python3 ext/items.py
rm -rf live18; cp -r live16 live18; rm -rf live18/items; cp -r live17full/items live18/items
for c in weeks entdetail scen src; do cp live18_new/$c/2026-12-07.json live18/$c/ 2>/dev/null || (mkdir -p live18/$c; cp live18_new/$c/2026-12-07.json live18/$c/); done
cp live18_new/items/*.json live18/items/
node t/scn.js live18 dashboard_v57.html > ext/scn18.txt 2>&1
echo DONE
