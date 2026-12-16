# Backtest vs 2026 + rules model (branch rules-backtest)

Joanna 16 Dec 2026: "haz esto pero hazlo aparte no toques lo que tenemos ahora".
Nothing here touches the live dashboard or its db.

Sources
- data/bal_me.json: month-end bank balances per entity (USD), tracker_14dec.xlsx "Bank Balances" (Total rows per bank).
- data/pd2026.json, pd_act_vs_cim.json: Portfolio Dashboard Oct 2026 GBP (Drive 1-owE9rpZNy9Zyipap9v0zGtWJgGpVYd9sA119DWTAaw), brand P&L, 2026 actuals (Jan-Oct) vs "2026 CIM / 4+8" forecast.
- Her WK49 model (upload 27668e4b) sheet "Bridge Detail": 2026 group EBITDA -> cash bridge (USD k), reconciled to bank.

Test 1 (P&L forecast error, 6-month horizon): May-Oct 2026 actual vs CIM 4+8.
Test 2 (13-week cash forecast error): her weekly models WK10..WK38 vs bank balances (needs xlsx uploads; Drive export >10MB refused).
Test 3 (EBITDA -> cash conversion): 2026 bridge, NWC monthly swings.
