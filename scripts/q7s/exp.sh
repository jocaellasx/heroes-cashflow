# usage: exp.sh <simdir> <outprefix>
cd /tmp/stk/sc; for p in "0 {}" '1 {"nexxus":true}' '2 {"flexport":true}'; do set -- $p; NODE_PATH=$(npm root -g) VIEWS=sale,upside,harvest LEV="$2" OUT=${OUTP}_$1.json node /tmp/stk/fix10/aud4_14.js $SIM /home/user/pub140/index.html > ${OUTP}_$1.log 2>&1 & done; wait
