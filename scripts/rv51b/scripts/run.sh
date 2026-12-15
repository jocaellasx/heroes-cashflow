#!/bin/bash
# rebuild + recalc + check the 3 WK51 board workbooks into /tmp/rv51b
set -e; cd /tmp/rv51b; export NODE_PATH=$(npm root -g)
XJS=/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/xl/node_modules/exceljs/dist/exceljs.min.js
for s in sale upside harvest; do SCEN=$s HZ=Y27 node /tmp/stk/build_board_h.js /tmp/w51/sim51 /tmp/stk/sc/p4.html $XJS /tmp/rv51b/b_$s.xlsx; done
mkdir -p r; soffice --headless --calc --convert-to xlsx --outdir /tmp/rv51b/r b_sale.xlsx b_upside.xlsx b_harvest.xlsx
for s in sale upside harvest; do mv r/b_$s.xlsx b_${s}_r.xlsx; echo "######## $s"; python3 -W ignore scripts/chk.py b_$s.xlsx b_${s}_r.xlsx; done; rmdir r
