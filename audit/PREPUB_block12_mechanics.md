# Pre-publication audit, mechanics: blocks 1 and 2 (protocol §16–17)

Date: 15 Dec 2026. Mechanical reviewer, adversarial: the aim was to prove the change wrong.

**Subject**
- Candidate page: `page/index_work.html` (SHA-256 `494fb9fe…2b5e`, identical to `index_S.html`). Every line that `index_E.html` and `index_P.html` added to the Shopify-fix page is present in it.
- Candidate db: `data/wk51_block2_db`.

**Previous approved state**
- `audit/frozen_v189`. Its manifest re-verified with 0 failures after every run.
- Baselines: `baseline/wk51_v189` (old) and `baseline/wk51_block2` (new).

**What I did and did not touch**
- Nothing was published or committed. No db was written, and nothing in `/mnt/project-files` was touched.
- The only repo file written is this report.
- Scratch and evidence are in `/tmp/audM/`.

**Tolerances, fixed before running**
- Item, split and fx data: 0.0015 per cell (stricter than B's 0.5).
- App vs engine: 1.0 per entity × week closing and per entity × category × week flow.
- Identities: 0.05.
- Engine property tests: 0.01.
- Excel, cached vs recalculated: 1.0. Excel errors: 0.

**Candidate db vs v189**
- 278 item files differ. Nothing else differs: weeks, entdetail, scen, settings and the rest are byte-identical.
- The 278 are exactly the union of `/tmp/fixS/changed_items.txt` (220) and `/tmp/fixT/changed_items.txt` (58). The two lists do not overlap.

## Verdict

**Mechanics: sound.** No CRITICAL finding.
- The app equals the independent engine within tolerance in all 5 clean cases, 25 lever runs, the 3 model-only runs and 11 of the 12 random replays.
- The identities hold.
- Sweeps follow the rule and are recomputed after every edit.
- The UI shows no errors and makes 0 db writes on load.
- The board Excel builds with formulas and 0 errors.

**Publication: NOT OK as is.** Two items must be decided first:
- **H-1**: the Downside receives the 1.6 Il Tutto cut, but not the matching GST relief.
- **M-1**: the D&O change moves Nexxus-on cases by −100, which the test expected to stay unchanged.

Publish once Joanna rules on H-1 and M-1, and the funding picture in H-2 is shown to her. The other findings can go in "Qué no he podido cargar o he supuesto".

## Checks

| ID | Check | Expected | Actual | Tol. | Result | Sev. | Evidence |
|---|---|---|---|---|---|---|---|
| D-1 | B checks rerun on candidate vs v189 run | no new real finding | **Gone:** 33 "2027 before 8 Mar", 3 "forecast purchases in first 13 w" (herdn POs), 61 exact duplicates (static sweep/reversal items), the D&O reversal pair, the stale lcpay (B-011). **New:** 49 "disabled but paying", all from the new `disabled.<tag>` archive field on items that still pay outside the moved weeks. 2 AR2026 candidates changed amount only (same ids). The page never reads `item.disabled`, so this is a naming clash with the B check, not cash | – | PASS | LOW | `/tmp/audM/B_cand_out.json`, `B_cand.py` (DB/OUT/page repointed only). Rerunning the original on v189 reproduces `B_data_checks_out.json` except `stacking_candidates`, whose order is not deterministic and whose set is identical |
| D-2 | Split Σv = pay, every changed item | 0 | 6 cells on `adj-bud27-tut-b2b-w51`, max 0.0027. **Identical in v189**, so pre-existing 3-dp rounding. lcpay × fx = pay: 0 breaks | 0.0015 | FAIL (tol.) / not a regression | LOW | `/tmp/audM/d1.py`, `d1_out.json` |
| D-3 | Disabled data kept (recoverable) | old = new + kept | Pay recoverable on every changed item. Moved tags (w8mar, w13po, q2, q2_2) store the removed part; q16 stores the pre-change snapshot (mixed semantics, but complete). Split v recoverable per (element, line) on all 28 v-split items. 0 earlier `disabled` entries overwritten. **Exception:** the 8 `adj-herdn-*` fold destinations changed with no `disabled` record. Their pre-fold values can only be rebuilt as new − the parts moved out of `adj-pc3cal`/`dn27-ppc16` | 0.0015 | PASS with note | LOW | `/tmp/audM/d1b.py`, `d1c.py` |
| D-4 | No item deleted | same id set | 1,797 = 1,797; ids identical; internal id = file name | exact | PASS | – | `d1_out.json` |
| D-5 | No 2027 assumption item pays before 8 Mar 2027 | 0 among bud27/dn27/pc3cal/growthcut/ilt-bud27/smo-mkt-bud27 | 0 in the 3.1 list, excluding the herdn fold destinations (her-file lines, by design). Still paying (documented exceptions): Tutti Amazon EU/US ±15; case cuts `adj-base-tut-q1dec5` −380, `adj-smo-h1dec5-nodown` −109, `adj-smo-q1dec5-up` −109 ("needs Joanna"); her typed `eln-eom-*` 2027-02-22 lines. `flat27` items are hidden (gscen flat) | exact | PASS | MEDIUM (confirm the 3 case cuts) | `d1_out.json` |
| D-6 | 3.1 fold nets on ONC/KGP/BOB | only 3PL rows cut | Δ by entity × line, 4 Jan–1 Mar: only logistics, ONC −8.78 / KGP −3.16 / BOB −18.38 (equals fix report) | 0.05 | PASS | – | inline script, §4 |
| D-7 | ONC/KGP/BOB purchases 14 Dec–7 Mar, Downside / Nexxus-off, vs pre-herdn placed POs | herdn POs 0 in 13 w; placed-PO basis only | `adj-herdn-{onc,kgp,bob}-pos` 0 in 13 w (was −204.2 / −232.9 / −684.6 = −1,121.7). Remaining PO items in 13 w: `adj-13w-missingpo-*`, `adj-13w-newpos-*-nosale` (New POs out), Flexport rows. App pos 14 Dec–1 Mar (fix report table) reproduced: Downside ONC −1,111 vs Base-on −1,102; BOB −544 vs −540 | exact | PASS | – | `/tmp/audM/out_cand` |
| C-1 | App vs independent engine (`audit/C_engine` copy + own sweep re-implementation), clean cases | ≤1.0 | 5/5: entity max 0.100, flow max 0.0027, group 0.607 (no-sale) / 0.13 | 1.0 | PASS | – | `/tmp/audM/C/results.json`, `engine.py` (`add_auto_sweeps`) |
| C-2 | Same, all 72 app runs (levers, sequences, model-only, stress, random replays) | ≤1.0 | 66 pass. 4 flexport/ALL lever runs and `rnd|8` differ by one sweep step (10). The app sweeps 140 where the engine sweeps 150 because the pre-sweep path differs by 0.046 (the known ≤0.1 model rounding, C-006) at a floor-to-10 boundary. Both comply with the rule; group unchanged. `badsec_oth` (−500 item in an unknown section silently dropped) = v189 C-002, unchanged | 1.0 | FAIL (LOW) | LOW | `results.json` comparison.summary |
| C-3 | Identities: opening = previous closing; entity flows = Δcash; IC nets to zero weekly; monthly = Σ weekly; annual = Σ monthly; each item counted once | 0 breaks | All PASS, 5 cases. Group net ≠ Δ group (−3.03/wk, Σ −93.97), group sections ≠ Σ entities, group ≠ Σ entities (0.494 no-sale): **identical to v189** (A-009 / C-006, cfix not applied) | 0.05 | PASS / pre-existing fails unchanged | MEDIUM (pre-existing) | `results.json` identities |
| C-4 | Her model's sweeps fully removed | residual 0 per entity-week | 0 in all cases (v189: ONC +413.6, BOB −121.6) | 1.0 | PASS | – | I4c |
| C-5 | Computed sweeps: app = engine; never below minimum in any later week (up to close); TUT and HTL never sweep; ≥50; maximal | all true | 51/51/28/24/49 sweeps (BaseOff/UpOff/BaseOn/UpOn/Down), app = engine to 0.001; 0 below minimum; 0 TUT/HTL; 0 <50; 0 month-ends with sweepable spare left | 0.001 | PASS | – | I6b_computed_sweeps |
| C-6 | Recomputed after edits / levers | sweeps follow edits | 12 random multi-item edits and 25 lever runs: app sweeps = engine recomputation (except the C-2 step). Contamination fresh vs sequential: 0.000 | 1.0 | PASS | – | P5c, S5 |
| C-7 | Property tests (more receipts never less cash; payments never more; levers isolate; zero / negative opening) | hold | Group-level: PASS for 200 random receipts/payments, 300 combos, lever isolation 25/25, zero and negative opening. **Expected exception (documented):** per-entity monotonicity no longer holds for sweep donors. A later receipt raises earlier month-end sweeps, so the donor's earlier closings fall and HTL's rise; group exact. Example: a SMO −777 payment in the last week raises SMO's earlier closings by up to 620 (fewer earlier sweeps) | 0.01 | PASS (group) | – | P1/P2, S1, S3 |
| C-8 | Older week docs unchanged (WK50, WK48) | identical | 2,712 values, max diff 0 | exact | PASS | – | `/tmp/audM/wk50.js` |
| C-9 | Block-1 page has no cash effect | 0 | `index_S_orig` (E + P) on v189 db = `baseline/wk51_v189` in all 5 cases | exact | PASS | – | `/tmp/audM/attr/out_b1` |
| R-1 | Baselines reproduce | identical | candidate harness = `baseline/wk51_block2`; v189 harness = `baseline/wk51_v189` (all 5 cases, byte-equal JSON) | exact | PASS | – | `/tmp/audM/out_cand`, `out_v189` |
| R-2 | Attribution sums to total | residual 0 | 0.000 on every metric and case (sequential toggling: block1 → sweeps → D&O → 3.1 → 3.3 → 1.6) | 0.001 | PASS | – | §2, `/tmp/audM/attr/` |
| U-1 | Load as writer (real `boot()`, mock db): db writes | 0 | 0 on load, 0 on reload. The only write is the user's Shopify-week change (`set items/fund-shopify-ilt-w51`) | 0 | PASS | – | `/tmp/audM/ui/ui_cand.json` |
| U-2 | Every tab × 13 w / Y27 × 5 cases, every scope button, each lever on/off (Base off, Downside) | 0 errors | 0 page/console errors. The only blocked request is Google Fonts. "Consolidated" and "Adjustments" tabs hidden in all cases, the same in v189 | 0 | PASS | – | `ui_cand.json` |
| U-3 | EBITDA tab: case EBITDA and real "unexplained" | case-specific | Base off: case EBITDA 5,913, unexplained TUT −1,837 / ILT −329 / SMO −706 / ONC 161 / HTL −5,860. Downside: 2,789, ILT −1,002. Base on: 3,672. Differs by case, so not tautological. Over ±300 (RULES: an error unless explained): TUT, SMO, HTL in every case, ILT in the Downside. All are listed by the timing fix report as owner conflicts | – | PASS (mechanics) | HIGH → references reviewer | `ui_cand.json` ebitda_text |
| U-4 | Transfers tab shows auto sweeps | >0 | "model sweep (auto)": 52 / 52 / 29 / 25 / 50 | – | PASS | – | `ui_cand.json` |
| U-5 | Shopify week selector changes cash and persists after reload | yes | 22 Mar → 3 May: 40 group weeks change. After reload in the same browser, with the db write deliberately **not** persisted: selector 3 May, closing identical (9,387.282). v189 fails this test (reverts to 22 Mar) | 0.01 | PASS | – | `ui_cand.json` shopify, `ui_v189.json` |
| U-6 | Text defects | none | Nexxus tab, Base Nexxus-on, writer view: "First instalment week" shows "NaN undefined NaN". The same in v189 and block-1. The Upside one is fixed | – | FAIL (pre-existing) | LOW | `/tmp/audM/ui/nx.js` |
| X-1 | Board Excel builds, 5 cases Y27 + Base 13 w | builds, 0 errors | 6/6 built, 0 page errors. **Recalculated in LibreOffice (recalc-on-load forced):** 0 `#` errors in any sheet. Consol. FCF 3,318 formulas (Y27); cached vs recalculated max 0.127 (Consol.), 0.494–0.54 (Overview/Summary/Cash by entity = C-006 group vs Σ entities, no-sale) | 1.0 | PASS | – | `/tmp/audM/xl/`, `chk.py`, `chk.json` |
| X-2 | Check row present | present, formulated | "Check: entities less group" and "Check: entities less Total Cash Flow": 56/56 formulas, present in all files. Values −93.4 (no-sale) / −93.8 (Nexxus on) at Dec-27, red: A-009, cfix not applied (proposal pending approval). Where-the-cash-goes "Difference (should be 0)" ≤0.001 | – | PASS (row) / known open | MEDIUM (pre-existing) | `chk.json` |
| X-3 | Fully formulated | formulas | The Transfers sheet has 0 formulas: computed sweeps are written as values. The sweep rule is not an Excel formula (documented by the sweeps fix agent) | – | FAIL vs RULES | MEDIUM | `chk.json` |

## 1. Findings that matter for publication

**H-1 (HIGH). The 1.6 Il Tutto correction reaches the Downside, without its GST relief.**
- `adj-bud27-ilt-dtc/-b2b` are `scen:both`, so the −1,783 collections cut (8 Mar–Dec) applies in the Downside.
- The GST relief of +137 sits in `adj-bud27-ilt-vat`, which is `hscen:nodown` and hidden in the Downside.
- Result: the 1.6 effect is −1,783.0 in the Downside against −1,645.9 in Base/Upside.
- The Downside rule is "perform like 2026". The fixed `dn27` items no longer bring Il Tutto to the 2026 level, because it now sits about 1.4M below. The timing fix agent flagged this for Joanna.
- Downside ILT low is −990 (was −84), with 23 weeks below 200.
- Decide whether the Downside is exempt (then rebase `dn27`) or keeps the cut (then the Downside GST must follow).

**M-1 (MEDIUM). D&O (2.2): −100 in all five cases from 28 Dec, not only in Downside / Nexxus-off.**
- In Nexxus-on, `w51-exc-19` "Insurance −100, 28 Dec" (category "Sanlucar fees", visible in sale cases only) now pays.
- If the D&O was paid before the horizon, as the timing item implied, Nexxus-on now pays it twice.
- If it was not paid, the no-sale cases miss it. Either way the cases are inconsistent by 100.

**H-2 (HIGH, owner and funding, not an arithmetic error). Minimum-cash position worsens materially.**

| Case | TUT low | TUT weeks <200 | ILT low | ILT weeks <200 |
|---|---|---|---|---|
| Base off | −1,623 (was −708) | 20 (was 9) | −486 (was 201) | 17 (was 0) |
| Upside off | −1,461 | 13 | −486 | 17 |
| Downside | −1,461 | 24 | −990 | 23 |

- Group weeks below 4M:

| Case | Before | After |
|---|---|---|
| Base off | 7 | 12 |
| Upside off | 1 | 9 |
| Base on | 0 | 1 |
| Upside on | 0 | 2 |
| Downside | 14 | 20 |

- BOB and HTL no longer go below their minimums.
- No funding is generated, per the rule. Joanna must see this before the board pack.

**Others (LOW/MEDIUM)**
- C-2: sweep step sensitivity. A ±0.05 rounding can move a 10-step sweep between the entity and HTL.
- D-3: herdn fold destinations have no `disabled` record.
- D-1: the `disabled` field name clashes with the B check.
- X-3: the Transfers sheet holds values.
- U-6: NaN on the Nexxus tab.
- Pre-existing A-009 / C-006 / C-002 are unchanged.
- The Shopify repayment schedule uses the stored static `shp.d2c`, which the 1.6 D2C cut (−410.9 USD) does not update. Repayments are overstated by about AUD 110 over 2027, only with the Shopify lever on (A-014, now wider).

## 2. Regression attribution (USD'000; sequential toggling of the changed item sets on v189, candidate page from the sweeps step)

Steps:
- block1 = `index_S_orig` (E + P) on the v189 db.
- sweeps = candidate page + the 219 `ic-ovr`/`ic-mesw` items.
- D&O = `tim-w51-htl-dno`.
- 3.1 = `disabled.w8mar` removals plus the herdn folds.
- 3.3 = the 3 herdn PO items.
- 1.6 = the `q16` changes.

Residual (new − old − Σ steps) is 0.000 everywhere. Group closing is order-independent, because sweeps are IC only.

| Case | Dec-27 group old | block1 | sweeps | D&O | 3.1 | 3.3 | 1.6 | Σ | new |
|---|---|---|---|---|---|---|---|---|---|
| Base off | 11,971.9 | 0 | 0 | −100.0 | −1,814.4 | +1,121.8 | −1,645.9 | −2,438.5 | 9,533.4 |
| Upside off | 12,661.7 | 0 | 0 | −100.0 | −1,814.4 | +1,121.8 | −1,645.9 | −2,438.5 | 10,223.3 |
| Base on | 10,208.5 | 0 | 0 | −100.0 | −1,784.1 | 0 | −1,645.9 | −3,530.0 | 6,678.5 |
| Upside on | 9,819.8 | 0 | 0 | −100.0 | −1,784.1 | 0 | −1,645.9 | −3,530.0 | 6,289.8 |
| Downside | 8,257.2 | 0 | 0 | −100.0 | −832.7 | +1,121.8 | −1,783.0 | −1,593.9 | 6,663.3 |

Group low point and weeks below 4M:

| Case | Low old (week) | Low new (week) | Low change by step: D&O / 3.1 / 3.3 / 1.6 | Weeks <4M old → new |
|---|---|---|---|---|
| Base off | 3,123.8 (26 Apr) | 2,016.0 (26 Apr) | −100 / −1,814 / +1,122 / −315 | 7 → 12 |
| Upside off | 3,707.6 (26 Apr) | 2,599.8 (26 Apr) | −100 / −1,814 / +1,122 / −315 | 1 → 9 |
| Base on | 4,443.4 (25 Jan) | 3,400.3 (25 Jan) | −100 / −943 / 0 / 0 | 0 → 1 |
| Upside on | 5,983.7 (28 Dec) | 3,794.8 (25 Oct) | −100 / −886 / 0 / −1,203 | 0 → 2 |
| Downside | 2,495.7 (26 Apr) | 2,355.1 (26 Apr) | −100 / −833 / +1,122 / −330 | 14 → 20 |

**Entity Dec-27 closing** (old → new, then the steps sweeps / D&O / 3.1 / 3.3 / 1.6).

TUT, ILT and SMO:
- **TUT**: 3.1 only. −1,383.1 in Base/Upside (5,346.5 → 3,963.4 Base off) and −1,062.2 in the Downside.
- **ILT and SMO** end within ±6, because their own sweeps absorb the change. ILT: +2.8 (3.1), −5.6 (1.6).

HTL takes the group change net of the sweeps.

| Case | HTL old → new | sweeps | D&O | 3.1 | 3.3 | 1.6 |
|---|---|---|---|---|---|---|
| Base off | 5,557.3 → 4,507.8 | −7.1 | −100 | −432.0 | +1,130.0 | −1,640.3 |
| Base on | 3,952.8 → 1,853.4 | +42.9 | −100 | −402.0 | 0 | −1,640.3 |
| Upside on | 3,090.7 → 901.3 | −47.1 | −100 | −402.0 | 0 | −1,640.3 |
| Downside | 4,118.8 → 3,590.7 | −7.1 | −100 | +226.5 | +1,130.0 | −1,777.6 |

ONC, KGP and BOB end within ±6, except in Nexxus-on, where the sweeps move ONC by −44.5 (Base) and +45.5 (Upside), mirrored in HTL.

Full table: `/tmp/audM/attr/attr.json`, `tab.py`.

## 3. Not covered / limits
- Sweep overrides (`src:"swov"`): no override exists in the db. The engine does not model them; they were tested only by the sweeps fix agent (fake db).
- The 3.3 removal of her-file New-PO payments in Jan–Feb is permanent (+1,122 at Dec-27). Whether her later sales still assume that stock is for the references reviewer.
- A real Firestore round-trip was not tested (mock db).
- Model Excel was not rebuilt here.

## 4. Reproduce
- **Data checks:**
  - `python3 -I /tmp/audM/B_cand.py`
  - `python3 -I /tmp/audM/d1.py` (also `d1b.py` and `d1c.py`)
- **App harness:**
  - `python3 /tmp/fixP/mkhook.py page/index_work.html /tmp/audM/cand_hook.html x`
  - then, from `/tmp/stk/sc`: `OUT=… NODE_PATH=$(npm root -g) node /tmp/audM/run_cases.js <db> <hooked page>`
- **Engine and tests:** `cd /tmp/audM/Ctmp && NODE_PATH=$(npm root -g) python3 -I /tmp/audM/C/tests.py`. It uses copies of `engine.py`/`tests.py` with:
  - paths pointed at the candidate;
  - computed sweeps and model-ic removal added to the engine;
  - property tests restated at group level;
  - the `I6b` sweep test added.
- **Attribution:**
  - `python3 -I /tmp/audM/attr/build.py`
  - run the harness on each `db_s*`
  - `python3 -I /tmp/audM/attr/tab.py`
- **UI:** `DB=… PAGE=/tmp/audM/cand_hook.html OUTF=… node /tmp/audM/ui/ui.js`
- **Excel:**
  - `node /tmp/stk/build_board_nx.js <db> <page> /tmp/fixP/xl/exceljs.min.js <out>` with SCEN, LEV, LEVBY and HZ set
  - `soffice` with the `/tmp/audM/xl/lo` profile (OOXMLRecalcMode=0)
  - `python3 /tmp/audM/xl/chk.py`
