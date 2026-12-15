#!/bin/bash
# full model rebuild after prep: (prep51 + prep51_ar + fixyear51 on inputs first) compute -> seeds -> mkdelta -> mksrc -> pipe
set -e; cd /tmp/w51
for v in sale nos; do node compute.js w51_${v}_in.json w51_${v}_c.json > c51${v:0:1}.log 2>&1 & node compute.js b51_${v}_in.json b51_${v}_c.json > b51${v:0:1}.log 2>&1 & done; wait
tail -n1 c51s.log c51n.log b51s.log b51n.log
for v in sale nos; do for s in seed seed2 seed3; do python3 ${s}_${v}.py >/dev/null; python3 b_${s}_${v}.py >/dev/null; done; done
python3 mkdelta.py >/dev/null
python3 mksrc51.py | head -1
./pipe.sh
