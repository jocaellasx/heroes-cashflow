# Workstream B – Data integrity audit of the frozen v189 database

Scope: AUDIT_PROTOCOL sections 5, 7, 8.6–8.8 and 15, applied to `audit/frozen_v189/db/` (WK51 tab, 14 Dec 2026), plus the change packs `packs/load_w51*.json`. Method: adversarial. Each identity was rebuilt independently in Python, and every rule in docs/RULES.md was tested against the stored data.

- Script: `audit/B_data_checks.py`. Run it with `python3 -I audit/B_data_checks.py`. It reads only and writes only `audit/B_data_checks_out.json`.
- Frozen copy integrity: all 1,823 SHA-256 entries in `MANIFEST.sha256` verified, with 0 failures.
- Tolerances were fixed before testing: 0.5k for item, split and FX checks; 0.05k for week-document identities.
- Case visibility was re-implemented from the page rules (`itVis`/`hHid`/`lvHid`/`gHidIn`/`saleOnly`/`nxSide`). It was checked against the dashboard engine output in `baseline/wk51_v189/*/items_visible`: every item the engine counts is also visible in my re-implementation for the same case (0 misses in all 5 cases). My extra items are either zero-net items or `eline` items, whose stored `pay` is empty because the page computes it.
- Cases used: Base Nexxus-off (BaseOff), Upside Nexxus-off (UpOff), Base Nexxus-on (BaseOn), Upside Nexxus-on (UpOn), Downside (Down). Other levers are off; growth is fixed at "budget" (`GROW_FIXED`). For duplicate detection, lever-on and "flat" variants were also tested.
- Limitations:
  - `eline` items in `set` mode, and the HSBC ID `idf` item, were not recomputed exactly. `rule` items (all of them `amt=0`) and `man` items were recomputed on the sale-case model.
  - Cash per case comes from `baseline/wk51_v189`, which is the dashboard engine output. That is not my own engine; it is used only for the minimum-cash breaches in B-005.

## Summary

| Severity | Count |
|---|---|
| CRITICAL | 0 |
| HIGH | 5 |
| MEDIUM | 11 |
| LOW | 9 |

No identity in the current week document is broken at group-closing level: group eop = Σ entity eop, bop(t) = eop(t−1) for the group and for every entity, and opening = bank on 11 Dec. The material problems are elsewhere:

- Intercompany items that no longer match the model sweeps they reverse (B-001).
- Rule conflicts in the first 13 weeks and before 8 Mar 2027 (B-002, B-003).
- An HTL Lite severance loaded in every case (B-004).
- Negative entity cash in every case (B-005).

There is no same-case double count of identical items. The only exact duplicates visible together are separate TUT formula-fix lines that happen to have the same amount.

---

## 1. Inventory

| Collection | Docs |
|---|---|
| items | 1,797 |
| weeks | 4 (WK47 16 Nov, WK49 30 Nov, WK50 7 Dec, WK51 14 Dec) |
| entdetail | 4 |
| recon | 3 |
| scen | 2 |
| src | 2 |
| months | 1 |
| notes | 1 |
| settings | 1 (`entityMin 200`, `minCash 4000`; SMO 250 is hard-coded in `entMin`) |

**Items by kind:** adj 784, ic 730, exc 145, tax 88, upl 21, tim 19, memo 6, fund 4.

**Items by entity:** ONC 315, HTL 279, KGP 276, BOB 267, TUT 265, SMO 240, ILT 155. Every item has a valid entity, and every ic item has a valid from/to.

**Items by week tab:** 2026-12-14: 773 (current); 2026-12-07: 908; 2026-11-30: 75; 2026-11-16: 41.
- Items only apply to their own tab (`itemsOf`: `i.week===doc.id`). The 649 old-tab items with pay do not affect WK51.
- 252 WK50 items with pay inside the horizon were not carried forward. All of them are sweeps rebuilt under new ids, or base exc/tax entries re-created as `w51-*`. None was lost.

**Field values:** every value is recognised by the code.
- scen: sale / nosale / both / none.
- hscen: down, base, up, bleed, harvest, hold, nodown.
- gscen: flat, budget.
- lever: flexport, hsbc, refi, goglobal, shopify.
- nxf: keep, sale.
- Unrecognised values: 0.

