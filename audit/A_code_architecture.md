# A. Code and architecture audit: Heroes Cash Flow v189 (frozen)

Auditor: independent adversarial review (Claude, agent A), 15 Dec 2026. Protocol: docs/AUDIT_PROTOCOL.md §2, 4, 6–10, 12, 15, 18, 21.
Subject: `audit/frozen_v189/index.html` (SHA-256 `16eb9f43…6260`, matches MANIFEST.sha256) and `audit/frozen_v189/db/` (1,797 items; WK51 = week doc `2026-12-14`, 773 items).
Nothing in the subject or the database was modified. Nothing was published.

**Conclusion for this workstream: NOT APPROVED.** The direct weekly cash roll is arithmetically consistent at entity and group level, and it reproduces the README baseline. But:
- The EBITDA-to-cash bridges balance by construction, and one of them shows the same EBITDA in every case.
- Consolidated-line classification silently falls back to the wrong line.
- Scenario state leaks into the "no-sale" comparison.
- Sweeps are not computed by the engine.
- The board Excel drops its own control row when the data does not tie.

## 0. Method and reproducibility

- I extracted the JS (one script, 544 KB, 3,342 lines, 231 `function` declarations plus about 300 arrow functions) and read every calculation path.
- I ran the page headless with Playwright:
  - The page is the frozen v189 plus only the read-only `__cfX` hook. Build script: `audit/A_tests/build_hooks_page.py`. Harness: `audit/A_tests/h.js`.
  - Every test script in `audit/A_tests/*.js` runs from `/tmp/audA/s` with `NODE_PATH=$(npm root -g)`.
- **Warning about the supplied harness.** `engine/page_with_hooks.html` is **not v189**. Besides `__cfX`, it carries the pending Shopify fix: `shpOv`, the `SHPC` cache, a `localStorage("cf-shprcv")` override, and a changed `shpw` handler. Outputs of `engine/run_cases.js` are therefore outputs of a different program than the one audited (see A-028).
- Reproduction of the README baseline, group closing cash at w/c 27 Dec 2027, with my frozen-v189 harness:

| Base, Nexxus off | Upside, Nexxus off | Base, Nexxus on | Upside, Nexxus on | Downside |
|---|---|---|---|---|
| 11,972 | 12,662 | 10,208 | 9,820 | 8,257 |

  This matches the README (11,973 / 12,662 / 10,209 / 9,820 / 8,258) to within rounding. It proves reproducibility, not correctness.

---

## 1. Architecture map

### 1.1 Data loading and state

- **`boot()`** subscribes with `onSnapshot` to the collections weeks, items, entdetail, src, scen, recon, months, notes and `settings/main`.
  - It filters with `valid()` and `validItem()`. Invalid docs are silently dropped; `validItem` requires `kind` in {exc, tax, adj, ic, upl, fund, tim, memo} and an object `pay`.
- **Global state is one mutable object, `St`.**
  - `St.items` is the case-filtered view; `St.__s.rI` is the raw list.
  - `St.weeks` and `St.entdetail` are replaced by scenario-adjusted copies when the case is no-sale.
- **Loaders.** `loadPack(db,file)` plus `ld4…ld24`, and the unnamed `load_w51.json` / `load_w51c.json` triggers. When a writer opens the page, they fetch `load_w51*.json` from the page's origin and `set()` every op into the db, one at a time, with retries. A trigger fires on the presence or absence of item ids or item content (see A-016).
- **`saveItem`, `delItem`, `saveNote`, `q()`:** an optimistic local update, then a db write. There is no rollback (A-017).

### 1.2 Calculation engines

