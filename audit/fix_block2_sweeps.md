# Fix block 2: cash sweeps (questionnaire 2.1, 2.2, 2.3)

15 Dec 2026, Claude (agent S). Subject: `page/index_S.html` (copy of the working page with the block-1 fixes) and the db copy `/tmp/dbS` (copy of `data/wk51_live_db`).
Nothing published, nothing written to the live db, no git. Scratch, scripts and evidence: `/tmp/fixS/`. Changed item ids: `/tmp/fixS/changed_items.txt` (220).
No timing, PO or budget item was touched (bud27, dn27, herdn, 13w belong to the other copy, `/tmp/dbT`).

## 1. Conclusion

- **2.1 done.** Her model's own intercompany (entdetail `ic` plus the case deltas of `scen/2026-12-14`) is now taken out exactly by the page, in every case and every lever combination. The residual per entity-week is 0.000 (before: ONC +413.6 on 28 Dec / +388.8 on 15 Feb, BOB −121.6, KGP/ONC ±7–36). The 50 `ic-ovr-*-w51` items are disabled.
- **2.2 done, but one test expectation does not hold.** `tim-w51-htl-dno` is disabled. Group cash moves by exactly −100.0 from 28 Dec in **all five cases**, not only in Downside and Nexxus-off. In Nexxus-on the timing item was cancelling `w51-exc-19` ("Insurance", −100 on 28 Dec, category "Sanlucar fees", sale-only), and that payment now counts. The timing item's own note says WK50 had the D&O as "Insurance −100k on 28 Dec", so `w51-exc-19` is most probably the same D&O payment.
  - **To confirm with Joanna:** if the D&O was paid before the horizon (as the timing item implied), `w51-exc-19` should also be disabled. Nexxus-on would then be unchanged. I did not touch it: it is outside the approved list.
- **2.3 done.** The page computes the month-end sweeps per case inside `C()`, after every change:
  - `ic-mesw-*-w51` static sweeps: 169 active items disabled (data kept).
  - Kept as items: the 12 "sweep of Nexxus proceeds" items, the 2 `ic-close-kgp-*-w51` share-deal closing sweeps, and Joanna's own booked transfer `ic-mxd1ozke013f-w51` (SMO → HTL 350k, 21 Dec).
  - Shown in Transfers as "model sweep (auto)", with Edit and Remove. An override is per entity, month and case.
  - Group cash is unchanged apart from the D&O (IC only).
  - An independent recomputation matches to 0.000 on every sweep.

## 2. What changed

### Database (`/tmp/dbS/items`, 220 items, all kept with their data under `disabled`)