Values the code recognises but that no current case can reach:
- `hscen` bleed (75 items) and harvest (67): the bleed-down case was removed from `CASES`.
- `gscen` flat (52): `GROW_FIXED="budget"`.

**Top scen|hscen|gscen|lever|leverOff|nxf combinations (current tab):**

| Combination | Items |
|---|---|
| nosale\|down | 150 |
| all blank | 121 |
| both | 65 |
| nosale\|down\|leverOff flexport | 65 |
| sale\|base | 57 |
| sale\|up | 55 |
| nosale | 47 |
| nosale\|down\|lever flexport | 47 |
| sale | 27 |
| nosale\|harvest | 21 |
| both\|flat | 18 |
| sale\|base\|keep | 13 |
| sale\|up\|keep | 13 |
| … | … |

The full list is in `inventory.scen_combo` in the JSON.

**Visible current-tab items per case:** BaseOff 416, UpOff 415, BaseOn 299, UpOn 293, Down 443. 107 items are visible in none of the 5 cases (dead or lever-only).

**Pay by entity × kind × year:** the JSON has two versions:
- Raw sum of all current-tab items: `inventory.cur_pay_entity_kind_year_rawsum`. This is not meaningful for cash, because scenario copies coexist.
- What is counted in each case: `inventory.cur_pay_entity_kind_year_by_case`.