| # | Engine | Functions | Inputs | Outputs | Depends on |
|---|---|---|---|---|---|
| E1 | Scenario and item visibility | `scenSync`, `itVis`, `hHid`, `lvHid`, `gHidIn`, `nxSide`, `nxOffNow`, `saleOnly`, `scenDoc`, `scenEd`, `caseVis`, `curCase`, `CASES`, `caseKey`, `levLoad` | `St.scen`, `harv`, `up`, `bleed`, `lev`, `levBy`, `grow`; item fields `scen`, `hscen`, `gscen`, `lever`, `leverOff`, `nxf`, `e`/`from`/`to`; `scen/<week>` (fc/ent deltas and `saleOnly` rules) | Filtered `St.items`; scenario-adjusted `St.weeks` and `St.entdetail` (cache `S.cache`, key `S.key`) | Every view |
| E2 | Direct weekly cash (group and entity) | `C(doc)` (memo `memo`, key `doc.id\|scen\|H`, plus sig = JSON of `itemsOf(doc)`) | `doc.forecast` (sections/lines/by, net, opfcf, bop, eop, entities), `doc.base.exc/tax` (subtracted), `doc.cfix`, `entdetail` cats/lines, visible items (pay, split, line, nline, eline, sec, kind) | `X.fc` (sections, net, opfcf, bop, eop, entities.bop/eop/flow), `X.ed` (entity cats/lines), `X.dG` | E1, E3 |
| E3 | Entity line rules and HSBC ID facility | `elPays` (memo `elMemo`), `ruleSched`, `schedPays`, `elIdx`, `elModel`, `idfSched`, `idfTerm`, `IDF_TERMS`, `custName` | `adj` items with `eline` (mode man/rule/set) or `mode:"idf"` | Per-item weekly pay = assumption − model line; IDF draw/repay schedule | entdetail lines |
| E4 | Horizon extension | `extendDoc` (memo `extMemo`) | doc weeks shorter than `HZ_END` 2027-12-27 | Extended doc: average of the last 13 weeks; dead-entity zeroing; `__ext` plug line; `loanEnd` cap | E2. Not active for WK51 (55 weeks), active for older docs |
| E5 | Timing moves | `timPay`, `timAs`, `excIts` | `tim` items (amt, fcw, w, type) | pay | E2 |
| E6 | Transfers and sweeps planner | `planTransfers`, `flowX`, `entMin`, `closedFrom`, `trDis`, `NO_DONOR` | `X.fc.entities.eop`, `ed.cats`, settings `entityMin`/`minCash`, notes `trx:` | Recommended deficit transfers (not cash unless booked), gaps, group funding gap, list of forecast sweeps | E2. It does **not** compute surplus sweeps (A-007) |
| E7 | "Where the cash goes" | `wcData`, `wcPeriods`, `wcOpt`, `wcFam`, `WC_P` | X, items exc/tim/fund/tax | Rows nx, fund, exc, TUT/ILT/SMO ops, sold, htl, htltax, plus **residual `oth`** | E2 |
| E8 | EBITDA to cash, close-bridge format | `ebData`, `ebTable`, `eb26`, `bridgeLive`, `xlLive` | `ed` cats/lines, **hard-coded `EBE27`**, tax items (`EB_CT` regex), exc items (Nexxus), months[0].bridge/wc | Rows ct, ebitda, nwc (plug), fin, exc, nx, int, fund, ic; calc; **`un` = end − calc** | E2 |
| E9 | EBITDA to cash by legal entity | `ebEnt` (exposed as `__cfEbE`) | `ed` cats/lines, **`EBE27`, `HERB`, `STK_K`**, regexes FIN, IVAT, VATL, UKX, `EB_CT`; `fc.entities` bop/eop | Per-entity start, eb0, sv, cv, ebc, nwc (stk, vat, ar), ct, exc, nx, fin, int, fund, ic, calc, end, **`un`** | E2 |
| E10 | Stock and cover | `stkData`, `stkCov`, `stkCogsAvg`, `stockChart`, `stkSection` | **`STK26`** (2026 NetSuite, hard-coded), **`STK_K`**, `ed` cobros cats and pos lines | Monthly stock, purchases, COGS and cover per entity and group | E2 |
| E11 | Levers and case comparison | `caseLive` (`CASELIVE`), `levEop`, `levImpact` (`LEVIMP`), `altView`, `altGroupEop`, `altExc`, `altSteps`, `ovData`, `caseNote` | `St` mutated temporarily (scen, harv, up, bleed, lev, horizon), then restored in `finally` | Other cases' group eop, steps and exceptionals; lever impacts | E1, E2, E4 |
| E12 | Nexxus | `nxData`, `nxTerms`, `nxSchedule`, `nxItems`, `nxIds`, `nxNorm`, `nxRead`, `vNexxus`, `NX_ENTS`, `NX_PAY` | `exc` items with cat "Nexxus proceeds" / "Sanlucar fees" (and their `nxt` terms), `doc.nexxus` rows (static), HTL payroll line | Deal table; Apply rewrites proceeds items | E1, E2 |
| E13 | Shopify loan | `shpItem`, `shpApply`, `shpUI` | `fund` item with `shp` {rcv, aud, fee, pct, d2c snapshot}, `fx` | `lcpay` and `pay` | Static D2C (A-014) |
| E14 | Reconciliation and version comparison | `rcA`, `rcVersions`, `rcVer`, `fcCmp` (`cmpMemo`), `rcFF`, `rcF`, `vReconD`, `vRecon`, `openingRecon`, `lineRecon`, `prevForecast`, `align` | recon/<week> (actual vs forecast), previous week docs recomputed with C(pv) | Previous vs new by entity, category and line; opening reconciliation | E2 under **current** scenario (A-029) |
| E15 | Board, Excel and PDF | `boardXLSX` (Consol. FCF, entity, Overview, Transfers, Nexxus, Where, EBITDA, Stock sheets), `modelXLSX` (hidden), `summaryPDF`, `boardHTML`, `tie`, `putF`, `addCharts`, `fixXLSX` | X, ovData, wcData, ebTable, ebEnt, stkData, planTransfers, altView | xlsx with formulas **only where `tie()` passes** (A-008) | All |

### 1.3 Dependency map for the key outputs

