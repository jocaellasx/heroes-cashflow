cd /tmp/amzq2; rm -rf nosw; cp -r sim nosw; rm nosw/items/ic-mesw-*-w51.json
cd /tmp/stk/sc; for p in "4 {}" '5 {"nexxus":true}' '6 {"flexport":true}'; do set -- $p; NODE_PATH=$(npm root -g) VIEWS=sale,upside,harvest LEV="$2" OUT=/tmp/amzq2/p_new_$1.json node /tmp/stk/fix10/aud4_14.js /tmp/amzq2/nosw /home/user/pub140/index.html > /tmp/amzq2/p_new_$1.log 2>&1 & done; wait
cd /tmp/amzq2; python3 sw2.py new >/dev/null 2>&1; python3 swapply.py | tail -1
cd /tmp/stk/sc; for p in "_ {}" 'nexxustrue {"nexxus":true}' 'flexporttrue {"flexport":true}' 'shopifytrue {"shopify":true}'; do set -- $p; n=$1; [ "$n" = "_" ] && n=""; NODE_PATH=$(npm root -g) VIEWS=sale,upside,harvest LEV="$2" OUT=/tmp/amzq2/f_$n.json node /tmp/stk/fix10/aud4_14.js /tmp/amzq2/sim /home/user/pub140/index.html > /tmp/amzq2/f_$n.log 2>&1 & done; wait
cd /tmp/amzq2; python3 -c "
import json
K={'ONC':.62,'KGP':.61,'BOB':.56}
for l in ['','nexxustrue','flexporttrue']:
 A=json.load(open(f'/tmp/w13/f_{l}.json'));B=json.load(open(f'f_{l}.json'))
 for k in ['sale_budget','upside_budget','harvest_budget']:
  a=A[k];b=B[k];W=b['W'];lo=min(b['eop'])
  m=[j for j,w in enumerate(W) if w>='2027-01-04']
  pc=sum(sum(b['ent'][E]['cats']['cobros'][j] for j in m)*(1-K[E])+sum(b['ent'][E]['cats'][c][j] for j in m for c in('mkt','log')) for E in K)
  print(l or 'off',k[:7],'Dec27',round(a['eop'][-1]),'->',round(b['eop'][-1]),'low',round(min(a['eop'])),'->',round(lo),W[b['eop'].index(lo)],'PC3',round(pc),{E:round(min(b['ent'][E]['eop'])) for E in ['ONC','KGP','BOB','HTL']})
"
