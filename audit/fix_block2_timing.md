# Fix block 2: timing and budget alignment (questionnaire 3.1, 3.3, 1.6)

Date: 15 Dec 2026. Approved by Joanna (group treasurer). Only the database copy `/tmp/dbT` was edited: 58 `adj-*` items. No `ic-*` item, no week, entdetail or scen document, and not the page. Nothing was published and no git commands were run. Sweeps were **not** recomputed (another agent's engine does that), so every cash figure below is the **pre-sweep** impact.

- Changed ids: `/tmp/fixT/changed_items.txt`.
- Scripts: `/tmp/fixT/s/` (`ed.py` helpers, `fix31.py`, `fix33.py`, `fix16.py`, `mon.py` monthly EBITDA analysis, `rep.py` tables).
- Runs: `/tmp/fixT/r0.json` (before) and `/tmp/fixT/r2.json` (after). These come from `/tmp/fixT/js/run.js`, which is `engine/run_cases.js` plus monthly `ebParts` through `__cfEval`, run on `page/index_work.html` with the read-only hook from `/tmp/fixP/mkhook.py`.
- Pre-change copy of the db: `/tmp/fixT/db0`.

Removed values are kept on each item under `disabled.<tag>`: tag `w8mar` for 3.1, `w13po` for 3.3 and `q16` for 1.6. Each entry has `pay`, `lcpay`, any per-week split `v` and a `why` (date and questionnaire number). A note line was appended to every item. On v-split items, pay and the split are changed together (pay = Σ part v every week; no split week is left without pay). On USD items, lcpay was set equal to pay. This also cleared the stale lcpay on `adj-bud27-tut-b2b-w51` (B-011). Integrity check after the edits: 0 items with pay ≠ Σ split or lcpay×fx ≠ pay; 0 items deleted.

## 3.1 2027 assumptions start 8 Mar 2027 (B-003)

Weeks 4 Jan–1 Mar 2027 were moved out of these items:

| Group | Items |
|---|---|
| FY27 budget | `adj-bud27-{tut b2b,dtc,log,mkt,opex; ilt b2b,dtc,log,mkt,vat; smo b2b,dtc,log,mkt}`, `adj-ilt-bud27-{mkt-top,ovh}`, `adj-smo-mkt-bud27-{nodown,down}` |
| Tied to the budget change | `adj-smo-growthcut-{cobros,log,mkt}` (it is defined as half of the budget change, so its window share no longer has a base) |
| Downside | `adj-dn27-{tut b2b,dtc,log,mkt; ilt act26-b2b,act26-dtc,b2b,dtc,log,mkt; smo b2b,dtc,log,mkt}` |
| ONC/KGP/BOB, Downside and Nexxus off | `adj-dn27-{onc,kgp}-ppc16`, `adj-pc3cal-{onc,kgp,bob}-{cobros,log,mkt}` |

How the ONC/KGP/BOB items were handled:
- Where a part sits on a line that her Amazon-brands file replaces, the same amount was folded into the `adj-herdn-*` item of that section, on the same line. Those lines still equal her file and the cash effect is 0.
- Only the parts on 3PL rows, which are not in her file, are a real cut: ONC −8.8, KGP −3.2, BOB −18.4.

The `adj-bud27-ilt-vat` BAS payment of 15 Mar (−27.2, GST on the February budget collections) was moved out with those collections.

`adj-tut-fulbud-*` already started on 8 Mar, so nothing changed there.

**Kept (not cut):**
- Commitments and actuals: taxes (TUT VAT, HTL, AU CT27), placed POs and 13w items, Flexport rows, HSBC, payroll and bank run-rates (`adj-tut-payrun/paye-deel/logistics-26/rebates-ryan`, `adj-smo-ppc-bank`, `adj-htl-*`), her-file rows and all HTL items.
- The Tutti Amazon EU/US lines (`adj-{onc,bob}-tutti-*` and `adj-dn27-{onc,bob}-tutti-*`, about ±15 each). They estimate a flow that exists today and has no model line, and the Downside version is already the 2026 level.
- **Needs Joanna:** the case cuts `adj-base-tut-q1dec5` (Jan–Feb −380), `adj-smo-h1dec5-nodown` (−109) and `adj-smo-q1dec5-up` (−109). She set them explicitly for Q1/H1, and the EBITDA tab deducts them from January. They now apply to model lines rather than budget lines in Jan–Feb.

**Cash removed in the window (4 Jan–1 Mar), pre-sweep, USD'000:**

| Case | TUT | ILT | SMO | ONC | KGP | BOB | Total |
|---|---|---|---|---|---|---|---|
| Base / Upside, Nexxus off | −1,383 | −586 (+27 BAS 15 Mar) | +158 | −9 | −3 | −18 | −1,814 |
| Base / Upside, Nexxus on | −1,383 | −586 (+27) | +158 | – | – | – | −1,784 |
| Downside | −1,062 | +12 | +248 | −9 | −3 | −18 | −833 |

## 3.3 First 13 weeks: NetSuite placed POs in the Downside and Nexxus-off cases (B-002)

Weeks 28 Dec–1 Mar were moved out of `adj-herdn-{onc,kgp,bob}-pos-w51`: ONC −204.2, KGP −232.9, BOB −684.6, total −1,121.7 (B-002 had −1,117). In those weeks the PO lines are again the placed-PO basis: model Live/Closed POs from NetSuite, plus `adj-13w-missingpo-*`, plus `adj-13w-newpos-*-nosale` (New POs out). This includes dropping her New-PO deposits and balances. Her file still governs from 8 Mar.

**PO payments 14 Dec–1 Mar** (pos lines, excluding FXPC and financing), Downside / Base off / Upside off:

| Entity | Before | After | Base Nexxus on (reference) |
|---|---|---|---|
| ONC | −1,316 | −1,111 | −1,102 |
| KGP | −1,228 | −996 | −565 (sold 1 Feb) |
| BOB | −1,229 | −544 | −540 |

**NetSuite check** (read-only SuiteQL; PurchOrd status B/D/E/F/P since Jun 2026; (qty − billed) × rate × exchangerate; expected receipt by 7 Mar):

| Entity | NetSuite unbilled PO goods | Model placed-PO basis |
|---|---|---|
| ONC (sub 3) | 820 | 1,111 |
| KGP (sub 2) | 500 | 996 |
| BOB (sub 11) | 958 | 544 |

- ONC and KGP: the model is higher, which is consistent with freight & duty and billed-unpaid POs on top.
- **BOB: NetSuite unbilled is about 414 above the model.** Possible causes: deposits already paid, or balances due after 7 Mar. Neither could be separated, because no VPrep records were found and the open vendor bills include intercompany. Open to check with PO-level terms before relying on BOB's first 13 weeks.

## 1.6 Base aligned to the budget (D-003)

Method: monthly EBITDA tab components, case versus budget × FX − cuts (`mon.py`). The tab compares the full year, but 3.1 now leaves Jan–Feb on current trading, so the gaps are reported separately for Jan–Feb (3.1) and from Mar–Dec (the target of 1.6).

| Base, Nexxus off | TUT | ILT | SMO |
|---|---|---|---|
| Unexplained before block 2 (FY) | −712 | +828 | −870 |
| After 3.1, Jan–Feb | −1,499 | −330 | −82 |
| After 3.1, Mar–Dec | −338 | **+969** | −624 |
| Line fix | none | collections −1,783 | none |
| **Mar–Dec after** | −338 | **+2** | −624 |
| FY after (EBITDA tab) | −1,837 | −329 | −706 |

### ILT: fixed
Cause:
- Net revenue Mar–Dec was +2,013 above budget at model FX.
- Opex was −830 above budget, mostly fees (Shopify/Afterpay/PayPal) that the budget carries as commissions, and classification.

Fix:
- The original customer lines (`adj-bud27-ilt-dtc` / `-b2b`, i.e. Collections D2C, B2B Forecast AR, Baby Bunting and GST) were reduced from 8 Mar by 1,783 in total. The split is 23/77, the phasing follows the FY27 budget revenue months, and weeks are equal within each month.
- The GST on that amount (156.9) was taken out of the BAS weeks in `adj-bud27-ilt-vat`. December's GST falls in 2028.
- Base EBITDA Mar–Dec = budget (+2).

### TUT: no line change
- Gross collections Mar–Dec are already about +0.7M above the budget equivalent (K × gross = budget COGS). Net revenue only looks 953 short because the tab takes a 1/6 UK VAT estimate on the lines (A-011, page-side).
- Costs excluding the to-be payroll are on budget (−159).
- Raising sales would therefore be a plug.

### SMO: no line change
- Of the −624, the growth cut accounts for −403. The remaining −221 is under 300: tab cost-of-sales basis and Amazon fee netting.
- SMO opex is 829 below budget, which is favourable. Moving it to budget would widen the gap.

### Upside and Downside
The ILT items are visible in every case, so the same correction applies in Upside and Downside.

**Conflicts with an earlier decision (kept; need Joanna):**

| Item | EBITDA effect, Mar–Dec | Decision |
|---|---|---|
| TUT `adj-tut-payroll-tobe-w51` | +1,117 | to-be payroll from March |
| SMO `adj-smo-growthcut-*` | −403 (collections −1,510) | prudence cut kept on 14 Dec |
| TUT remaining | −1,455 | tab UK-VAT basis (A-011). Fix in the page, not the lines |
| Downside ILT | −1,002 FY | Carrying the Base correction (instruction b) shows that the Downside's ILT cut against Base is about 1.4M, against the documented −454 (dn27 = HAP 2026 level in absolute terms). Joanna to decide whether the Downside should be exempt |
| HTL | −5,860 | HTL as-is: not touched |

## Tests

### Dec-27 closing, pre-sweep (after − before)

| Case | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group (before → after) |
|---|---|---|---|---|---|---|---|---|
| Base off | −1,383 | −2,205 | +158 | +195 | +230 | +666 | 0 | −2,338 (11,972 → 9,633) |
| Upside off | −1,383 | −2,205 | +158 | +195 | +230 | +666 | 0 | −2,338 (12,662 → 10,323) |
| Base on | −1,383 | −2,205 | +158 | 0 | 0 | 0 | 0 | −3,430 (10,208 → 6,779) |
| Upside on | −1,383 | −2,205 | +158 | 0 | 0 | 0 | 0 | −3,430 (9,820 → 6,390) |
| Downside | −1,062 | −1,771 | +248 | +195 | +230 | +666 | 0 | −1,494 (8,257 → 6,763) |

ILT ends at −2,002 pre-sweep (−1,570 in the Downside). It needs the sweep engine to stop sweeping, or funding.

### EBITDA tab: expected / case / unexplained after

| Case | TUT | ILT | SMO | ONC | KGP | BOB | HTL |
|---|---|---|---|---|---|---|---|
| Base off | 6435 / 4598 / −1837 | 3958 / 3630 / −329 | 3062 / 2356 / −706 | 2600 / 2761 / 161 | 1518 / 1518 / 0 | 724 / 729 / 5 | −3818 / −9678 / −5860 |
| Upside off | 6655 / 4784 / −1871 | 3958 / 3630 / −329 | 3206 / 2454 / −752 | 161 | 0 | 5 | −5860 |
| Base / Upside on | as off, TUT/ILT/SMO | | | – | – | – | −3968 |
| Downside | 5597 / 3382 / −2215 | 3504 / 2503 / −1002 | 2370 / 1575 / −795 | 161 | 0 | 5 | −5860 |

Every entity over ±300 is covered by the Jan–Feb (3.1) gap, the conflicts above or HTL. The completeness check is ≤ 0.1 everywhere.

### Errors
No page errors. The only console message is the blocked Google-fonts request from the harness.
