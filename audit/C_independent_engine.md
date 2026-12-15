# C. Independent calculation engine: Heroes Cash Flow v189 (frozen)

Auditor: workstream C (Claude), 15 Dec 2026. Protocol: docs/AUDIT_PROTOCOL.md §6, 7, 11, 12, 13, 14, 16.
Subject: `audit/frozen_v189/db/` (WK51 tab `2026-12-14`, 55 weeks from 14 Dec 2026 to 27 Dec 2027, USD'000, + = cash into the entity) and `audit/frozen_v189/index.html` (SHA-256 `16eb9f43…6260`).
Nothing in the subject, the db, `/mnt/project-files` or the live dashboard was changed or published.

**Conclusion for this workstream: the weekly cash roll of v189 is arithmetically reproduced. The cash cannot yet be trusted, for two reasons:**
- **Arithmetic.** An independent Python ledger rebuilt every case from the raw JSON. It matches the app within 0.1 per entity closing, 0.003 per entity×week×category flow and 0.64 per group closing. That holds for all 5 cases, all 30 lever combinations tested, and 21 modified-input runs. In the unmodified data, no difference exceeds tolerance.
- **Why that is not enough:**
  - The engine reuses the same inputs: her model lines, the no-sale deltas, and the item amounts.
  - Two reproduced data problems move entity cash materially:
    - stale sweep reversals (C-007 = B-001);
    - minimum-cash breaches with no response (C-009 = B-005/A-007).
  - The app has validation gaps that silently lose or misallocate cash when an input is out of pattern (C-001 to C-003).
  - The HSBC ID facility logic depends on *how* a collection change was typed (C-004).

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 0 | – |
| HIGH | 2 | C-007, C-009 (both independent reproductions of B-001 / B-005 / A-007) |
| MEDIUM | 5 | C-001, C-002, C-003, C-004 (new); C-008 (reproduces A-009/B-008) |
| LOW | 4 | C-005, C-011 (new); C-006, C-010 (reproduce A s7 / A-020 / A-021) |

---

## 0. Deliverables and reproduction

| File | What |
|---|---|
| `audit/C_engine/engine.py` | Independent engine, standard library only. Run with `python3 -I engine.py [db] [out.json]` |
| `audit/C_engine/tests.py` | All tests. Run with `python3 -I tests.py` (about 4 minutes). It calls the app through node/playwright and writes `results.json` |
| `audit/C_engine/app_run.js` | Headless runner of the app (read-only): runs a list of cases or modified inputs and returns `__cfX` + `__cfRawC` + `__cfEbE` |
| `audit/C_engine/results.json` | Every test result, tolerance, seed and the structured findings |

**App reference page.** The page is built at `/tmp/audC/page_v189_hooksC.html` by `tests.py:build_page()`. It contains:
- the frozen v189 `index.html`;
- the read-only `window.__cfX` hook, taken from `engine/page_with_hooks.html` by the same method as `audit/A_tests/build_hooks_page.py`. The intermediate page is byte-identical to A's: SHA-256 `79be8afc…86a7`;
- a second read-only hook, `window.__cfRawC`. It only calls the existing `C()`, `elPays()` and `idfSched()`, and returns their totals unrounded, because `__cfX` rounds blocks to 0.1. Page SHA-256: `62c0fd3c…4074`.

The pending Shopify fix in `engine/page_with_hooks.html` is **not** in this page.

**Cross-checks of the reference:**
- Group at w/c 27 Dec 2027 from this page: 11,971.9 / 12,661.7 / 10,208.5 / 9,819.8 / 8,257.2. This equals A's reproduction and the README.
- The stored baseline `baseline/wk51_v189` (made with the Shopify-fix page) equals the v189 page for every entity closing and every block, because the Shopify lever is off in all five cases.

## 1. Tolerances (fixed in `tests.py` before the first test run; never changed)

| Use | Tolerance (USD'000) |
|---|---|
| Entity × week × category flow, app vs engine | 1.0 |
| Closing balance (entity or group), app vs engine | 1.0 |
| Arithmetic identities (opening = previous closing, flows = Δcash, group = Σ entities, IC = 0, monthly/annual sums) | 0.05 per week (data stored at 3 decimals) |
| Property and stress tests inside the engine | 0.01 (exact arithmetic expected) |
| Property and stress spot checks through the app | 1.0 |

Random tests use seed **20261215**:
- 200 single-item receipt/payment tests (seed + 1);
- 300 combined perturbations of 1–8 items each, amount U(−3,000, +3,000), random entity, section, case and horizon week;
- the first 12 combined perturbations replayed through the app.

## 2. How the engine works (and how it differs from the app)

The engine builds a **transaction ledger**: one row per (entity, week, category, line, source, reference, amount). It rolls each entity from its 11 Dec bank opening as opening + Σ rows, and builds the group as **Σ entities**.

It does **not** start from the model's stored `eop`. The app does: it takes `weeks.forecast.eop`, adds cumulative deltas, and runs a group track separate from the entity track. Those stored values are used here only as checks.

Ledger sources:
- **model:** entity lines from `entdetail` (line by line), plus a "model-unallocated" row where a category has no line detail (HTL one-offs, most IC).
- **nosale-delta:** `scen/2026-12-14.ent` category and line deltas. Applied in the Downside and in Base/Upside with Nexxus off.
- **base-reversal:** minus each `weeks.base.exc/tax` entry.
- **item:** visible items (adj/exc/tax/fund/included upl/tim; ic as two legs).
- **eline:** 71 line assumptions, recomputed here as target − case model line.
- **idf:** the HSBC ID facility, recomputed here as draws − min(owed, financed collections).

Visibility is a single "which world governs this item" function (Downside world for ONC/KGP/BOB, their IC and non-lever HTL items when Nexxus is off), plus tag tables. It is not the nested `itVis`/`hHid` logic. It was checked against the app's visible list for 30 case/lever runs: 0 differences besides the 3 memo items, which carry no cash.

### Where I relied on the JS to learn what a field means (not how to compute)

- **S1:** kind → section mapping. memo never counts; upl only if `inc && !removed`; ic as from −a / to +a (`C()`, `SEC_FOR`, `fundIts`).
- **S2:** the meaning of scen / hscen / gscen / lever / leverOff / nxf / saleOnly and the Nexxus-off rule (`itVis`, `hHid`, `lvHid`, `gHidIn`, `nxSide`, `saleOnly`).
- **S3:** a no-sale world is the sale model plus `scen` deltas (lines matched by index `l.i`, unmatched lines appended). It applies in the Downside **and** in Nexxus-off Base/Upside (`scenSync`).
- **S4:** `weeks.base.exc/tax` are model one-offs reversed with sign −1 (`C()`).
- **S5:** eline man/rule/set semantics: typed weeks win over the rule range, which wins over set values. Lines are found by idx + label, else a unique label, else no effect (`elPays`, `elIdx`, `ruleSched`).
- **S6:** HSBC ID facility: balance × fx, draws × fx; repayment = min(owed, financed collections), where financed collections = model lines + **eline changes only** (`elPays` idf block).
- **S7:** pay keys that are not horizon weeks are ignored (`C()`).
- **S8:** timing items: stored pay counts (`timPay` used only as a consistency test).
- **S9:** case definitions and levers (`CASES`, `__cfTest`, `GROW_FIXED`).
- **S10:** minimums: settings 200 / 4,000, SMO 250, TUT never donates (`entMin`, `NO_DONOR`, RULES.md).

### What I could not reconstruct independently

- **The model itself.**
  - `entdetail` lines (her weekly receipts/payments forecast) and the `scen` no-sale deltas are taken as given. I re-add them; I cannot re-derive them, because the source workbook is not in the repo.
  - Item `pay` amounts are taken as given, except eline and idf, which are recomputed.
  - An error inside a model line or an item amount would be reproduced, not detected. Workstreams B and the reviewers cover these.
- **Rule schedules other than weekly** (monthly, quarterly, annual `schedPays`). None exist in WK51: all 18 rules are weekly with amt 0. The engine raises an error if one appears.
- **The HSBC ID borrowing base** (eligible invoices, availability). Only the cash effect is rebuilt. Owed never exceeds the GBP 1,000k limit: the peak is 999.9.
- **The Flexport 1.5M shared limit including "old stock-financing drawdowns still outstanding".** New freight draws peak at 1,071.5 (Base/Up Nexxus off, Downside, w/c 22 Mar 2027). The old drawdowns are not separately identifiable.
- **EBITDA, working capital, stock and the bridge (§11 second half).** Not rebuilt: no independent P&L source exists in the db (see A-001/A-002). Only the bridge's FY27 start and end cash were tested, and they match (§3).
- **`extendDoc`** (horizon extension of older tabs) is not active for WK51 and was not reconstructed.

## 3. Comparison: app vs independent engine

**Per case:**

| Case | Group 27 Dec 27, app | Group 27 Dec 27, engine | Max \|Δ\| entity closing | Max \|Δ\| category flow | Max \|Δ\| group | Lowest group (week) | Weeks < 4,000 |
|---|---|---|---|---|---|---|---|
| Base, Nexxus off | 11,971.9 | 11,972.6 | 0.10 | 0.003 | 0.64 | 3,124.0 (26 Apr 27) | 7 |
| Upside, Nexxus off | 12,661.7 | 12,662.4 | 0.10 | 0.003 | 0.64 | 3,707.8 (26 Apr 27) | 1 |
| Base, Nexxus on | 10,208.5 | 10,208.6 | 0.10 | 0.003 | 0.14 | 4,443.4 (25 Jan 27) | 0 |
| Upside, Nexxus on | 9,819.8 | 9,819.9 | 0.10 | 0.003 | 0.14 | 5,983.7 (28 Dec 26) | 0 |
| Downside | 8,257.2 | 8,257.8 | 0.10 | 0.003 | 0.64 | 2,495.9 (26 Apr 27) | 14 |

**Per section.** Max |Δ| per entity-week, all cases, for cobros, pos, mkt, log, opex, int, tax, oth, one, ic and fund: **≤ 0.003**. Detail is in `results.json → comparison.max_abs_diff_by_section`.

**eline items.** All 53 assumption items (71 in Nexxus-on cases) match `elPays` week by week (max 0.000). No line is unmatched.

**HSBC ID schedule.** Matches `idfSched` exactly (max 0.0000).

**Differences above tolerance in the unmodified data:** none.

**Explained sub-tolerance differences:**
1. **Entity closing ≤ 0.10.** Her stored entity `eop` differs from bank opening + Σ her own categories by up to 0.1 (ILT 0.100, KGP 0.086, TUT 0.077, …). This is rounding inside her model; the app trusts the stored `eop`.
2. **Group ≤ 0.64.** In no-sale views, the app's group = stored group eop + cumulative `scen.fc.net`, while its entities use `scen.ent.flow`. The two differ by 0.525 cumulative (C-006). Add item 1, and the engine (group = Σ entities) differs by up to 0.637.

**Differences above tolerance in modified-input runs (all caused by app behaviour, listed as findings):**

| Run | Δ | Cause |
|---|---|---|
| `badsec_oth` | 500.0 on SMO and on the group from 1 Feb 2027 (97 cells) | The app drops an item whose `sec` ("oth", a valid entity category) is not a consolidated section. The engine counts it (C-002) |
| `pay_outside` | 0 vs 0 (both exclude) | The engine lists the 4 dropped legs; the app gives no signal (C-001) |
| `newentity`, `icunknown` | Engine = app on the 7 entities | The app's group ≠ Σ entities by 500 (C-003) |

**Other cross-checks:**
- **`ebEnt` bridge.** "Starting cash (4 Jan 2027)" and "Ending balance" per entity and group equal the engine's opening at 4 Jan 2027 and closing at 27 Dec 2027, within 1.0, in all 5 cases.

## 4. Identity tests (§12), per case × entity × week

| Identity | Result |
|---|---|
| Opening = previous closing (app, 7 entities + group, 54 transitions × 5 cases) | **Pass.** No reset. The only override is the documented first opening = bank 11 Dec 2026 (Σ 6,330.8, every entity exact) |
| Σ entity categories = closing − opening (app) | Pass (0 breaks) |
| Group net = closing − opening (app) | **Fail:** −3.03/week for 31 weeks from 31 May 2027, Σ −93.6 to −94.0 (C-008) |
| Group sections = Σ entity categories excluding IC (app) | **Fail:** +3.03/week, same weeks (C-008) |
| Group = Σ entities (app) | Fail ≤ 0.524 in no-sale views; pass with Nexxus on (C-006) |
| Group = Σ entities (engine) | By construction; additivity verified in 300 random runs |
| IC nets to zero at group level each week | **Pass.** Model sweeps incl. no-sale delta: ≤ 0.01. IC items: 0.00. App: ≤ 0.01 |
| Model sweeps vs their reversal items, per entity-week | **Fail:** ONC +413.6 (28 Dec 26) and BOB −121.6 (28 Jun 27) in Nexxus-off/Downside; ONC +388.8 (15 Feb 27), +35.8 and BOB −121.6 (18 Jan 27) with Nexxus on (C-007) |
| Monthly = Σ weekly; annual = Σ monthly; period closing − opening = flows (engine, group and every entity) | Pass. The app has no monthly control; its weekly cash aggregated by month equals the engine's within 1.0 |
| Each visible item counted exactly once (ledger Σ per item = in-horizon pay) | Pass |
| Model one-offs fully replaced by items (base reversal) | Pass. Model tax kept after reversal: SMO −232 (US sales tax lines), ONC/KGP −129.3 each with Nexxus on (2026 VAT). Not double counted with items |
| Timing items: stored pay = recomputed legs | Pass inside the horizon. `tim-w51-htl-dno` has a −100 leg on 7 Dec 2026 that is outside the horizon and silently dropped (C-001; see B-006) |
| Facility debt identities | HSBC +1M: every bond repaid exactly 10 weeks later. Flexport freight: every draw repaid 12 weeks later × 1.03. Exceptions: KGP Nexxus-on draws are never repaid (C-005); balances still owed at the horizon end (C-011). Shopify: draw 1,975.2, repaid 2,121.4 (= draw + AUD 222k fee) within the horizon |
| HSBC ID facility owed ≤ limit (GBP 1,000k) | Pass (peak 999.9) |

**Sweeps:**
- **Pass** in all 5 cases:
  - no IC item takes its donor below its minimum in the sweep week (200; SMO 250; 0 for KGP after its close sweep);
  - TUT never sweeps;
  - no sweep under 50.
- The only HTL → entity movements are the `ic-ovr-*` reversals of model sweeps (34 in no-sale views, 16 with Nexxus on). Their imperfect matching is C-007.

**Minimum monitoring (engine = app):**

| Case | Group weeks < 4,000 | Entities below minimum (weeks, lowest) |
|---|---|---|
| Base, Nexxus off | 7 (low 3,124.0, 26 Apr 27) | TUT 9 (−707.7, 25 Jan 27; 7 weeks negative); BOB 4 (137.6); HTL 2 (−52.2, 24 May 27) |
| Upside, Nexxus off | 1 (3,707.8) | TUT 7 (−546.1); BOB 4 (137.6); HTL 2 (7.8) |
| Base, Nexxus on | 0 (low 4,443.4) | TUT 9 (−707.7) |
| Upside, Nexxus on | 0 (low 5,983.7) | TUT 7 (−546.1) |
| Downside | 14 (low 2,495.9, 26 Apr 27) | TUT 8 (−597.4); ILT 3 (−84.1, 29 Mar 27); BOB 4 (137.6); HTL 5 (−523.5, 24 May 27) |

**Calendar:**
- 55 consecutive Mondays; 52 weeks start in 2027.
- ISO week 53 (w/c 28 Dec 2026) is in the horizon and treated as an ordinary week.
- 52 of 55 stored `weekNums` are wrong (A-020).
- FY by week start:
  - FY27 includes w/c 27 Dec 2027, which runs to 2 Jan 2028 (−1,021.8 Base on; −811.1 Downside).
  - Dec-26 includes 1–3 Jan 2027 (−216.7 / −265.6).
- See C-010.

## 5. Property tests (§14)

| Property | Method | Result |
|---|---|---|
| A receipt never lowers cash | 100 random receipts (engine): Δ = +a from its week onward for its entity only, 0 elsewhere. App: ONC +500 in the Downside | **Pass** |
| A payment never raises cash | 100 random payments (engine). App: HTL −1,234.5 with Nexxus on | **Pass** |
| A receipt on a facility-financed line | +300 on Argos (HSBC ID), w/c 4 Jan 2027 | Pass (never negative): cash +0 that week (everything repays HSBC), +48 the next, +300 thereafter. **The same +300 entered as an adjustment gives +300 at once: C-004** |
| Removing a financing item removes its proceeds and repayments | Each lever on/off × 5 cases (engine and app); CH injection and HSBC ID removed through the app | Pass mechanically: draws and repayments sit in the same item. Removing the CH injection: −5,000 from week 1, no repayment exists (B-010). Refi 25M/20M: proceeds only, no repayment, interest or fees exist (A-006). Removing the HSBC ID: TUT +134.8, −444.5, −184.4, −88.2, +328.5, +580.4 by week (the owed balance is not repaid in the horizon) |
| A lever changes only its own items | For each case × {refi, shopify, goglobal, flexport, hsbc}, the items whose visibility changes ⊆ {lever = L, leverOff = L, and nxf for flexport}; Δgroup = Σ pay of those items | **Pass**, 25/25. Deltas at 27 Dec 27: refi +25,000 (Downside +20,000); shopify −146.2; goglobal −1,900; flexport −733.3 / −614.4 / −41.0 / 0; hsbc +1,220.9 (Downside +876.7) |
| No contamination between cases | The 5 cases computed on a fresh page vs the same 5 at the end of 31 sequential lever runs on one page | **Pass** (0.000). The main `C()` path does not leak. A-004's `altView` leak is in another code path |
| Nexxus on removes the right flows and adds proceeds | Base and Upside, on vs off | Proceeds 8,750 = ONC 3,542.3 + BOB 3,064.9 + HTL 2,142.8 (KGP shares); 0 when off and in the Downside. TUT and ILT unchanged. SMO changes (pos −406 / −401, sweeps +410 / +400) only through the documented shared Flexport facility (the 27 items are all `fxfrt`/`fxpc` or SMO sweep items). HTL items that switch are all sale-only (deal fees, proceeds, Amazon-team saving, retention bonus). After completion, ONC and BOB still collect Tutti Amazon EU/US payouts (+498 / +846 from Apr 27, Base) and pay their Tutti stock and PPC. This is consistent with "Tutti on Amazon: EU in ONC, US in BOB". BOB keeps paying "Insurance – Vouch" (−470 Apr–Dec) after its asset sale: assumption to confirm |
| Linearity / additivity | 300 random combined perturbations | **Pass** (0 failures). The 12 replayed through the app match the engine within 0.10 / 0.003 / 0.64 |

## 6. Stress and boundary tests (§13)

| Test | Result |
|---|---|
| Zero opening cash (all entities), engine + app (Base on, Downside) | Pass: every closing shifts by exactly −opening. Group low becomes −1,887.4 (Base on) / −3,834.9 (Downside) |
| Opening −1,000 per entity | Pass (exact shift) |
| Zero receipts for each entity (engine; app for TUT and SMO) | Pass arithmetically (end Δ = −Σ collections: TUT −45,156.8, ILT −26,447.0, SMO −13,871.0, ONC −9,840.3, KGP −6,749.7, BOB −8,142.1). **TUT still repays 1,614.1 of HSBC ID facility "from collections" that no longer exist (C-004)** |
| Payment in the first week (14 Dec 26) and the last (27 Dec 27), app | Pass: the effect starts exactly in that week, −777 to the end |
| Payment dated 3 Jan 2028, 7 Dec 2026, 31 Dec 2027 (a Friday inside the last week) or 2 Mar 2027 (a Tuesday) | **App: group unchanged, no error, no flag.** Engine: 4 legs listed as dropped (C-001). Existing data: `eln-tut-payrun-ryan-2026-12-07` (−223.45) and the D&O timing leg (−100) |
| Section not in the consolidated forecast; unknown entity; IC from an unknown entity (app) | **Silent loss or misallocation** (C-002, C-003) |
| Amount 1e9 | Pass (Δ exact) |
| All items removed (model only), app vs engine, 3 cases | Pass (≤ 0.10 / 0.000 / 0.64) |
| Week 53 and year end | ISO week 53 handled as a normal week. FY boundary by week start (C-010) |
| Random (seed 20261215) | Seed and counts are in §1; 0 failures |

## 7. Findings

Impact is in USD'000. "Related" marks a finding already raised by A or B: I count it again because my independent rebuild found it again.

### C-001 · MEDIUM · programming / data integrity · Cash dated on a key that is not a horizon Monday disappears silently
- **Evidence:** I added one ILT opex item with legs on 3 Jan 2028 (−999), 7 Dec 2026 (−555), 31 Dec 2027 (−333) and 2 Mar 2027 (−111). The app's group and entity closings are unchanged and there is no page error. `C()` skips any key where `indexOf < 0`. The engine lists all four legs.
- **Existing cases:**
  - `eln-tut-payrun-ryan-2026-12-07-w51` (−223.45, typed for a week before the horizon);
  - the −100 leg of `tim-w51-htl-dno` (moved to 7 Dec).
- **Expected:** every pay key is a horizon Monday. Anything else is rejected, or shown in a "before / after horizon" total.
- **Actual:** silently ignored. That includes a payment dated 31 Dec 2027, which lies inside the last horizon week.
- **Impact:** 323.4 of existing entries today; unbounded for future edits and packs.
- **Fix (proposal):** validate pay keys on save and on pack load, and add a control row "items outside the horizon".
- **Related:** B-006, B-021.

### C-002 · MEDIUM · programming / consolidation · An item whose section is not a consolidated section is dropped from entity and group cash
- **Evidence:** an SMO adj item with `sec:"oth"` and −500 on 1 Feb 2027. "oth" is an existing entdetail category, but there is no "oth" forecast section. The app shows Δ = 0 everywhere; the engine shows −500 (97 cells above tolerance). The cause is `C()`: `if(!s)continue`.
- **Expected:** counted, or rejected with a message. **Actual:** silently ignored.
- **Current data:** 0 items affected.
- **Impact:** the full amount of any such item.
- **Fix:** validate `sec` against the section list; add a load-time control.

### C-003 · MEDIUM · consolidation · Group ≠ Σ entities when an item names an entity outside the seven
- **Evidence:**
  - Item `e:"NEWCO"` −500: app group −500, Σ entities 0.
  - IC item from `"XYZ"` to HTL +500: HTL +500, group 0.
  - Either way group − Σ entities = −500.5 at 27 Dec 27, with no warning.
- **Expected:** group = Σ entities for "TUT … HTL (+ any other)" (§7).
- **Current data:** 0 such items.
- **Impact:** the full amount.
- **Fix:** validate `e`/`from`/`to`; compute the group as Σ entities.

### C-004 · MEDIUM · treasury methodology / financing · HSBC ID facility repayment ignores collection changes entered as adjustments
- **Evidence:**
  - The same +300 receipt from Argos (a financed customer) in w/c 4 Jan 2027:
    - typed on the line: TUT +0, +48, +300 by week (it first repays the facility);
    - entered as an adjustment: +300 at once.
  - Split adjustments to financed customers that the facility ignores: −504.4 (Base), −247.9 (Upside), −4,070.3 (Downside: `adj-dn27-tut-b2b`, `adj-dn27-tut-ocf26-cobros`, rebates, Q1 changes).
  - With all TUT collections removed by an adjustment, TUT still repays 1,614.1 to HSBC.
- **Expected:** the facility is repaid from the financed collections actually forecast.
- **Actual:** repaid from model line + typed-line changes only.
- **Impact:** the facility is fully repaid by 18–25 Jan 2027 in all cases, so this is timing only. TUT cash is understated by up to 194.1 (Base, w/c 11 Jan 2027) and 157.3 (Upside, Downside), in weeks when TUT is already below its minimum. It would be larger with new draws.
- **Fix:** compute financed collections from the final entity line values (model + every item on those lines).
- **Related:** new; S6.

### C-005 · LOW · M&A / financing (assumption to confirm) · KGP Flexport freight draws swept to HTL before the share sale, never repaid
- **Evidence:** `adj-fxfrt-kgp-salebase-w51` (Base, Nexxus on) draws 1.69 / 3.97 / 44.65 on 11, 18 and 25 Jan 2027. `ic-close-kgp-2027-01-25-base-w51` sweeps KGP's cash to HTL on 25 Jan. There is no repayment. ONC/BOB/SMO repay theirs at +12 weeks × 1.03.
- **Impact:** group +51.8 against a consistent treatment. The debt leaves with KGP (share deal).
- **Fix:** confirm cash-free/debt-free terms; either repay before completion or reduce the KGP proceeds.

### C-006 · LOW · consolidation / rounding · App group closing ≠ Σ of its entity closings (≤ 0.524)
- **Cause:** in no-sale views, `scen.fc.net` and Σ `scen.ent.flow` differ by 0.525 cumulative. Entity `eop` also carries up to 0.1 of model rounding against the bank opening + Σ categories.
- **Impact:** 0.5.
- **Fix:** derive the group as Σ entities.
- **Related:** A §7.

### C-007 · HIGH · intercompany · Model sweeps and their reversal items do not cancel (independent reproduction of B-001)
- **Evidence:** residual per entity-week of model IC + `ic-ovr-*`:
  - Nexxus off and Downside: ONC +413.6 (28 Dec 26), BOB −121.6 (28 Jun 27);
  - Nexxus on: ONC +388.8 (15 Feb 27) and +35.8, BOB −121.6 (18 Jan 27);
  - small ±7.3 / ±10.9 / ±1.0 elsewhere.
- **Impact:** group-neutral; ONC/HTL entity cash wrong by up to 413.6 in the affected weeks.
- **Fix:** regenerate the reversals from the current model IC, and add a residual = 0 test.
- **Related:** B-001.

### C-008 · MEDIUM · data integrity · Group sections ≠ Σ entity categories; group net ≠ Δ closing (reproduced)
- **Evidence:** +3.03/week for 31 weeks from 31 May 2027 (Σ 93.6 to 94.0), in all cases.
- **Impact:** 94; on section views only, not the closing.
- **Related:** A-009, B-008.

### C-009 · HIGH · treasury / minimum cash · Minimum cash breached with no funding or sweep response (reproduced)
- **Evidence:** the table in §4.
  - Group below 4,000 for 7 weeks (Base off), 1 (Upside off) and 14 (Downside), low 2,495.9.
  - TUT negative 6–7 weeks from 21 Dec 2026, low −707.7.
  - HTL −523.5 and ILT −84.1 in the Downside.
  - BOB 137.6 against its 200 minimum.
- **Impact:** a group shortfall of up to 1,504.1 below the minimum (Downside, 26 Apr 27).
- **Fix:** show the shortfalls; Joanna decides funding.
- **Related:** A-007, B-005.

### C-010 · LOW · dates / aggregation · Week labels and year boundaries
- 52 of 55 `weekNums` are wrong.
- FY27 by week start includes 28 Dec 2027–2 Jan 2028 and excludes 1–3 Jan 2027.
- **Fix:** use `isoWeek()`, and state the FY convention on the bridge.
- **Related:** A-020, A-021.

### C-011 · LOW · financing / model limitation · Closing cash includes facility money still owed at 27 Dec 2027
- **Evidence:**
  - Flexport freight still owed at the horizon end: 805.5 (Base/Upside Nexxus off), 678.4 (Downside), 50.3 (Base on).
  - The HSBC +1M lever adds 1,293.5 (943.8 Downside).
  - None of this is shown as a liability.
- **Impact:** up to 2,099 of the closing is borrowed money.
- **Fix:** add a facility balance / net-debt row per case.
- **Related:** A-006.

## 8. What passed, and what it does and does not prove

The following hold in the unmodified data, in every case:
- opening = previous closing;
- no reset other than the documented bank opening;
- entity flows = Δcash;
- IC = 0 at group level;
- monthly = Σ weekly; annual = Σ monthly;
- receipt and payment monotonicity;
- lever isolation;
- Nexxus proceeds 8,750 only in the sale cases;
- no contamination of the main engine between cases;
- every sweep respecting donor minimums.

The app and the independent engine agree within tolerance on 72 app runs.

**This proves that the app adds up her model and the items correctly. It does not prove that the model lines or the item amounts are right.** Those are inputs shared by both engines (§2, "could not reconstruct"). The material open issues are therefore the data and methodology findings (C-007, C-009, and A/B), together with the validation gaps C-001 to C-004, which would let a future edit lose cash silently.