Examples per case (USD'000):

| Case | Entity | Kind | 2026 | 2027 |
|---|---|---|---|---|
| BaseOn | TUT | adj | −1,438 | −9,094 |
| BaseOn | TUT | tax | −135 | −3,638 |
| BaseOn | HTL | exc | −5,283 | −2,389 |
| BaseOn | HTL | fund | +5,000 | — |
| BaseOn | ONC / BOB / HTL | exc (Nexxus proceeds) | — | +3,542 / +3,065 / +2,143 |
| Down | TUT | adj | −1,438 | −11,369 |
| Down | ILT | adj | — | −3,792 |
| Down | HTL | exc | −5,170 | −2,512 |

## 2. Item checks: results

| Check | Result |
|---|---|
| Duplicate ids | 0 |
| File name ≠ id | 0 |
| Missing or invalid entity | 0 |
| Non-Monday dates (pay, lcpay, weeks) | 0 |
| Pay weeks outside 14 Dec 2026 – 27 Dec 2027 (current tab) | 0 stored. 1 timing item has an implicit leg outside the horizon (B-006) |
| Σ split ≠ Σ pay (per item and per week, tolerance 0.5) | 0. Split shares sum to 1 everywhere |
| Split amounts in weeks where pay = 0 | 0 |
| Empty pay with non-empty split | 0 |
| Empty pay with no reason (current tab) | 1 (`adj-herdn-kgp-log-w51`, harmless) |
| lcpay × fx ≠ pay | 2 current-tab items (B-011); 4 in WK50 |
| FX differs from the week document | 36 items (B-012) |
| Currency ≠ entity currency | 3 (HTL items in GBP/AUD: AlixPartners GBP invoice, HTL TAX, emptied ILT funding). Justified, no finding |
| Unexplained zero items | 2: HSBC ID `idf` (computed by the page) and B-021 |
| Note or label says replaced/removed but pay ≠ 0 | 0 genuine cases. The 120 hits are items keeping history under `disabled` while active, as designed |
| 2026 receivables in 2027 | None found. Overdue Target AR (`upl-target-overdue`, 336k) is removed. Her file collects opening AR in Jan 2027 for ONC/KGP/BOB, which is ordinary collection timing |
| Forecast purchases in the first 13 weeks | Sale cases: New POs removed from 4 Jan by `eln-newpo-*` (rule amt 0). Downside and Nexxus-off: see B-002 |
| Intercompany-looking non-ic items | Only TUT↔ONC/BOB/ILT "buys stock direct from the supplier" pairs. They net to 0 and follow the no-IC-stock rule |
| Sweeps not to HTL | 1 (`ic-fund-ilt-2027-01-25-down`, HTL→ILT, emptied) |
| Sweeps out of TUT | 0 |
| Sweeps < 50k | 0 |
| Sweeps leaving the donor below its minimum | 0, apart from KGP after it leaves the group (minimum 0 by rule) |
| Same-case duplicates | 82 identical-pay pairs. 4 are visible together in a live case, all TUT/HTL `eln-eom` formula fixes on different lines with coincidentally equal amounts (−3.9, −1.3): not a double count. 19 more are visible together only with the unreachable "flat" growth view (B-014) |

Nexxus proceeds per case: 8,750 in 3 payments in BaseOn (Feb/Mar/Apr) and UpOn (Jan/Feb/Mar), split ONC 40.5%, BOB 35%, HTL for the KGP shares 24.5%. They are 0 in Nexxus-off and Downside, which follows the rule (9.25M = 8.75M + 0.5M holdback in 2028, outside the horizon).

## 3. Week documents

**Current tab (2026-12-14):**

| Identity | Result |
|---|---|
| Weeks | 55 Mondays, no gaps |
| Group and entity bop(t) = eop(t−1) | 0 breaks |
| Σ openingBank = group bop[0] | 6,330.8 |
| Group eop = Σ entity eop | 0 breaks |
| entity eop − bop = Σ entdetail categories (incl. ic) | 0 breaks |
| `entity.flow` | Excludes the model sweeps by design; the gap to eop − bop equals the ic category exactly |
| Σ section lines = section total | 0 breaks |
| Σ `by` = line | 0 breaks |
| net = Σ sections | 0 breaks |
| opfcf = Σ operating sections | 0 breaks |
| Group eop − bop = net | **Breaks in 31 weeks (31 May – 27 Dec 2027), −3.03k per week, −93.9k in total (B-008)** |
| entdetail lines vs category | Small gaps: TUT cobros +14.0k a year, KGP log −3.2k, ONC cobros −2.4k (B-022) |
| IC at group level | Nets to 0 every week |

**Older tabs:**
- WK50: group eop ≠ Σ entities from 28 Jun 2027, cumulating −35.9k a week. It is patched by 2 `cfix` entries.
- WK47 and WK49: eop − bop ≠ net in 5 weeks (36k a week).

These are previous versions and matter only for version comparison (LOW, B-024).

**Other, Rounding and Unreconciled lines** (current tab, full year): there are no lines named Rounding or Unreconciled. The "Other" lines are:

| Line | Full year | Largest week |
|---|---|---|
| Group opex "Otros gastos" | −6,317.6 | −491.6 (TUT −461.8 on 28 Dec) |
| Group pos "Otros" | −569.1 | |
| Group "Ferias y otros cobros" | +353.3 | |
| TUT cobros "Other Indies" | +1,026.5 | |
| SMO pos "Other (not split in the model)" | **+359.7** (an inflow inside purchases) | 202 |
| ILT cobros "Other" | +282.5 | 147.2 |
| ILT mkt "Other (not split)" | −226.2 | |
| SMO cobros "Other" | +385 | |

See B-017.

**Scenario delta (scen/2026-12-14):** Σ entity flows = net, Σ sections = net, and categories = flow, with 0 breaks. The no-sale delta covers HTL, ONC, KGP and BOB only.

## 4. Pack history (w51, b … x)

Packs contain upserts only (no deletes). They were replayed in order; per-pack counts and Δ by entity × year (raw and per case) are in `packs[]` in the JSON. In the table, "Item docs" means item documents the pack wrote; new + overwritten = item docs written.

| Pack | Item docs | New | Overwritten | Main effect (BaseOn / Down unless stated) |
|---|---|---|---|---|
| w51 | 586 | 586 | 0 | Full WK51 load, plus weeks, entdetail, scen, src and recon docs |
| b | 50 | 4 | 46 | Sweeps recalculated after the model changed (weeks, entdetail and scen docs re-written) |
| c | 0 | 0 | 0 | Weeks doc only |
| d | 143 | 33 | 110 | TUT +663 (2027), ILT −741 (2027), sweeps |
| e | 102 | 9 | 93 | TUT −1,495 (2026) / +540 (2027): placed POs (first 13 weeks) |
| f | 49 | 17 | 32 | Q2 Amazon (Downside, Nexxus-off): HTL +2,390 via sweeps |
| g | 17 | 1 | 16 | TUT −3,625 (2027): 2027 stock cover, every case |
| h | 49 | 11 | 38 | H2 Amazon; HTL ±1.2–1.3M |
| i | 86 | 19 | 67 | H2 top 20 (no-sale) |
| j | 71 | 9 | 62 | PC3 calibration (no-sale): HTL −1,920 |
| k | 48 | 9 | 39 | Top-20 cover; TUT +656 (2026) |
| l | 17 | 0 | 17 | |
| m | 182 | 52 | 130 | Joanna's Amazon-brands file (`herdn`, v1 → v3); sweeps |
| n | 19 | 3 | 16 | TUT +1,736 (2027) |
| o | 11 | 0 | 11 | |
| p | 63 | 0 | 63 | |
| q | 81 | 0 | 81 | |
| r | 3 | 3 | 0 | TUT −336 / −97 |
| s | 1 | 0 | 1 | |
| t | 3 | 0 | 3 | HTL −892 (no-sale) |
| u | 2 | 2 | 0 | TUT VAT: −134.5 (2026), +343 (2027) |
| v | 25 | 4 | 21 | Downside only: TUT −460, ILT, HTL −651 |
| w | 1 | 0 | 1 | |
| x | 76 | 0 | 76 | Sweeps re-run: HTL −720 in no-sale cases |

**Overwrites:** 271 ids were written by more than one pack. Sweep items were rewritten up to 14 times; for example `ic-mesw-bob-2027-08-30-down` appears in 15 packs. These are re-computations of the same economic item (same id), so they do not stack.

**Stacking:** 366 pairs of active adjustment items from different packs sit on the same entity line in the same case with overlapping weeks.
- Nearly all are on ONC, KGP and BOB in Downside and Nexxus-off (amz25 → q2amz → h2amz → h2top20 → pc3cal → t20cov → stockneed → herdn).
- I tested whether the last layer (`herdn`, pack m) nets them out. Downside lines after all items equal Joanna's v3 file (`inputs/up22/her.json`) exactly for ONC, KGP and BOB collections, marketing and POs. The only residual is ONC collections, −15.9k. **There is no double count today**, but the structure is fragile (B-016).

**Packs vs the frozen database:** the packs are not a complete audit trail (B-015).

---

## 5. Findings

### B-001 · HIGH · Intercompany / consolidation · model sweeps and their "removal" items no longer match
**Files:** `items/ic-ovr-*-w51` (50 items); `entdetail/2026-12-14` (ic category); `scen/2026-12-14` (`ent.*.cats.ic`).

**Evidence:** the ovr items reverse each model sweep. Model sweep plus reversal should be 0 for every non-HTL entity and week. The residuals are:

| Cases | Entity, week | Residual (k) | Detail |
|---|---|---|---|
| Down / BaseOff / UpOff | ONC, 28 Dec | **+413.6** | Model no-sale sweep 540.2; `ic-ovr-onc-htl-20261228-nosale` reverses 953.8 |
| Down / BaseOff / UpOff | ONC, 24 May | +10.9 | |
| Down / BaseOff / UpOff | BOB, 28 Jun | **−121.6** | Sweep 201.5, reversed 79.9 |
| Down / BaseOff / UpOff | KGP, 28 Dec / 24 May | ±7.3 | |
| BaseOn / UpOn | ONC, 15 Feb | **+388.8** | Model sweep 7.6; `ic-ovr-onc-htl-20270215-sale` reverses 396.4 |
| BaseOn / UpOn | ONC, 18 Jan | +35.8 | |
| BaseOn / UpOn | BOB, 18 Jan | −121.6 | |

**Expected:** model sweeps fully neutralised ("her model intercompany sweeps are ignored").

**Actual:**
- The reversal amounts were built on an earlier version of the WK51 model; pack b re-wrote the weeks, entdetail and scen docs.
- The result is unintended HTL→ONC transfers of about 0.4M, which breaks the rule "only IC = sweeps to HTL and Nexxus proceeds". A model BOB→HTL sweep of 121.6k also survives.

**Impact:** group-neutral; entity cash wrong by up to ±414k for ONC and HTL and −122k for BOB in the weeks concerned. Later month-end sweeps partly re-absorb it.

**Fix:** regenerate the `ic-ovr-*` items from the current model ic category per case, with a test of Σ = 0 per entity and week. Then re-run the month-end sweeps.

### B-002 · HIGH · Business rule / working capital · Downside and Nexxus-off pay more than the placed POs in the first 13 weeks
**Files:** `adj-herdn-{onc,kgp,bob}-pos-w51` (scen nosale, hscen down; visible in Down, BaseOff and UpOff); `inputs/up22/her.json`.

**Evidence:** PO payments from 28 Dec to 7 Mar, comparing her file (now in the cash) with the placed-PO basis (model Live, Closed and New POs plus the `13w-placed` items):

| Entity | Her file | Placed-PO basis | Difference |
|---|---|---|---|
| ONC | −1,138 | −934 | −204 |
| KGP | −931 | −706 | −225 |
| BOB | −1,196 | −508 | −688 |

Her file also contains New-PO deposits and balances in these weeks: ONC −48, BOB −17.

**Expected:** RULES "first 13 weeks = placed unpaid NetSuite POs only" and "Downside: Q1 placed POs only".

**Actual:** the file overrides the NetSuite placed POs in the first 13 weeks. Her collections in the same weeks are also higher than in the model (opening AR collected in January).

**Impact:** about −1.12M more PO cash out by 7 Mar in 3 of the 5 cases, entity by entity. Each entity is over the ±0.3M threshold.

**Fix:** ask Joanna which rule wins. If the 13-week rule wins, apply `herdn` only from 8 Mar and keep the NetSuite placed POs before that.

### B-003 · HIGH · Business rule / timing · 2027 assumption changes start before 8 Mar 2027
**Files:**
- `adj-bud27-*` (TUT opex +433.5, mkt +371.0, dtc +239.0; ILT dtc +835.6, b2b +140.4, log −154.5, …).
- `adj-ilt-bud27-*`.
- `adj-dn27-*` (Downside: ILT dtc −510.3, TUT dtc −257.4, TUT b2b −239.4, …).
- `adj-dn27-*-ppc16`, `adj-smo-mkt-bud27-*`.

**Evidence:** net cash effect between 1 Jan and 7 Mar 2027 of the 2027-assumption items:

| Cases | Total | Of which |
|---|---|---|
| BaseOn / UpOn | **+1,811** | TUT +1,383, ILT +586, SMO −158 |
| BaseOff / UpOff | +1,655 | |
| Down | +646 | |

**Expected:** "2027 changes start after the first 13 weeks (8 Mar 27) unless she says otherwise." The item notes cite her 7 Dec OK to start the budget in January. The rules file (15 Dec) states 8 Mar.

**Impact:** cash up to 7 Mar overstated by up to 1.8M against the 8 Mar rule. Part of it reverses later.

**Fix:** confirm with Joanna. If 8 Mar applies, cut every bud27/dn27/ppc16 item before 8 Mar, keeping the cut under `disabled`.

### B-004 · HIGH · Exceptionals (8.6) / scenario · HTL Lite severance of 775k is loaded in every case
**Files:** `items/w51-exc-03` (label "HTL Lite Severance payments", cat "Sanlucar fees", −775 on 29 Mar 2027, `scen:"both"`, no note); `weeks/2026-12-14` base.exc and the nexxus row "Comisiones y asesores" (−775 at week 16); `scen/2026-12-14.saleOnly.labels` includes "HTL Lite Severance".

**Expected:**
- RULES: "HTL Lite NOT loaded (memo only) until she says."
- The scen doc states that HTL Lite severance is left out of the no-sale view.

**Actual:** `scen:"both"` overrides `saleOnly`, so the 775k is paid in all 5 cases, including Downside and Nexxus-off. Her model also books the same amount on the Nexxus fees row, so its nature (deal cost or HTL Lite) is unclear.

**Impact:** −775k HTL cash from 29 Mar in Down, BaseOff and UpOff. If HTL Lite should not be loaded at all, the same −775k applies in all cases.

**Fix:** confirm the nature with Joanna. Then set `scen:"sale"`, or move the payment to the HTL Lite memo.

### B-005 · HIGH · Entity cash / minimums (7) · entity bank balances go negative with no funding in the data
**Source:** `baseline/wk51_v189/case_*.json` (dashboard engine output on this database); settings `entityMin 200`, `minCash 4000`.

**Evidence:**

| Case | Entity | Lowest balance (week) | Weeks below minimum |
|---|---|---|---|
| All cases | TUT | −708 (25 Jan 2027) in Base; −546 in Upside; −597 in Down | 7–9, from 21 Dec 2026 |
| All Nexxus-off cases and Down | BOB | 137.6 (18 Jan) | 4 |
| Down | HTL | −523.5 (24 May 2027) | 5 |
| BaseOff | HTL | −52.2 | 2 |
| Down | ILT | −84.1 (29 Mar) | 3 |

Group minimum: Down 2,496 (14 weeks below 4M); BaseOff 3,124 (7 weeks below 4M).

**Expected:** under the rules, Joanna enters any funding and TUT never sweeps. This is consistent with the policy, but the data holds no funding, facility draw or documented decision for these overdrafts.

**Impact:** TUT is short by up to 0.9M against its minimum, starting next week. HTL is short by 0.72M in Downside.

**Fix:** flag for Joanna's decision (HSBC +1M GBP button, funding item). The dashboard should show these as shortfalls, not as cash.

### B-006 · MEDIUM · Timing / exceptionals · D&O timing item creates a 100k inflow that does not exist
**Files:** `items/tim-w51-htl-dno` (amt −100, `fcw` 2026-12-28, decision `w` 2026-12-07, pay +100 on 28 Dec); `items/w51-exc-19` ("Insurance", −100 on 28 Dec, sale-only by scen prefix); entdetail HTL opex "Insurance - D&O" (only May, Aug and Nov 2027, plus a Feb fix).

**Evidence:**
- The timing item removes 100 from 28 Dec in the opex section. There is no D&O payment in the opex model on 28 Dec.
- Its "moved to 7 Dec" leg is before the horizon and is silently dropped.
- In Down, BaseOff and UpOff, `w51-exc-19` is already hidden, so the +100 is a net inflow that does not exist. In BaseOn and UpOn it cancels a different, one-off insurance payment.

**Impact:** HTL +100k overstated from 28 Dec to year-end in Down, BaseOff and UpOff. It is misclassified (opex against one-off) in the other cases.

**Fix:** confirm what the 102k from WK49 was and whether it was paid during 5–11 Dec (bank). Then delete or re-target the timing item.

### B-007 · MEDIUM · Tax (8.5) / assumption · possible double count of HTL corporation tax, 327.5k on 4 Jan 2027
**Files:** `tim-w51-htl-corptax` (−327.5 on 4 Jan, `fcw` empty) and `w51-tax-06-x` "HTL TAX" (−500 on 14 Dec, −519.8 on 4 Jan).

**Evidence:** the note on the timing item reads: "if [the WK50 HTL TAX −1,020k] already includes these 328k, leave it as is." It was never resolved; both items are active in every case.

**Impact:** up to −327.5k.

**Fix:** get the HTL tax breakdown from NetSuite or HMRC, then keep one of the two.

### B-008 · MEDIUM · Consolidation display · Shopify Capital consolidated line turns positive; group net flows ≠ change in group cash
**File:** `weeks/2026-12-14` `forecast.sections[pos].lines[shopify-capital-repayment]`.

**Evidence:**
- From 31 May 2027 the consolidated line is +0.26 to +0.76 a week. The entities show SMO −2.27 to −2.77 and ILT 0. The gap is +3.03 a week for 31 weeks, 93.9k in total.
- Group eop − bop − net = −3.03 a week.
- WK50 had a `cfix` for exactly this ("switches from HAP!64 to HAP!57 from 24 May 2027 and turns positive"). It was not carried into WK51, whose `cfix` is empty.

**Impact:** group closing is correct (Σ entities). Consolidated section totals, OpFCF and the bridges overstate cash by 93.9k.

**Fix:** re-add the `cfix` to WK51 and add a test of group eop − bop = net.

### B-009 · MEDIUM · Tax / assumption · TUT Q1-2026 VAT arrears plan deleted without trace
**Files:** `weeks/2026-12-14` base.tax `w51-tax-01` ("Tutti Q1 VAT 2026", 8 × −134.5 = −1,076.2, 21 Dec 2026 – 20 Dec 2027); there is no item with that id.

**Evidence:** the page reverses every base entry (sign −1), so this liability is silently removed. Its sister entries `w51-tax-02` and `w51-tax-03` were kept with `disabled` and a note.

**Expected:** "never silently correct". The 12 monthly TUT VAT items (£100k / £500k) follow her rule, but nothing records that the Q1-2026 arrears are inside them.

**Impact:** −941.7k (2027) if the arrears plan is separate.

**Fix:** confirm with Joanna. Re-create the item as disabled with a note, or restore it.

### B-010 · MEDIUM · Data quality · CH capital injection of 5,000 on 14 Dec in every case, with no source
**File:** `items/fund-mxelt0lcx3j0-w51` (carried from WK50, entered 8 Dec 11:16 UTC, `note:""`, no scen or lever).

**Evidence:** +5,000 to HTL in the first forecast week of every case. The recon shows it as forecast, not received.

**Impact:** 5.0M in every case. It is the biggest single funding assumption.

**Fix:** add the source and date (term sheet or board), and confirm it has not already been received before 11 Dec.

### B-011 · MEDIUM · Currency · stale `lcpay` on USD items
**Files:** `adj-bud27-tut-b2b-w51` (ccy USD, fx 1, Σlcpay −704.9 against Σpay +278.2, 33 weeks differ); `adj-smo-growthcut-pos-w51` (+21 kept in lcpay for the first 13 weeks after they were removed from pay).

**Evidence:** the page shows "USD Σlcpay k at fx" in item labels, so it displays −705k for an item that adds +278k.

**Impact:** display only today (983k gap). An edit through the local-currency path would restore the old values.

**Fix:** drop `lcpay` from USD items, or rebuild it from pay.

### B-012 · LOW · FX · item rates differ from the WK51 rates
**Evidence:** 30 GBP items at 1.2991 against 1.2935 in the week document; 6 AUD items at 0.6584 against 0.65352. Examples: TUT newpos-2027, TUT VAT 2027, HTL TAX, Shopify loan, AU income tax.

**Impact:** about +76.5k (GBP) and +9.4k (AUD) cash difference if restated.

**Fix:** restate at the week rate, or document why each item has its own fixed rate.

### B-013 · MEDIUM · Tax signs and labels (from her model)
**Evidence:**
- "HTL positive refund" (`w51-tax-08`) is −38.8 a month: −465.7 paid out.
- "ONC VAT Payment 2026" and "KGPVAT Payment 2026" (`w51-tax-10` / `w51-tax-11`) are +12.9 a month each: +155.2 received each.
- ONC and KGP are net VAT reclaimers by rule, so the inflows may be correct, but the labels contradict the signs.

**Impact:** ±776k gross if any sign is wrong.

**Fix:** confirm each sign against the HMRC and VAT returns, and relabel.

### B-014 · LOW · Dead data · unreachable case filters
**Evidence:**
- 52 `gscen:"flat"` items cannot be reached (`GROW_FIXED="budget"`). If the switch were re-enabled, Downside would double-count 19 dn27/flat27 pairs, for example TUT B2B −3,601.9, ILT DTC −1,812.8, SMO B2B −1,331.7.
- 142 bleed/harvest items cannot be reached.
- `hscen:"hold"` now means "Downside and Nexxus-off", not "Hold & grow".

**Impact:** none today. Latent double count of over 10M if the flat view comes back.

**Fix:** remove or archive the dead items and update the code comments.

### B-015 · MEDIUM · Traceability (protocol section 3) · packs do not reproduce the frozen database
**Evidence:**
- After replaying w51 … x, 14 items differ from their last pack version:
  - `adj-ilt-ic-tut-stock-w51`: Δpay +743.5.
  - `adj-smo-h1stable-nodown-w51`: +794.4.
  - `ic-fund-ilt-2027-01-25-down-w51`: emptied, −579.4.
  - 4 sweeps: +10 to +60.
  - The ILT cover/stock-need items.
- All 5 non-item documents (weeks, entdetail, scen, src, recon 2026-12-14) also differ. For weeks, only `source` and `loadTag` differ.
- 11 current items are in no pack: `adj-mktdec-*` (9 items, +20 to +155) and SMO `h1dec5` / `q1dec5` (−343.2, −166.4).

**Impact:** at least ±2.1M gross of changes with no pack trail.

**Fix:** export the missing changes as a pack (y), and enforce "every write = a pack" from now on.

### B-016 · MEDIUM · Pack stacking / fragility · up to 9 layers on the same ONC, KGP and BOB lines
**Evidence:**
- 366 overlapping pairs from different packs, for example `adj-dn27-onc-amz25-cobros` (−1,432) with `adj-h2amz-onc-cobros` (+1,209) and `adj-h2top20-onc-cobros` (−1,433).
- `herdn` is a static difference ("file − current lines") computed on 15 Dec. Today it nets exactly to her v3 file (residual 0.0, ONC collections −15.9).
- Any later edit to an underlying layer (packs p, q and x re-wrote 220 items afterwards) would silently move the Downside away from her file.

**Fix:** replace the layers with one rule per entity rebuilt from the file (README plan, step 2), plus a regression test of "Downside lines = file".

### B-017 · MEDIUM · "Other" lines (protocol section 15) not explained
**Evidence:** see the "Other" table in section 3. Largest: group "Otros gastos" −6,317.6 (TUT −461.8 on 28 Dec); TUT "Other Indies" +1,026.5; SMO pos "Other (not split)" **+359.7** (an inflow inside purchases, up to +202 a week); ILT cobros "Other" +282.5 (147.2 in one week).

**Fix:** break each one down from NetSuite, or document it.

### B-018 · MEDIUM · Nexxus (8.7) · week document still holds the old deal block
**Evidence:** `weeks/2026-12-14.nexxus`: consideration 9,768.4 in 2 receipts (3,900 on 18 Jan, 5,868.4 on 15 Feb). The items and the rules say 8,750 in 3 payments plus a 500 holdback in 2028.

**Impact:** display or bridge risk if any view reads `doc.nexxus` (1,018 difference).

**Fix:** align the block with the items or delete it, and test that Nexxus-tab totals = items.

### B-019 · LOW · Exceptionals · AMZ severance scope inconsistent
**Evidence:** `w51-exc-07` (−366, 21 Dec) is `scen:"both"` per Joanna's 10 Dec note. The scen doc's `how` text and `saleOnly.labels` still say it is left out of the no-sale view.

**Fix:** update the scen doc text and remove the dead `saleOnly` label.

### B-020 · LOW · Junk test item
**Evidence:** `upl-mx7u831m558g` ("zz", −3,000, removed, inc false) is present in 3 tabs.

**Fix:** delete it.

### B-021 · LOW · Typed value outside the tab
**Evidence:** `eln-tut-payrun-ryan-2026-12-07-w51` is typed for 7 Dec, before the WK51 horizon, so it has no effect.

**Fix:** delete it, or re-date it if it is still unpaid.

### B-022 · LOW · Entity line detail ≠ category totals
**Evidence:** TUT cobros +14.0k a year (about +0.26 a week), KGP log −3.2k, ONC cobros −2.4k.

**Fix:** rounding in the extension; reconcile the lines to the category.

### B-023 · LOW · Emptied auto-funding item retained
**Evidence:** `ic-fund-ilt-2027-01-25-down-w51` was an HTL→ILT funding (Downside, AUD 880k). It contradicts "no automatic funding" and is now emptied with history under `disabled`.

**Fix:** none needed now; keep the record.

### B-024 · LOW · Version comparison (protocol section 15) · previous-version documents have their own unreconciled weeks
**Evidence:**
- WK50: group eop ≠ Σ entities from 28 Jun 2027 (−35.9 a week), patched by `cfix`.
- WK47 and WK49: eop − bop ≠ net in 5 weeks.
- WK51 opening against the WK50 forecast for 14 Dec: TUT −620, HTL +1,595, BOB −139, ONC +174, group +1,100. This is bridged in `recon/2026-12-14`.

**Fix:** use entity-based closings for the comparisons.

### B-025 · LOW · Week-document provenance mismatch
**Evidence:** the frozen `weeks/2026-12-14.source` says "Orderwise loan bonds 10 Dec". The pack c version says TUT balances, loan bonds and ID facility "as of 14 Dec".

**Fix:** state the true source date.

---

## 6. Top 10 by impact

1. **B-010:** 5.0M CH injection, with no source, in every case.
2. **B-003:** +1.8M of 2027 changes before 8 Mar.
3. **B-002:** −1.12M extra PO payments in the first 13 weeks (Downside and Nexxus-off).
4. **B-009:** 0.94M TUT VAT arrears silently removed.
5. **B-005:** negative TUT cash (−708k) in every case; HTL −524k in Downside.
6. **B-004:** HTL Lite severance −775k loaded in every case.
7. **B-001:** stale sweep reversals: ONC +414k / +389k, BOB −122k.
8. **B-007:** possible 327.5k double count of HTL corporation tax.
9. **B-006:** 100k D&O inflow that does not exist.
10. **B-008:** consolidated Shopify line overstates net flows by 93.9k (WK50 fix lost).