**Group closing cash, `X.fc.eop[i]`:**
1. Start from `weeks/<id>.forecast.eop` (the model's closing, taken as given).
2. Add the cumulative `dG`.
3. `dG[i]` = Σ over visible items (exc, tax, adj, tim, fund, included upl, but **not ic**) of `pay[week]` − Σ `doc.base.exc/tax` pay, plus `cfix` deltas from `cashFrom`.
4. In no-sale or Nexxus-off cases, `scen/<id>.fc.net` is added cumulatively first (`scenDoc`).

There is **no** independent rebuild from receipts and payments: the opening and every model week are trusted. Net and section lines are updated in parallel, but the closing does not derive from them, so they can diverge (A-009).

**Entity closing cash, `fc.entities[e].eop`:**
1. Model `entities[e].eop` (or `scenDoc` with `scen.ent[e].flow`).
2. Plus the cumulative `dE[e]`, where `dE[e]` = items with `e` (and, for ic items, −a for `from` and +a for `to`).
3. Category detail is `X.ed[e].cats`, updated with the same amounts (split parts), only if the category exists.

**Lowest point:** `Math.min(fc.eop)` over the horizon shown (13 weeks or Y27). It is computed in several views (vSummary, ovData, wcData `low`, levImpact). In `levImpact`, "lowest point impact" is low(on) − low(off) at **different weeks**.

**EBITDA-to-cash rows:**
- `ebEnt` is built from: `X.ed[e].cats/lines` (after items), the hard-coded `EBE27[e]` (budget), `HERB` (Amazon brands file), `STK_K` (cost ratios), label regexes (FIN, IVAT, VATL, UKX, `EB_CT`), tax items, Nexxus exc items, and `fc.entities[e].bop[i0]` / `eop[i1]`, where i0 = first week ≥ 2027-01-01 (4 Jan) and i1 = last week ≤ 2027-12-31 (27 Dec).
- `ebData` uses the same `ed` aggregated by **week-start month**, plus `EBE27` for TUT, ILT, SMO and HTL, plus all non-financing cash of ONC, KGP and BOB as "EBITDA".

**JSON → function → display:**

| JSON field | Consumed by | Shown in |
|---|---|---|
| `weeks.forecast.*` | `C`, then all views | Summary, Cash flow, Consol., board Excel |
| `weeks.base.exc/tax` | `C` (sign −1) | Invisible. Replaced by items |
| `weeks.cfix` (empty for WK51) | `C` | — |
| `weeks.nexxus.rows` | `nxData` (only the row "Caja que se va con KG Physio") | Nexxus tab |
| `weeks.loanEnd` | `extendDoc` | Only when the doc is extended |
| `weeks.weekNums` | Labels in recon, dropdowns, Excel headers | — (wrong: A-020) |
| `weeks.fx` | `fxOf` | Item creation, transfers |
| `entdetail.entities[e].cats/lines/ccy/fx` | `C`, `elPays`, `planTransfers`, `ebEnt`, `ebData`, `wcData`, `stkData`, `fcCmp` | Entity views, bridges, stock |
| `items.pay` | `C` (cash) | Everything |
| `items.split[{cl,el,oc,sh,v}]` | `C` (line allocation only; cash uses `pay`) | Consolidated lines, entity lines |
| `items.scen/hscen/gscen/lever/leverOff/nxf` | `itVis` | Case selection |
| `items.shp`, `nxt`, `idf`, `eline`/`rule`/`set` | E13, E12, E3 | — |
| `items.disabled`, `replaced`, `carriedFrom`, `budget`, `paid`, `chip`, `lcset` | **Not read by any calculation**. `disabled` stores previous versions | — |
| `scen.<id>.fc/ent/saleOnly` | `scenDoc`, `scenEd`, `saleOnly` | No-sale and Nexxus-off cases |
| `settings.main` {minCash 4000, entityMin 200} | Minimum lines, `planTransfers` | Warnings |
| `months[0].bridge/wc` | `eb26`, `bridgeLive` | 2026 column of the EBITDA tab |
| `src`, `recon`, `notes` | Cell colours, reconciliation, dismissals | — |

---

## 2. Hard-coded assumptions and constants (search string → content → duplicates db?)

| Search string | Content | Duplicates or conflicts with db or rules? |
|---|---|---|
| `const ENT=`, `ENT_ORDER`, `NX_ENTS`, `NO_DONOR=["TUT"]`, `TR_ACC`, `TR_NM`, `AD_NM` | Entity list and order, Nexxus entities, TUT never donates, bank-account names | The entity list is also implicit in entdetail. Consistent |
| `const EBE27=` | FY27 budget by legal entity, monthly rev/cogs/log/mkt/ovh for TUT, ILT, SMO, HTL. EBITDA 6,908 / 4,254 / 3,352 / −3,818 | **Budget held only in code**, not in db. No ONC/KGP/BOB rows (A-022) |
| `const EB27=` | A second, different budget table (TUT rev 44,434 vs 40,406) | **Dead code**: defined, never used (A-030) |
| `const HERB=` | ONC/KGP/BOB rec, oar, mkt, ful from "Amazon brands top-20 file" | Duplicates `inputs/` files and the herdn items. Not in db |
| `const STK26=` | 2026 stock, purchases and COGS by entity (Jan–Nov, `est` flags) | NetSuite data held only in code |
| `const STK_K=` | TUT .487, ILT .465, SMO .443, ONC .39, KGP .435, BOB .58 | RULES.md says ONC .39–.42: the code uses .39 (bottom of range) |
| `stkData … comp=nos?null:(St.up?"2027-01":"2027-02")` | Nexxus completion month for stock removal | **Duplicates proceeds item dates**. Will not follow edits in the Nexxus tab (A-013) |
| `const HZ_END="2027-12-27"` | Horizon end | — |
| `const WC_P=` | Dec 2026, Q1–Q4 2027 date ranges | — |
| `"Starting cash (4 Jan 2027)"`, `w>="2027-01-01"&&w<="2027-12-31"` | FY27 = weeks starting 4 Jan to 27 Dec | Week-start convention (A-021) |
| `const IDF_TERMS=`, `idfTerm … :4`, `adv … :0.8` | HSBC ID facility payment terms by customer prefix, default 4 weeks, advance rate 80% | Item `idf` can override |
| `const FX0={EUR:1.09505,GBP:1.31015,AUD:0.6656}`; `fxOf` final `\|\|1` | Fallback FX | Conflicts with `doc.fx` (GBP 1.2935, AUD 0.65352). Silent 1.0 for unknown currencies (A-015) |
| `St={… settings:{minCash:3000,entityMin:100}` | Defaults when `settings/main` is not readable | Conflicts with rules (4,000 / 200) (A-027) |
| `entMin … e==="SMO"?Math.max(250,m)` | SMO minimum 250 | Rule held in code |
| `STEP=50`, `floor=max(entMin, 2×avg weekly outflow)` | Planner granularity and floor heuristic | Not a rule |
| `const EB_CT=/corporat\|income tax\|^SMO extra/i` | Corporate-tax detection by label | Label heuristic (A-012) |
| `FIN=/hsbc\|fxpc\|shopify capital\|loan bond\|draw-?down\|id facility/i` (defined 3×), `FINR=/fxpc\|hsbc\|shopify\|lending/i` (2×), `IVAT`, `VATL`, `UKX` | Classification by label | Duplicated, not identical regexes (A-003, A-011) |
| `ukv+=T(l.v)/6` in `ebEnt` | UK VAT inside TUT receipts = 1/6 of gross | Undocumented estimate (A-011) |
| `CL_AMZ`, `clOfLabel` regex tables | Entity-line → consolidated-line mapping | — |
| `const CASES=` | Base/Upside/Downside definitions. Bleed removed but still in `T`, `CASE_LAB`, `hHid` | Dead branches (A-030) |
| `caseNote` texts | "Refi 25M w/c 26 Apr 2027 / 20M w/c 28 Jun", "AUD 3M … fee AUD 222k … 17.5%", "GoGlobal 0.9M + 1M", "HSBC 6.5%", "Tutti VAT £100k/£500k", "First 13 weeks to 7 Mar" | **Duplicate item data as prose**. They do not update when the items change (A-013) |
| `RB_MAT=25` | Materiality greying in reconciliation | — |
| `PAGE_VER="v153"` | Version label inside a v189 page | Mislabel (LOW) |
| `NS=` NetSuite URL, `XL_SRC`/`ZIP_SRC` CDN | External dependencies for Excel | Export fails if the CDN is unreachable |

---

## 3. Heuristics, automatic fallbacks, silent catches, defaults and plug lines

| Where | Behaviour | Can hide an error? |
|---|---|---|
| `C()`: `s.lines.find(l=>l.id===p.cl)\|\|L0` and `L0=…\|\|s.lines[0]` | Unknown consolidated line → item's line or **first line of the section** | **Yes**: A-003 (3–5M gross misrouted) |
| `C()`: `if(!s)continue` | Item whose `sec` is not in the forecast is **dropped from cash** | Yes. 0 cases in WK51 data, but there is no warning |
| `C()`: `if(ed[e].cats[cat])` / `if(ed&&ed[it.e])` | Entity category not updated if missing (IC items need `cats.ic`) | Yes. Group and entity can diverge silently |
| `C()`: `if(dE[it.e])` | Item with entity outside `ENT_ORDER` changes the group but no entity | Yes. 0 in WK51 |
| `extendDoc` | Lines repeat the last-13-week average; "dead" entities (collections ≈ 0) zeroed; **`__ext` "Extrapolation adjustment" plug** in POs = Σ entities − Σ sections | Yes. Applies to the older docs used in comparisons |
| `elPays`: `if(!mv){…out.set(it.id,{})}` | Entity-line rule whose model line is not found by label/index → **item contributes 0** | Yes. Silent loss of an assumption |
| `idfTerm` default 4 weeks; new invoices beyond horizon = average of last 4 weeks; `adv` default 0.8 | HSBC ID facility | Assumption |
| `wcData` `oth` "Other (intercompany timing, rounding)" and "Other one-offs in the model (not items)" | Residuals | Yes, by construction (§6) |
| `wfWeekly` `res=eop−bop−Σcats` | Residual of the What-moves step | Absorbs the −3.03/wk data gap (A-009) |
| `fcCmp`: an entity with no detail → movement to cat `oth`; `close = open + Σcats` | Plug | Yes |
| `ebData` `nwc = cash − budget` per block | **Plug**. EBITDA fixed at budget | Yes (A-001) |
| `ebEnt` `kst = stkPaid + K×net` | Plug that makes eb0+sv+cv+kst ≡ cash | Yes (A-002) |
| `stkData` `st=Math.max(0,…)` | Negative stock clamped to 0 | Yes: ONC −25, BOB −85 hidden in the Nexxus-on cases |
| `stkCogsAvg` "sold within 3 months → use last 3 months" | Cover heuristic | — |
| `eb26`: `try{B=bridgeLive(m)}catch(_){B=m.bridge}`; `bridgeLive`: `try{L=xlLive(m,doc)}catch(_){L=null}` | Silent fallback to the stored 2026 bridge | Yes |
| `caseLive`, `levEop`, `altView`, `altGroupEop`, `altSteps`, `altExc`: `catch(err){console.error(err);out=null}` | A failing case is just not drawn | Yes (A-018) |
| `render()`: `try{LEVIMP.clear();CASELIVE.clear()}catch(_){}`, `try{shpUI()}catch(_){}` | Silent | Low |
| `loadPack`: `catch(_){return}` on fetch; `!r.ok` return | Missing pack = silent no-op | Yes (A-016) |
| `saveItem` callers `.catch(()=>{})` (9×), `,()=>{})` (12×) | Errors only on the status bar; local state keeps the unsaved edit | Yes (A-017) |
| Board Excel `tie()` | If parts do not tie within 0.01, write values (no formula) and omit the check row | **Yes** (A-008) |
| `fxOf` → `doc.fx` → entdetail fx → `settings.fx` → `FX0` → 1 | FX fallback chain | Yes (A-015) |
| `valid()` / `validItem()` | Malformed docs or items silently ignored | Yes |
| `+x\|\|0` everywhere | NaN or missing pay → 0 | Yes: a missing value is indistinguishable from zero |
| `fund` row labelled "CH Capital Injection" in both bridges | Also holds Shopify loan and included uplifts | Mislabel (A-006) |
| `upl` "Potential uplift (included)" line | Uplift into Funding when `inc` | 0 included in WK51 |

---

## 4. Findings

Severity follows §16. "Impact" is in USD'000. Tests are in `audit/A_tests/`.

### A-001: CRITICAL: the "EBITDA Generation" row of the close-format bridge (`ebData`) does not change by case. Every case difference is pushed into "Change in NWC"
- **Category:** financial accounting / treasury methodology.
- **Location:** `ebData` (search `{k:"ebitda",t:"EBITDA Generation",v:add(ebitda,c.amz)}`), shown by `ebTable` → `vEbitda` and the board Excel EBITDA sheet.
- **Evidence:** `inv.js` output. `ebitda` FY27 = **20,731 in Base, Upside and Downside** (Nexxus off). `nwc` = −9,167 (Base), −8,477 (Upside), −13,381 (Downside).
  - EBITDA is the sum of the hard-coded `EBE27` budget for TUT, ILT, SMO and HTL (10,696) plus **all** non-financing cash of ONC, KGP and BOB (`c.amz`, including their VAT, tax and working capital).
  - `kCust`, `kStock` and `kOpx` = cash − budget, so NWC is a residual.
- **Contradiction on the same tab:** `ebEnt` "EBITDA of this case" = 9,280 (Base) and 5,660 (Downside).
- **Expected vs actual:** expected, case EBITDA falls in the Downside and NWC holds only working capital. Actual, EBITDA is constant, and NWC absorbs a 4.2M sales/cost shortfall in the Downside plus the HTL-as-is vs HTL Lite gap (−5.9M) in every case.
- **Impact:** FY27 EBITDA is overstated vs `ebEnt` by about 11.5M (Base) and about 15.1M (Downside); NWC is understated by the same amounts.
- **Correction (proposal only):** derive case EBITDA once, from the same engine (one EBITDA definition), and move the budget to a separate "budget" column. Treat NWC as a computed balance movement, not a residual. Remove ONC/KGP/BOB WC and tax from "EBITDA".

### A-002: HIGH: both EBITDA-to-cash bridges reconcile by construction. "Unreconciled" = 0 is a tautology
- **Category:** reconciliation / mathematical.
- **Location:** `ebEnt` (`v.un=end-v.calc`), `ebData` (`un:end.map(v-calc)`), `wcData` (`oth`).
- **Algebra:**
  - With a budget: eb0 + sv + cv + kst = rev + cogs + (net − rev)(1 − cr) + costs − budget costs + stkPaid + cr·net, and with cogs = −cr·rev this reduces to net + costs + stkPaid, i.e. the cash itself.
  - Amazon brands: eb0 + sv + cv + kst = H.rec(1 − K) + H.mkt + H.ful + (net − H.rec)(1 − K) + costs − H.mkt − H.ful + stkPaid + K·net, which also reduces to net + costs + stkPaid.
- **Evidence:** `un` = 0 for all 7 entities and the group in all 5 cases; `ebData` `un` = 0 in all 12 months; `wcData` `oth` within ±1.
- **Expected:** an independent EBITDA (P&L-based) reconciled to cash with an explained residual. **Actual:** EBITDA is back-solved from cash, so any cash error (double count, wrong sign) flows into "EBITDA of this case" and "Unreconciled" stays 0.
- **Impact:** unquantifiable. The control gives no assurance.
- **Correction:** compute the bridge from an independent P&L (budget × case drivers) and present a real unreconciled line, with tolerance.

### A-003: HIGH: split parts whose `cl` is not a consolidated-line id silently go to the first line of the section (PO purchases into "FXPC Repayment"; D2C/B2B collections into "Amazon collections")
- **Category:** programming / classification.
- **Location:** `C()`: `parts=it.split.map(p=>({line:s.lines.find(l=>l.id===p.cl)||L0,…`, with `L0=…||s.lines[0]`.
- **Evidence:** WK51 has 40+ adj items whose split `cl` is "pos", "logistics", "collections" or "marketing" (not line ids). `split2.js` gross amounts rerouted:
  - Base, Nexxus off: New POs Balance 1,581, FXPC Drawdown 718, New POs Freight 474, FXPC Repayment 471, all into `fxpc-repayment`; 3PL 438 + 156 into `3pl-warehousing`; TUT/SMO D2C/B2B into `amz-collections`.
  - Downside: additionally HSBC Loan Bond Draw-Down 510 and Repayment 405, "Y" 510, and Live PO Balance 203 into `fxpc-repayment`; Tutti.com 418 and Tutti B2B lines (>1.5M) into `amz-collections`.
- **Downstream effects:**
  - Consol. FCF lines and the board Excel line rows are wrong.
  - `wfWeekly`/`wfSteps` classify the group pos lines by `FINR=/fxpc|hsbc|shopify|lending/`, so operating purchases sit in the **"financing" step** of What-moves.
- **Cash totals:** not affected (group/entity eop unchanged).
- **Impact:** line misclassification of about 4–6M gross per case.
- **Correction:** validate `split.cl` against section line ids on load (reject or flag). Map `el` through `clOfLabel` instead of falling back.

### A-004: HIGH: scenario contamination. The "without sale" comparison (`altView`) runs the no-sale case with the current case's buttons
- **Category:** scenario / programming.
- **Location:** `altView` (sets `St.scen="nosale"`, keeps `St.lev`). Used in `vCashflow`/Summary (line 1030) and the board Excel (lines 2371, 2438). Compare `altGroupEop`, which correctly uses `St.levBy[c]`.
- **Evidence:** `contam.js`. Downside evaluated with the Base buttons {refi:true} gives 28,257 at Dec-27, against 8,257 for the Downside with its own buttons (20M refi Downside item `fund-refi-down-w51`). With shopify: low point 3,855 vs 2,496. With flexport: 7,643.
- **Consequence:** the page and the board Excel show two different "Downside / no sale" numbers.
- **Impact:** up to +20M at the end of 2027 and +1.4M on the low point, depending on the buttons pressed.
- **Correction:** pass `levBy.down` explicitly, as `altGroupEop` does.

### A-005: HIGH: in the Upside, the Nexxus tab shows deal terms that are not in the cash flow; "Apply" would regenerate the proceeds from them
- **Category:** UI / data integrity / M&A.
- **Location:** `nxTerms` (`its.find(i=>i.nxt)`: the first item in array order with `nxt`), `nxIds`, `nxItems`.
- **Evidence:** `nx.js`.
  - Base: tab shows 2,500 @ 1 Feb, 3,000 @ 1 Mar, 3,250 @ 29 Mar, which matches items w51-exc-21/23/25.
  - **Upside: tab shows 3,000 @ 11 Jan 2027, 2,662.5 @ 1 Feb, 2,662.5 @ 22 Feb (total 9,250).** These are stale terms stored on the holdback items w51-exc-22/24/26 (scen null, visible in Upside). The Upside cash items (w51-exc-up-*) pay 2,500 @ 4 Jan, 3,000 @ 1 Feb, 3,250 @ 1 Mar and carry no `nxt`.
- **Other risks in the same code:**
  - Apply writes the active case's ids only; newly created ids get no `scen`/`hscen`, so they become visible in every sale case.
  - The partial-save loop is not atomic.
  - The three holdback items are each labelled "0.5M" (rule: one 0.5M holdback in total).
- **Impact:** in Upside, an Apply moves 8.75M of proceeds by up to 7 weeks and changes the amounts (−5.7M in Jan, +… later). This directly affects the low point.
- **Correction:** store the terms per case (or on the schedule item only), choose by role and case, never by array order. Stamp `scen`/`hscen` on generated items.

### A-006: HIGH: financing booked as exceptionals or as "CH Capital Injection"; GoGlobal costs reported as Nexxus deal fees
- **Category:** financial accounting (§8.8) / classification.
- **Evidence:**
  - Refi items `fund-refi-base-w51` (+25,000 w/c 26 Apr 2027, Base/Upside) and `fund-refi-down-w51` (+20,000 w/c 28 Jun 2027, Downside) are kind **`exc`**. They therefore land in section "one" and in the "Exceptionals paid" row of `ebEnt`/`ebData` and the `wcData` "Exceptionals" row.
  - No repayment, interest or fees are modelled.
  - The Shopify loan (`fund-shopify-ilt-w51`, kind `fund`) appears in the row labelled "CH Capital Injection".
  - GoGlobal items (`w51-exc-gg-*`, −1,900) carry cat **"Sanlucar fees"**, so `nxData` shows them under Nexxus "Deal fees and advisers" and `wcFam` maps them to "Deal costs".
- **Impact:** 25M / 20M of financing presented as exceptional inflow; 1.9M of GoGlobal costs inside the Nexxus deal table.
- **Correction:** add kinds/categories for financing, with principal, interest and fees, and route them to the `fin` row. Give GoGlobal its own category.

### A-007: HIGH: sweeps are not computed by the engine, so the rule "recalculate per case after ANY change" cannot hold after an edit; minimums are breached
- **Category:** treasury methodology / business logic.
- **Location:** no sweep engine exists. Cash sweeps come from:
  - (a) model sweeps in `entdetail.cats.ic` (e.g. ONC −3,218, KGP −3,087, BOB −1,742 in Base),
  - (b) 254 `ic` items per case built offline in packs (`ic-mesw-*`, `ic-swk-*`, …).
  `planTransfers` only proposes deficit top-ups and never surplus sweeps.
- **Evidence:** `sweep.js`.
  - BOB closes at 166 / **138** / 155 / 184 (Jan–Feb 2027) against the 200 minimum in Base, Upside and Downside.
  - HTL sends −4 the week it closes at −52 (Base) / −524 (Downside), on 24 May 2027.
  - TUT is negative for 7 weeks (low −708).
  - ILT closes at −84 in the Downside.
  - Group is below the 4,000 minimum for 7 weeks (Base, Nexxus off) and 14 weeks (Downside).
  - Any page edit (a typed week, a line assumption) leaves every sweep unchanged.
- **Impact:** entity allocation errors; group unaffected.
- **Correction:** implement the sweep rule as a function of each case's post-edit entity cash (minimums, ≥50, TUT excluded) instead of static items.

### A-008: HIGH: the board Excel drops formulas and its "entities − group" check row exactly when they would fail
- **Category:** reconciliation / UI.
- **Location:** `boardXLSX`, Consol. FCF block:
  - `okC=okT&&tie(fc.eop,[fc.bop,fc.net])`, `okE=tie(fc.eop, entities)` (tolerance 0.01).
  - `if(okC&&okE)row("Check: entities less group (should be 0)",…)`.
- **Evidence:** WK51 group eop ≠ bop + net by −3.03/week from 31 May 2027 (−94 cumulative), and group ≠ Σ entities by up to 0.52 (`inv.js`, `dig1.js`). With horizon Y27, both ties fail, so "EoP Cash" is written as hard values and the check row is omitted. With the 13-week horizon, the gap is outside the window and formulas appear.
- **Rule breached:** "Board Excel fully formulated".
- **Correction:** always write the formula and the check row, and display the difference.

### A-009: MEDIUM: WK51 base doc inconsistency. The group pos section and net exceed the entities by 3.03/week from 31 May 2027
- **Category:** data integrity.
- **Evidence:** raw `weeks/2026-12-14.json`: eop − bop − net = −3.032 every week from 2027-05-31; pos section − Σ entity pos = +3.03/week; Σ = −94.
- **Effects:** the group closing follows the entities, but every section-based view (Consol. FCF lines, What-moves, `wfWeekly` `res`) shows 94 more cash than the closing. No in-app control flags it.
- **Impact:** 94 by Dec-27.
- **Correction:** add a load-time invariant check (net = Δeop; sections = Σ entities).

### A-010: HIGH: stock engine applies the cost ratio to collections including VAT/GST; negative stock is clamped to zero
- **Category:** mathematical / methodology.
- **Location:** `stkData` (`col[k]+=cc.cobros[i]` uses the whole collections category; `st=Math.max(0,…)`).
- **Evidence:** `stk.js`. VAT/GST lines in collections Dec-26 to Dec-27: TUT 1,455, ILT 1,761. Excluding them, Dec-27 stock is TUT 9,589 vs 8,880 shown (−709) and ILT 3,425 vs 2,606 (−819), in Base. `ebEnt` uses net-of-VAT collections, so the two engines disagree. In the Nexxus-on cases ONC (−25) and BOB (−85) go negative before completion; the clamp hides this (125 and 391 clamped).
- **Effect:** the cover tests (TUT ≥ 2.5 months) are assessed on understated stock.
- **Impact:** stock about −0.7M TUT and −0.8M ILT; COGS overstated by the same amount.
- **Correction:** use the net-of-tax collections (as `ebEnt` does), and flag instead of clamping.

### A-011: MEDIUM: TUT UK VAT estimated as 1/6 of gross receipts (label heuristic), on top of explicit "(+) VAT" lines
- **Category:** assumption / tax.
- **Location:** `ebEnt` (`if(e==="TUT"&&!UKX.test(l.label))ukv+=T(l.v)/6`).
- **Evidence:** the 1/6 is applied to "Tutti Bambini" (Amazon UK, 6,361), all UK B2B accounts, "Key Indie" and "TUT- ILT" (3,440; an IC-type receipt removed by an item). The explicit (+) VAT lines total 2,138. TUT `k.vat` = +1,378 (Base), i.e. VAT collected exceeds VAT paid (£2.8M of items) by 1.4M, and the sales variance `sv` is understated by about the same.
- **Correction:** source VAT from the VAT lines or the VAT payments rule. Document and confirm whether Amazon UK payouts include VAT.

### A-012: MEDIUM: corporate tax recognised by label regex `EB_CT`
- **Evidence:** "HTL TAX" (−520 in 2027) and "KG Physio … tax after the sale" are classified as VAT/WC; only 4 items match "CT" (`ebtut`/item scan).
- **Impact:** about 0.5M moves between the corporate tax and NWC rows.
- **Correction:** add an explicit `taxType` field.

### A-013: MEDIUM: assumptions duplicated in code and prose that will not follow the data
- Nexxus completion months are hard-coded in `stkData` ("2027-01" Upside, "2027-02" Base).
- The `caseNote` texts (refi amounts and dates, Shopify AUD 3M / 222k / 17.5%, GoGlobal 0.9M + 1M, HSBC 6.5%, TUT VAT, "13 weeks to 7 Mar").
- If Joanna edits the items, the explanations and the stock removal stay as they were. **Rule breached:** "Everything editable and live".

### A-014: MEDIUM: Shopify loan repayments use a static D2C snapshot
- **Location:** `shpApply` (`sh.d2c` = 52 weekly values, AUD 26,327 total) × 17.5%.
- **Problem:** this does not follow the case's live ILT D2C (lower in the Downside), so repayments are front-loaded in the Downside.
- **FX:** the item's fx is 0.6584 vs doc AUD 0.65352, so the drawdown is 1,975 instead of 1,961 (+14).
- **Not verified here:** the v189 Shopify date bug itself. `shpItem` searches only the visible `St.items`, so with the button off the item is "not found".

### A-015: MEDIUM: mixed FX rates
- Items carry GBP 1.2991 (30 items) and 1.2935 (19 items); AUD 0.6584 (6 items) and 0.65352 (18 items).
- `FX0` GBP 1.31015 and `STK26` GBP 1.31015.
- `fxOf` silently returns 1 for an unknown currency.
- 2 items have `lcpay × fx ≠ pay` (`adj-bud27-tut-b2b-w51`: lcpay 91.9 vs pay 55.3 with fx = 1; `adj-smo-growthcut-pos-w51`).
- **Impact:** about 0.4% on GBP item amounts. Small, but untraceable.

### A-016: MEDIUM: one-off loaders write to the live db whenever a writer opens the page
- **Category:** async / data integrity.
- **Location:** `boot` → `ld4…ld24`, `load_w51.json`, `load_w51c.json`.
- **Evidence:** `loaders.js` against the frozen db. **`load_w51c` fires** because `weeks/2026-12-14` has no `loadTag:"w51c"`. It would overwrite the week doc. The diff today is only `loadTag` and the `source` text (the db text mentions "Orderwise loan bonds 10 Dec"; the pack does not), so a later week-doc update would be reverted.
- **Further risks:**
  - The triggers depend on editable content (`ld16`: `pay["2027-01-18"]>-50`; `ld24`: note lacks "v3 file"; `ld20`/`ld23`: pay or split non-empty). An edit by Joanna can re-trigger a pack that overwrites her edits.
  - Packs are not atomic (sequential `set`, partial failure only logged).
  - `canWrite===null` (unknown) counts as a writer.
  - A missing pack file is a silent no-op.
- **Not verifiable:** whether the live artifact serves these pack files.

### A-017: MEDIUM: optimistic saves without rollback; in-place mutation of the filtered list; deleted items can reappear
- **Location:** `saveItem` (`St.items[i]=body` / `push` on the filtered view `S.dI`; `S.rI` is not updated), `scenSync` (`S.rI=St.items.concat(S.rI.filter(i=>!itVis(i,S.ctx)&&!St.items.some(…)))`).
- **Consequences:**
  - (a) A failed write leaves the edit on screen and in every derived number until the next snapshot.
  - (b) A case switch before the snapshot arrives loses the local edit.
  - (c) An item deleted in the db by another writer, but hidden in this browser's case, is re-added from the old `rI` and reappears when switching case.
- **Not reproduced live** (it needs a real db). The finding is from code reading.

### A-018: MEDIUM: case excursions mutate global state and swallow errors
- **Location:** `caseLive`, `levEop`, `altView`, `altGroupEop`, `altSteps`, `altExc` temporarily overwrite `St.scen/harv/up/bleed/lev/horizon/scope`, call `scenSync()`, and restore in `finally`.
- **Problem:** an exception is logged and returns null. The other case then simply disappears from the Overview, the charts and the Excel, with no message.
- **Correction:** a pure function `run(case, levers)` with no global mutation.

### A-019: LOW: the `levImpact` cache key uses the *length* of the JSON of item ids and updatedAt
- Same-length edits do not change the key. This is mitigated because `render()` clears `LEVIMP` every time.

### A-020: LOW: stored `weekNums` are wrong for 52 of 55 WK51 weeks
- The code prefers the stored values over `isoWeek()`.
- w/c 4 Jan 2027 is labelled WK2 (ISO week 1); w/c 27 Dec 2027 is labelled WK53 (2027 has 52 ISO weeks).
- The labels are used in the reconciliation tables, week dropdowns and Excel headers. Older docs are wrong too (52 / 24 / 22 weeks).
- **Correction:** use `isoWeek()`.

### A-021: MEDIUM: weekly → monthly → annual aggregation by week-start date
- **Location:** `wcPeriods` "m", `ebData`, `stkData`.
- **Problem:** a week belongs to the month of its Monday. Months therefore have 4 or 5 weeks, but are compared with calendar-month `EBE27` budgets, which creates artificial monthly NWC swings.
- **FY27:** weeks from 4 Jan to 27 Dec 2027. This excludes 1–3 Jan and includes 27 Dec 2027 to 2 Jan 2028.
- **Gap:** no Σweekly = Σmonthly = annual control exists in the app.

### A-022: MEDIUM: budget coverage
- `EBE27` moved Tutti Amazon EU/US to ONC/BOB, but ONC/BOB have no `EBE27` rows. `HERB` is used only when Nexxus is off or in the no-sale case.
- So with Nexxus on, about 0.47M of Tutti budget EBITDA (`EB27` 11,162 vs `EBE27` 10,696) disappears from "EBITDA budget".
- `EB27` is unused dead code with different numbers. Which budget is authoritative is unconfirmed.

### A-023: MEDIUM: residual and plug lines (see §6)

### A-024: MEDIUM: first-13-weeks rule and purchase linkage
- **New POs in weeks 1–13 (Nexxus-off cases):** TUT "Y" −206 and "Estimated Freight" −252; SMO New POs −151; ONC −69; BOB −32 (`po13.js`). Rule: placed POs only.
- **Purchases vs sales:** TUT Mar–Dec 2027 purchases are identical in Base and Upside (19,282) although Upside collections are higher. The purchases/collections ratio is 0.54 vs the budget 0.52.
- **Impact:** about 0.7M in the 13-week window.

### A-025: LOW: entity line detail does not add up to the category
- Raw entdetail has one-off and IC categories with no lines: HTL one −9,330; ONC ic −2,896; etc.
- `C()` then creates an "Exceptionals" line = items − base only (HTL +1,273 vs category −7k).
- The entity screens hide one/tax lines, but any line-level export or drill-down of those categories is wrong.

### A-026: LOW: the Nexxus "Caja que se va con KG Physio" row is all zeros in `doc.nexxus`
- `doc.nexxus.consideration` = 9,768 (stale model value) vs items 8,750 + 500 holdback.
- The tab shows the static row as is. Not used in cash.

### A-027: LOW: default minimums when settings cannot be read
- The defaults are minCash 3000 and entityMin 100, against the rules' 4,000 / 200. They are used silently if `settings/main` is unreadable. SMO 250 is hard-coded.

### A-028: MEDIUM (process): the test harness is not the audited version
- `engine/page_with_hooks.html` = v189 plus the pending Shopify override (`shpOv`, the `SHPC` cache keyed by item and localStorage).
- That override makes the cash depend on **browser-local storage**: two users would see different numbers.
- Any baseline produced with `run_cases.js` is not v189.

### A-029: MEDIUM: version comparison recomputes the previous version under today's rules
- **Location:** `fcCmp` and `prevForecast`.
- **Problem:** they call `C(pv)` with the current `St.scen`/levers/visibility, not the version as published. The window is capped at 13 weeks. Closing = open + Σcats, not the stored eop.
- **Consequence:** "previous vs new" can show variances that never existed in the published previous forecast, and can hide real ones.

### A-030: LOW: dead or legacy code
- `EB27` is never used.
- `caseLive` returns `ent=[]`, `R={}`, so the Overview's `top()` and `G()` are always empty.
- The bleed/harvest branches remain: 21 `hscen:"harvest"` items and 1 `bleed` item (incl. a 20M refi) are invisible in every case.
- `PAGE_VER="v153"`.
- `render()` has no error boundary.

---

## 5. Double-counting risks (where the same cash can enter twice)

| Path | Mechanism in code | Status in WK51 |
|---|---|---|
| Base forecast one-offs/tax plus items | `C()` subtracts `doc.base.exc/tax` (sign −1) and adds the current items | One section = Σ base exc (−42.7 = −42.7). Tax: the model has 490.7 more than the base items (model VAT kept), which coexists with the TUT/ILT VAT items. **TUT VAT not double-counted** (model 2027 −1,976 = base −1,976). Fully replaced, but only if the base list is complete; there is no control |
| Items with both `pay` and `split.v` | Cash uses `pay`; lines use `split.v` | Checked: Σ split.v = pay for all WK51 items (0 mismatches). Shares sum to 1 (3 items: 1.0). No control in code |
| Items visible in more than one case | `itVis`/`hHid` | Unscoped items (scen null, hscen null) are visible everywhere, e.g. `adj-tut-newpos-2027-w51` −11,982 and `adj-ilt-newpos-2027-w51` −2,526 coexist with the case-specific `dn27-*`/`bud27-*` purchase items. Whether these net or stack could not be proven from code; see the TUT purchases identical in Base and Upside (A-024) |
| Sweeps: model plus items | `ed.cats.ic` (model) + `ic` items | Both active (e.g. ONC −3,218 model + −2,068 items in Base). Group-neutral (IC nets to 0, checked); entity allocation can be doubled (A-007) |
| `ebEnt` rows vs direct flow | `ebEnt` is derived from the same `ed` | No independent double count is possible: the bridge is the cash (A-002) |
| Nexxus proceeds per case | `w51-exc-21/23/25` (base) vs `w51-exc-up-*` (up) | Correctly exclusive. Holdback ×3 "0.5M" (A-005/A-026) |
| Entity-line rules (`eline`) | effect = assumption − model line, recomputed | A missing model line → silent 0 (under-count risk, not double) |
| `extendDoc` plug | `__ext` line = Σ entities − Σ sections | Only for extended docs |
| `TUT- ILT` receipts | Removed by `adj-tut-ic-ilt-tutau-cost-w51` (−3,641) | The 1/6 VAT in `ebEnt` is still applied on the line label (A-011) |

## 6. Reconciliation weaknesses (balance by construction)

1. **`ebEnt` "Unreconciled"** ≡ 0 algebraically (A-002).
2. **`ebData` "Unreconciled"** ≡ end − (start + Σ all ed categories). It only tests group vs entity consistency, never EBITDA; NWC is a plug (A-001).
3. **`wcData` "Other (intercompany timing, rounding)"** is a residual of period cash change − rows. "Other one-offs in the model (not items)" is a residual of the one-off block − item families.
4. **`wfWeekly` `res`**: the What-moves residual absorbs the 3.03/week section gap.
5. **`fcCmp`**: closing = open + Σcats, so previous vs new always "closes". Entities without detail are pushed into "Other".
6. **`extendDoc` `__ext`**: a plug line forcing sections to equal the entities.
7. **Board Excel**: the check row is shown only when it passes (A-008).
8. **`ebData`** uses hard-coded budget months against week-start months, so monthly NWC is a timing residual (A-021).

## 7. Invariant tests run (§12) — 5 cases × 55 weeks (`inv.js`)

| Invariant | Result |
|---|---|
| Group eop = bop + net | **Fails**: −3.03/week from 31 May 27 (A-009) |
| Group bop[i] = eop[i−1] | Holds |
| Group = Σ entities | Max 0.52 (Base/Upside off, Downside); 0.001 (Nexxus on) |
| Entity eop − bop = Σ ed categories | Holds (≤ 0.02) |
| Entity eop − bop = `en.flow` | Not equal by design (`flow` = pre-sweep flow + IC items); only used in the planner |
| IC nets to 0 at group level | Holds (≤ 0.01) |
| Section totals = Σ lines; net = Σ sections | Holds |
| `line.by` = line | Holds |
| Group sections = Σ entity categories | pos fails: +3.03/week (A-009) |
| Entity lines = entity category | Fails for one/ic categories (A-025) |
| Opening = `openingBank` | Holds (6,330.8) |

## 8. Not verified / limitations

- Live behaviour of `onSnapshot`, `saveItem` and the loaders against the real db (A-016, A-017 are from code reading only).
- Whether the artifact serves `load_w51*.json`.
- Board Excel opened in Excel: only the code path was reviewed; no xlsx was generated (it needs the CDN).
- The PDF/HTML board.
- `modelXLSX` (hidden).
- `idf` facility numbers.
- The 2026 close bridge (`months/2026-10`).
- Version comparison with the WK50 doc numerically.
- Correctness of model lines inside `weeks.forecast` (trusted as given by the engine; other workstreams).
- Whether unscoped purchase items (`adj-*-newpos-2027`) stack with case items (needs the pack scripts' intent).
- The UI rendering of every tab.

## 9. Counts and prioritised remediation

| Severity | Count | Findings |
|---|---|---|
| CRITICAL | 1 | A-001 |
| HIGH | 8 | A-002, A-003, A-004, A-005, A-006, A-007, A-008, A-010 |
| MEDIUM | 15 | A-009, A-011–A-018, A-021–A-024, A-028, A-029 |
| LOW | 6 | A-019, A-020, A-025, A-026, A-027, A-030 |

Priority:
1. One EBITDA definition per case, with a non-tautological bridge (A-001/2).
2. Validate split `cl`; financing kinds (A-003/6).
3. Fix `altView` levers and the Nexxus terms per case (A-004/5).
4. A sweep engine per case (A-007).
5. Board Excel always formulated with visible checks (A-008).
6. Stock on net collections, no clamp (A-010).
7. Retire the loaders and make saves transactional (A-016/17).
8. Move hard-coded budgets, stock and ratios into the db (§2).