| Group | Items | Change |
|---|---|---|
| `ic-ovr-*-w51` (reversals of her model's sweeps) | 50 | `pay` moved to `disabled.q2` (why, date 2026-12-15, ref "Joanna questionnaire 2.1"), `pay={}`, `lc=0`, label and note marked |
| `ic-mesw-*-w51` static month-end sweeps (not the Nexxus-proceeds ones) | 169 | Same, ref "Joanna questionnaire 2.3" |
| `tim-w51-htl-dno` | 1 | `pay`, `amt`, `fcw`, `w` moved to `disabled.q2_2` with the reason, date 2026-12-15, ref "Joanna questionnaire 2.2"; `pay={}`, `amt=0` |

`ic-mesw-*` items whose `pay` was already empty were left as they were. WK50 (`week` 2026-12-07) items are untouched.

### Page (`page/index_S.html`, about 66 changed lines)

**`C(doc)`**, only for week docs from 2026-12-14 on (`AUTO_SW_FROM`; older weeks are byte-identical in output, checked on WK50):
1. Each entity's model `ic` (scenario-adjusted entdetail) is reversed, as the line "Her model's sweeps removed".
2. Each entity's sweeps are computed on the path after every item:
   - **Which entities:** not TUT, not HTL.
   - **When:** at each month-end week (the last week-start in its month, from next week on; the last horizon week counts).
   - **How much:** `lc = floor((min over later weeks of the path − sweeps already made − minimum)/fx/10)×10`, kept only if `lc×fx ≥ 50`.
   - **Minimum:** `entMin` (settings 200, SMO 250).
   - **Closing entities:** an entity with a visible `src:"close"` item sweeps nothing from that week, and the "later weeks" stop at the close week.
   - **Direction:** HTL receives the mirror amount. No top-up or funding is ever generated.
3. Overrides: an `ic` item with `src:"swov"`, `swov:{c:case,e,m,lc,usd}` and `pay:{}` replaces that entity-month's amount (0 = no sweep) in that case only. The other months are recomputed around it, and the override counts as a fixed outflow in the "later weeks" test.
4. Outputs `fc.autoSw` (for Transfers) and `fc.sysIc` (pseudo-items: removals and sweeps). These go into `ed.cats.ic` and `ed.lines.ic` and into the entity cash.

**Memo and cache:**
- The `C()` memo key now includes the case (`swCase()`, e.g. `base-nxoff`), and the signature includes `entityMin`.
- Every consumer that evaluates a case goes through `C()`, so all of them recompute the sweeps for their own case: altView, altGroupEop, levEop/levImpact, caseLive, Overview, board Excel and model Excel.
- **A-019:** the `levImpact` key is now a content hash (cyrb53) of all raw items, the settings and the scen docs, plus the identity of the weeks and entdetail. It is computed once per render. Before, it was the length of a JSON string.

**Other changes:**
- `flowX` and the board Excel entity blocks include the computed IC.
- The model Excel Items sheet carries the computed IC rows, so the entity formulas tie.
- **Transfers tab:** tags "model sweep (auto)", "Your amount" and "Removed".
  - Edit opens the form. Keeping From, To and Week saves an override (0 is allowed). Changing them sets the month to 0 and books a separate transfer.
  - Remove saves 0. "Restore auto" deletes the override.
- **Board Excel Transfers sheet:** the same statuses and reasons.

## 3. Tests (tolerances set before running)

| # | Test | Tolerance | Result |
|---|---|---|---|
| T1 | Group closing per week, 5 cases, vs `baseline/wk51_v189` (`engine/run_cases.js`) | 0.001, except the D&O | Every week is exactly 0.000 or −100.000. −100 from 28 Dec 2026 to 27 Dec 2027 (53 weeks) in **all 5 cases**. **Fails the stated expectation for Base/Upside Nexxus-on** (−100 there too); cause in §1. Same harness on the unmodified page and db: 0.000 vs baseline |
| T2 | Non-TUT entity swept below its minimum (every sweep, every later week up to close) | 0.01 | Pass: 5 cases, 15 lever runs, edit run |
| T3 | IC nets to zero at group level each week | 0.01 | Pass, all runs |
| T4 | Residual of her model's sweeps, per entity and week | 1e-6 | Pass: 0 in all runs |
| T5 | Entity IC = computed sweeps + kept IC items + model removal (nothing else) | 0.01 | Pass, all runs |
| T6 | Sweeps ≥ 50, multiples of 10 in local currency, never from TUT or HTL | exact | Pass |
| T7 | Levers refi/shopify/flexport/hsbc/goglobal on, Base (Nexxus off and on) and Downside: group vs original page with the same lever | 0.001 except D&O | Pass: only −100 from 28 Dec (D&O). Sweeps recompute: shopify changes 5–6, flexport 17–41, refi/hsbc/goglobal 0 (they move only HTL/TUT, so donor paths do not change) |
| T8 | Edit test: `adj-onc-tutti-amz-eu-w51` −500 on w/c 15 Mar 2027, all 5 cases | — | Group −500 from 15 Mar only. ONC sweeps fall by exactly 500 in total: BaseOff/UpOff/Down Jan 270→250, Feb 200→0, Mar 330→50; BaseOn Dec 1,660→1,300, Jan 140→0; UpOn Dec 1,430→940 plus re-phasing. ONC stays ≥200 |
| T9 | Independent check: `audit/C_engine/engine.py` ledger (own rebuild from raw JSON), model IC dropped, sweep rule re-implemented (`/tmp/fixS/indep.py`) | 1.0 | Pass, 25/25 runs: max sweep diff 0.000; max entity closing diff 0.101 (the known model rounding, C-006) |
| T10 | Override UI (Playwright, write mode, fake db) | — | Remove ONC Dec (BaseOff): Dec 0, Jan 270→1,980; Edit KGP Dec to 100: Jan 260→890; group unchanged; "Restore auto" returns exactly the original sweeps. Nexxus-on: override saved with the right body; an override for `base-nxon` does not apply in `base-nxoff` |
| T11 | Board Excel and model Excel build (ExcelJS and JSZip served locally; LibreOffice recalc) | 0.5 | Both build in all cases tested. 9,352–9,647 (board) and 66,683–66,833 (model) formulas: 0 cached-vs-recalculated mismatches; model "Checks: OK". The board check row still shows the known 93–94 gap (A-009, unchanged) |
| T12 | Console or page errors | 0 | 0, apart from the blocked font and CDN requests in the sandbox |
| T13 | Speed and determinism | — | `C()` 10–23 ms per call (original 9–22 ms). Render times equal to the original (Overview with 5 levers 358 vs 330 ms). Deterministic: no clock or random input in the engine; override ids are deterministic |
| T14 | WK50 doc (2026-12-07) unchanged | exact | Pass (group and entities identical) |

## 4. Before / after per entity and case (USD'000; minimum 200, SMO 250, group 4,000)

"Before" is the original page on the original db. "After" is the new page on `/tmp/dbS`. For KGP with Nexxus on, the lowest point and weeks below cover only the weeks up to its closing week. Shortfalls are shown and **not funded** (rule: no automatic funding).

**Base NexxusOff**

| Entity | Min | Dec-27 closing before | after | Lowest before (week) | Lowest after (week) | Weeks below min before | after |
|---|---|---|---|---|---|---|---|
| TUT | 200 | 5,346.5 | 5,346.5 | -707.7 (2027-01-25) | -707.7 (2027-01-25) | 9 | 9 |
| ILT | 200 | 202.9 | 202.9 | 201.1 (2027-10-25) | 201.1 (2027-10-25) | 0 | 0 |
| SMO | 250 | 252.7 | 252.7 | 252.7 (2027-12-27) | 252.7 (2027-12-27) | 0 | 0 |
| ONC | 200 | 200.2 | 205.7 | 200.2 (2027-12-27) | 200.1 (2026-12-28) | 0 | 0 |
| KGP | 200 | 207.7 | 207.7 | 201.3 (2027-06-28) | 201.3 (2027-06-28) | 0 | 0 |
| BOB | 200 | 205.2 | 206.8 | 137.6 (2027-01-18) | 137.6 (2027-01-18) | 4 | 4 |
| HTL | 200 | 5,557.3 | 5,450.2 | -52.2 (2027-05-24) | -158.7 (2027-05-24) | 2 | 2 |
| Group | 4,000 | 11,971.9 | 11,871.9 | 3,123.8 (2027-04-26) | 3,023.8 (2027-04-26) | 7 | 7 |

**Upside NexxusOff**

| Entity | Min | Dec-27 closing before | after | Lowest before (week) | Lowest after (week) | Weeks below min before | after |
|---|---|---|---|---|---|---|---|
| TUT | 200 | 5,859.6 | 5,859.6 | -546.1 (2027-01-11) | -546.1 (2027-01-11) | 7 | 7 |
| ILT | 200 | 202.9 | 202.9 | 201.1 (2027-10-25) | 201.1 (2027-10-25) | 0 | 0 |
| SMO | 250 | 259.4 | 259.4 | 250.2 (2027-04-26) | 251.3 (2027-04-26) | 0 | 0 |
| ONC | 200 | 200.2 | 205.7 | 200.2 (2027-12-27) | 200.1 (2026-12-28) | 0 | 0 |
| KGP | 200 | 207.7 | 207.7 | 201.3 (2027-06-28) | 201.3 (2027-06-28) | 0 | 0 |
| BOB | 200 | 205.2 | 206.8 | 137.6 (2027-01-18) | 137.6 (2027-01-18) | 4 | 4 |
| HTL | 200 | 5,727.3 | 5,620.2 | 7.8 (2027-05-24) | -98.7 (2027-05-24) | 2 | 2 |
| Group | 4,000 | 12,661.7 | 12,561.7 | 3,707.6 (2027-04-26) | 3,607.6 (2027-04-26) | 1 | 3 |

**Base NexxusOn**

| Entity | Min | Dec-27 closing before | after | Lowest before (week) | Lowest after (week) | Weeks below min before | after |
|---|---|---|---|---|---|---|---|
| TUT | 200 | 5,346.5 | 5,346.5 | -707.7 (2027-01-25) | -707.7 (2027-01-25) | 9 | 9 |
| ILT | 200 | 202.9 | 202.9 | 201.1 (2027-10-25) | 201.1 (2027-10-25) | 0 | 0 |
| SMO | 250 | 256.7 | 256.7 | 250.3 (2027-10-04) | 250.3 (2027-10-04) | 0 | 0 |
| ONC | 200 | 249.2 | 204.7 | 200.1 (2027-03-22) | 200.0 (2027-05-31) | 0 | 0 |
| KGP | 200 | -0.0 | -0.0 | 200.0 (2027-01-25) | 200.0 (2027-01-25) | 0 | 0 |
| BOB | 200 | 200.3 | 201.9 | 200.3 (2027-12-27) | 201.9 (2027-12-27) | 0 | 0 |
| HTL | 200 | 3,952.8 | 3,895.8 | 2,152.0 (2026-12-21) | 2,152.0 (2026-12-21) | 0 | 0 |
| Group | 4,000 | 10,208.5 | 10,108.5 | 4,443.4 (2027-01-25) | 4,343.4 (2027-01-25) | 0 | 0 |

**Upside NexxusOn**

| Entity | Min | Dec-27 closing before | after | Lowest before (week) | Lowest after (week) | Weeks below min before | after |
|---|---|---|---|---|---|---|---|
| TUT | 200 | 5,859.6 | 5,859.6 | -546.1 (2027-01-11) | -546.1 (2027-01-11) | 7 | 7 |
| ILT | 200 | 202.9 | 202.9 | 201.1 (2027-10-25) | 201.1 (2027-10-25) | 0 | 0 |
| SMO | 250 | 258.5 | 258.5 | 251.0 (2027-12-06) | 251.0 (2027-12-06) | 0 | 0 |
| ONC | 200 | 204.0 | 249.5 | 200.3 (2027-02-22) | 200.8 (2027-07-26) | 0 | 0 |
| KGP | 200 | -0.1 | -0.1 | 200.0 (2026-12-28) | 200.0 (2026-12-28) | 0 | 0 |
| BOB | 200 | 204.1 | 205.7 | 200.6 (2027-01-25) | 202.2 (2027-01-25) | 0 | 0 |
| HTL | 200 | 3,090.7 | 2,943.6 | 1,415.3 (2027-11-22) | 1,308.2 (2027-11-22) | 0 | 0 |
| Group | 4,000 | 9,819.8 | 9,719.8 | 5,983.7 (2026-12-28) | 5,883.7 (2026-12-28) | 0 | 0 |

**Downside**

| Entity | Min | Dec-27 closing before | after | Lowest before (week) | Lowest after (week) | Weeks below min before | after |
|---|---|---|---|---|---|---|---|
| TUT | 200 | 3,071.7 | 3,071.7 | -597.4 (2027-01-25) | -597.4 (2027-01-25) | 8 | 8 |
| ILT | 200 | 200.8 | 200.8 | -84.1 (2027-03-29) | -84.1 (2027-03-29) | 3 | 3 |
| SMO | 250 | 253.4 | 253.4 | 251.8 (2027-08-30) | 251.8 (2027-08-30) | 0 | 0 |
| ONC | 200 | 200.2 | 205.7 | 200.2 (2027-12-27) | 200.1 (2026-12-28) | 0 | 0 |
| KGP | 200 | 207.7 | 207.7 | 201.3 (2027-06-28) | 201.3 (2027-06-28) | 0 | 0 |
| BOB | 200 | 205.2 | 206.8 | 137.6 (2027-01-18) | 137.6 (2027-01-18) | 4 | 4 |
| HTL | 200 | 4,118.8 | 4,011.7 | -523.5 (2027-05-24) | -630.0 (2027-05-24) | 5 | 7 |
| Group | 4,000 | 8,257.2 | 8,157.2 | 2,495.7 (2027-04-26) | 2,395.7 (2027-04-26) | 14 | 14 |

**Shortfalls left for Joanna (funding need, not fixed):**
- TUT: −708 (Base) / −546 (Upside) / −597 (Downside), 7–9 weeks from 21 Dec. TUT never sweeps or receives.
- BOB: 137.6 on 18 Jan in Nexxus-off and Downside, 4 weeks. Its own path is below 200 before any sweep, so no sweep caused it.
- ILT: −84.1 (29 Mar, Downside), 3 weeks.
- HTL:
  - BaseOff −158.7, UpOff −98.7, 24 May, 2 weeks.
  - Downside −630.0, 7 weeks (was −523.5, 5 weeks).
  - The change is −100 from the D&O plus the removal of the stale reversals: ONC +413.6 / BOB −121.6 now offset by different sweeps.
- Group: below 4M for 7 weeks (BaseOff), 3 (UpOff, was 1), 14 (Downside). The difference is the D&O.

## 5. Computed sweeps per case, and differences from the static items

- **Base NexxusOff** (54 sweeps, total 17,718.2): ONC: 26-12 1,710, 27-01 270, 27-02 200, 27-03 330, 27-04 130, 27-05 480, 27-06 290, 27-07 320, 27-08 370, 27-09 210, 27-10 210, 27-11 420, 27-12 340; KGP: 26-12 730, 27-01 260, 27-02 240, 27-03 300, 27-04 170, 27-05 420, 27-06 330, 27-07 300, 27-08 320, 27-09 220, 27-10 170, 27-11 230, 27-12 210; BOB: 27-02 200, 27-03 160, 27-04 170, 27-05 360, 27-06 280, 27-07 290, 27-08 360, 27-09 210, 27-10 270, 27-11 330, 27-12 250; SMO: 26-12 80, 27-02 140, 27-03 250, 27-04 250, 27-05 430, 27-06 210, 27-07 300, 27-08 310, 27-09 190, 27-10 150, 27-11 280, 27-12 160; ILT: 26-12 516, 27-05 222, 27-06 379, 27-11 1,157, 27-12 634
- **Upside NexxusOff** (54 sweeps, total 17,888.2): ONC: 26-12 1,710, 27-01 270, 27-02 200, 27-03 330, 27-04 130, 27-05 480, 27-06 290, 27-07 320, 27-08 370, 27-09 210, 27-10 210, 27-11 420, 27-12 340; KGP: 26-12 730, 27-01 260, 27-02 240, 27-03 300, 27-04 170, 27-05 420, 27-06 330, 27-07 300, 27-08 320, 27-09 220, 27-10 170, 27-11 230, 27-12 210; BOB: 27-02 200, 27-03 160, 27-04 170, 27-05 360, 27-06 280, 27-07 290, 27-08 360, 27-09 210, 27-10 270, 27-11 330, 27-12 250; SMO: 26-12 80, 27-02 140, 27-03 250, 27-04 310, 27-05 500, 27-06 260, 27-07 300, 27-08 310, 27-09 190, 27-10 150, 27-11 280, 27-12 150; ILT: 26-12 516, 27-05 222, 27-06 379, 27-11 1,157, 27-12 634
- **Base NexxusOn** (29 sweeps, total 8,818.2): ONC: 26-12 1,660, 27-01 140, 27-05 50, 27-07 50, 27-08 50, 27-09 60, 27-11 90, 27-12 50; KGP: 26-12 890; BOB: 26-12 180, 27-01 120, 27-08 80, 27-11 100, 27-12 50; SMO: 26-12 190, 27-04 170, 27-05 510, 27-06 350, 27-07 260, 27-08 220, 27-09 120, 27-10 90, 27-11 280, 27-12 150; ILT: 26-12 516, 27-05 222, 27-06 379, 27-11 1,157, 27-12 634
- **Upside NexxusOn** (26 sweeps, total 7,698.2): ONC: 26-12 1,430, 27-05 50, 27-07 60, 27-08 50, 27-09 50, 27-11 100; BOB: 26-12 180, 27-01 120, 27-08 80, 27-11 100, 27-12 50; SMO: 27-02 120, 27-04 300, 27-05 580, 27-06 400, 27-07 260, 27-08 220, 27-09 120, 27-10 90, 27-11 290, 27-12 140; ILT: 26-12 516, 27-05 222, 27-06 379, 27-11 1,157, 27-12 634
- **Downside** (50 sweeps, total 15,904.7): ONC: 26-12 1,710, 27-01 270, 27-02 200, 27-03 330, 27-04 130, 27-05 480, 27-06 290, 27-07 320, 27-08 370, 27-09 210, 27-10 210, 27-11 420, 27-12 340; KGP: 26-12 730, 27-01 260, 27-02 240, 27-03 300, 27-04 170, 27-05 420, 27-06 330, 27-07 300, 27-08 320, 27-09 220, 27-10 170, 27-11 230, 27-12 210; BOB: 27-02 200, 27-03 160, 27-04 170, 27-05 360, 27-06 280, 27-07 290, 27-08 360, 27-09 210, 27-10 270, 27-11 330, 27-12 250; SMO: 26-12 120, 27-02 130, 27-03 140, 27-05 250, 27-07 150, 27-08 360, 27-09 150, 27-10 60, 27-11 300, 27-12 100; ILT: 27-06 144, 27-11 1,542, 27-12 399

Differences from the offline static items:
- Base NexxusOff: 54 static → 54 computed; 14 differ: BOB 2027-06-28: 160 → 280; KGP 2026-12-28: 740 → 730; KGP 2027-01-25: 250 → 260; KGP 2027-02-22: 250 → 240; KGP 2027-05-31: 410 → 420; ONC 2026-12-28: 2,120 → 1,710; ONC 2027-01-25: 280 → 270; ONC 2027-03-29: 320 → 330; ONC 2027-04-26: 140 → 130; ONC 2027-05-31: 490 → 480; ONC 2027-07-26: 310 → 320; ONC 2027-08-30: 380 → 370; ONC 2027-09-27: 200 → 210; ONC 2027-11-29: 430 → 420
- Upside NexxusOff: 54 static → 54 computed; 14 differ: BOB 2027-06-28: 160 → 280; KGP 2026-12-28: 740 → 730; KGP 2027-01-25: 250 → 260; KGP 2027-02-22: 250 → 240; KGP 2027-05-31: 410 → 420; ONC 2026-12-28: 2,120 → 1,710; ONC 2027-01-25: 280 → 270; ONC 2027-03-29: 320 → 330; ONC 2027-04-26: 140 → 130; ONC 2027-05-31: 490 → 480; ONC 2027-07-26: 310 → 320; ONC 2027-08-30: 380 → 370; ONC 2027-09-27: 200 → 210; ONC 2027-11-29: 430 → 420
- Base NexxusOn: 27 static → 29 computed; 10 differ: BOB 2027-01-25: 0 → 120; ONC 2027-01-25: 300 → 140; ONC 2027-02-22: 270 → 0; ONC 2027-05-31: 0 → 50; ONC 2027-06-28: 70 → 0; ONC 2027-07-26: 0 → 50; ONC 2027-08-30: 80 → 50; ONC 2027-09-27: 50 → 60; ONC 2027-11-29: 100 → 90; ONC 2027-12-27: 0 → 50
- Upside NexxusOn: 26 static → 26 computed; 10 differ: BOB 2027-01-25: 0 → 120; ONC 2026-12-28: 1,660 → 1,430; ONC 2027-02-22: 200 → 0; ONC 2027-05-31: 0 → 50; ONC 2027-06-28: 70 → 0; ONC 2027-07-26: 0 → 60; ONC 2027-08-30: 80 → 50; ONC 2027-09-27: 60 → 50; ONC 2027-11-29: 90 → 100; ONC 2027-12-27: 50 → 0
- Downside: 50 static → 50 computed; 14 differ: BOB 2027-06-28: 160 → 280; KGP 2026-12-28: 740 → 730; KGP 2027-01-25: 250 → 260; KGP 2027-02-22: 250 → 240; KGP 2027-05-31: 410 → 420; ONC 2026-12-28: 2,120 → 1,710; ONC 2027-01-25: 280 → 270; ONC 2027-03-29: 320 → 330; ONC 2027-04-26: 140 → 130; ONC 2027-05-31: 490 → 480; ONC 2027-07-26: 310 → 320; ONC 2027-08-30: 380 → 370; ONC 2027-09-27: 200 → 210; ONC 2027-11-29: 430 → 420

The large ones are the stale-reversal fixes:
- ONC 28 Dec: −410 in no-sale. The +413.6 reversal no longer inflates ONC.
- BOB 28 Jun: +120. Her surviving −121.6 model sweep is gone.
- ONC Nexxus-on: the +388.8 / +35.8 reversals are gone.

The ±10 differences come from the stale small residuals.

## 6. Points to note / outstanding

1. **D&O (2.2):** see §1. Decide whether `w51-exc-19` is the same D&O, already paid. If yes, disable it too.
2. **Kept IC items are static:**
   - The Nexxus-proceeds sweeps and the KGP closing sweeps (`ic-close-kgp-*`, "leaves 200k") keep their amounts.
   - With "Lose Flexport" on in Base Nexxus-on, KGP leaves the group with 9.7 instead of 0. Before, it was −50.3. Its 200k assumption no longer holds exactly because the flexport draws change.
   - Making the KGP closing sweep computed too would be a separate change.
3. **`ic-mxd1ozke013f-w51`** (SMO → HTL 350k on 21 Dec, Joanna 9 Dec, "replaces the forecast sweep") is kept as her booked transfer. Strictly, it is neither a model sweep nor a Nexxus-proceeds sweep: confirm.
4. **Pre-existing A-017 seen in testing:** `saveItem` pushes into the case-filtered list. When a lever is ON, the lever-impact excursion re-filters from the raw list, so a new item (any kind, including a sweep override) disappears until the db snapshot arrives. With the real db the snapshot restores it. Not changed here.
5. **Excel:** the computed sweep amounts are written as values on the model Excel Items sheet and as rows of the board Transfers sheet. Entity cash formulas use them and tie. The sweep rule itself (MIN over later weeks) is not written as an Excel formula, so editing a line in the Excel does not re-sweep. This is a limitation of "fully formulated".
6. **Old static items with `pay` already empty** (WK51 `ic-mesw-*` marked "not needed") were left untouched. The WK50 sweep items are untouched and WK50 output is identical.
7. Not tested: a real Firestore round-trip of the override items (fake db only), and the "Amazon bleed-down" case (no data family; same code path, case key `bleed`).

## 7. Reproduce

From `/tmp/stk/sc`:
- `python3 /tmp/fixP/mkhook.py page/index_S.html /tmp/fixS/new_hook.html x`
- `OUT=/tmp/fixS/out NODE_PATH=$(npm root -g) node engine/run_cases.js /tmp/dbS /tmp/fixS/new_hook.html`
- `node /tmp/fixS/run2.js /tmp/dbS /tmp/fixS/new_hook.html /tmp/fixS/r_new.json [levers|edit]`
- `python3 /tmp/fixS/chk.py r_new.json chk.json`
- `python3 /tmp/fixS/indep.py`
- `node /tmp/fixS/ui.js|ui2.js|ui3.js|ui4.js /tmp/dbS /tmp/fixS/new_hook.html`
- `python3 /tmp/fixS/xlcmp.py`

The original page and db are kept as `/tmp/fixS/index_S_orig.html` and `/tmp/fixS/db_orig`.
