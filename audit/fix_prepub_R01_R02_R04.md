# Fix of pre-publication findings R-01, R-02 and R-04

Date: 15 Dec 2026. Source findings: `audit/PREPUB_block12_business.md`.

Scope of what was touched:
- Only the database copy `/tmp/dbF`, which was copied from `data/wk51_block2_db`, was edited: **5 items**, listed in `/tmp/fixF/changed_items.txt`.
- The page was not edited, the live db was not touched, nothing was published and no git commands were run.
- No item was deleted (1,797 before and after). Every replaced value is kept under `disabled.r01`, `disabled.r02` or `disabled.r04`, each with the dated note "15 Dec 2026, prepub audit R-0x".
- Integrity: on every changed item, `pay` equals the sum of the split, and `lcpay` equals `pay`.

Scripts, all in `/tmp/fixF/s/`:
- `bond.py` and `fix_r01.py` for R-01;
- `dcol.py` and `fix_r02.py` for R-02;
- `fix_r04.py` for R-04;
- `run.js`, the case runner plus the stock tab, cover and lines;
- `tab.py`, which builds the tables.

Runs:
- `engine/run_cases.js` on a hooked copy of `page/index_work.html`: `/tmp/fixF/out0` (before) and `/tmp/fixF/out1` (after).
- `/tmp/fixF/r0.json` and `r1.json` (stock tab and lines).
- The page computes the sweeps itself, so every figure below is after sweeps.

## R-01: TUT NetSuite PO item rebuilt (`adj-tut-nspo-w51`)

**NetSuite query (read-only SuiteQL, run today).**
- Filter: sub 17, PurchOrd with status B/D/E/F/P, trandate ≥ 1 Jul 2026, due date ≥ 14 Dec 2026.
- Unbilled amount = (|qty| − |qtybilled|) × rate.
- GBP = unbilled amount × `t.exchangerate`; USD = GBP × 1.2935.
- Each PO is placed in the week (Monday) of its due date. PO-TUT-01050 is excluded (it did not appear in the result).
- The per-PO list is in `/tmp/fixF/s/ns_tut.txt`.

| Due 14 Dec–7 Mar | POs | Transaction amount | GBP |
|---|---|---|---|
| CNY | 81 | 1,563,338 | 175,893 |
| GBP | 3 | 21,572 | 21,572 |
| USD | 9 | 251,923 | 189,312 |
| **Total** | 93 | | **386,777 (= 500.3 USD'000)** |

This matches Joanna's NetSuite figures: CNY and USD exactly, GBP +60, total +£60 (limit 5k).

**Changes to the item:**
- **Weeks covered.** The item covered POs due up to the week of 1 Mar only, so it was rebuilt on the same window.
  - The 5 CNY POs due after 7 Mar (£7.3k) are **not** loaded: from 8 Mar the 2027 purchase lines apply.
- **POs due 14–20 Dec are now back in the week of 14 Dec (55.1).** The 15 Dec "overdue" removal had emptied the whole week, but these POs are not overdue.

**Bond split.** Same rule as `/tmp/w13e/tut.py`:
- Y plus a draw-down in the week of the PO, and the repayment 10 weeks later.
- Only while HSBC bond outstanding stays ≤ 1.5M GBP, starting from 1,204.3k GBP at 14 Dec. The rest is paid in cash on Live PO Balance.
- The outstanding path is computed from the model's other HSBC lines. The result is the same in every case.

| | 14 Dec | 21 Dec | 28 Dec | 4 Jan | 11 Jan | 18 Jan | 25 Jan | 1 Feb | 15 Feb | 22 Feb | 1 Mar | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| NetSuite USD | 55.1 | 195.9 | 25.5 | 77.6 | 25.5 | 83.8 | 18.2 | 6.4 | 2.5 | 3.6 | 6.1 | 500.3 |
| Bond (Y + draw) | 55.1 | 97.7 | 25.5 | 77.6 | 25.5 | 83.8 | 18.2 | 6.4 | 2.5 | 3.6 | 6.1 | 402.0 |
| Cash | | 98.2 | | | | | | | | | | 98.2 |

- Repayments fall from 22 Feb to 10 May.
- Bond outstanding peaks at exactly 1,500k GBP on 21 Dec. It is never above 1.5M in any case (it was 1,382k before).
- The old item total was 2,111 (cash 1,787 + bond 324). It is now 500, so **+1,611 TUT cash** in every case.

**Other TUT items checked for the same conversion error.** Only `adj-tut-nspo-w51` converts NetSuite POs.
- `adj-tut-nspo-w50` has the old method, but it is the 7 Dec snapshot and is not visible in week 14 Dec, so it was left alone.
- `adj-13w-tut-ydup-w51`, `-fixedpo`, `adj-tut-q1-pos`, `-no-au-stock`, `-ic-ilt-stock`, `-budcogs-stock` and the `dn27-tut-*` items do not convert NetSuite PO amounts, and none of them acts before 8 Mar.

## R-02: ILT purchases follow sales

**Cut in gross collections** (incl. GST), from the `disabled.q16` and `disabled.w8mar` data of the visible ILT collection items:

| | Jan–Feb (3.1) | From 8 Mar (q16, 1.6) | Total |
|---|---|---|---|
| Base / Upside, Nexxus off and on | 975.9 | 1,783.0 | 2,758.9 |
| Downside | 194.6 (bud27 cut net of the dn27 Jan–Feb removal) | 1,783.0 | 1,977.6 |

**K = 0.433, not 0.465.**
- 0.465 (RULES / `STK_K`) was calibrated as budget COGS at budget FX over gross collections.
- The page's stock and EBITDA tabs apply `ebK` = 0.465 × (model AUD 0.65352 / budget AUD 0.70243) = **0.4326** to the model's USD collections. Example check on TUT: 0.487 → 0.469 = £15.6M COGS / £33.3M collections.
- With 0.433 the purchase cut equals exactly the cost of sales the page removes, so stock moves only by timing.
- With 0.465 purchases would be cut 7% more than the cost of the lost sales: about −89 Base / −64 Downside of stock by Dec-27. That breaks the rule "cut ≤ cost of lost sales".
- The reviewer's 0.433 is therefore correct.
- Note: `adj-dn27-ilt-poslag-w51`, `cover3` and `stockneed` use 0.465 in their notes. That is not changed here.

**Phasing.**
- Purchases are cut 4 weeks before the sale week (1-month lead), only from 8 Mar.
- Any amount whose lead week falls in the first 13 weeks is spread evenly over the 4 March weeks, because those weeks stay equal to placed POs. This covers all of the Jan–Feb part and the purchases for March sales.

**Folded into existing ILT items, on the Live POs - Balance line.** No new item or line.

| Item | Cases | Less spend | By month |
|---|---|---|---|
| `adj-ilt-newpos-2027-w51` (q16 part) | all | 771.4 | Mar 143, Apr 52, May 106, Jun 85, Jul 60, Aug 72, Sep 67, Oct 72, Nov 115 |
| `adj-ilt-stockneed-nodown-w51` (Jan–Feb part) | Base / Upside | 422.2 | Mar |
| `adj-ilt-stockneed-down-w51` (Jan–Feb part) | Downside | 84.2 | Mar |

Totals: Base/Upside 1,193.6, Downside 855.6. ILT 2027 purchases go from 12,426 to 11,232 (Downside from 10,920 to 10,064).

**ILT stock and cover** (stock tab; cover = months of the next 3 months' cost of sales):

| Case | Dec-27 stock before → after | Dec-27 cover before → after | Lowest cover Mar–Dec, after |
|---|---|---|---|
| Base / Upside, off and on | 4,656 → 3,463 | 6.8 → 5.0 | 3.1 (Mar) |
| Downside | 4,275 → 3,419 | 6.9 → 5.5 | 3.7 (Apr) |

Jan–Feb cover is unchanged (2.7 / 3.2, placed POs).

## R-04: TUT opex double-count correction restored (`adj-bud27-tut-opex-w51`)

- The 9 weeks 4 Jan–1 Mar were restored from `disabled.w8mar`: **+433.45**.
- The whole item is the opex correction on Payrun Opex other (budget overheads minus the double-counted model lines), so all of it is the opex part.
- The other TUT 3.1 removals stay from 8 Mar: collections 549, marketing 371 and logistics 30.
- TUT EBITDA tab: case EBITDA 4,598 → 5,032; unexplained −1,837 → −1,403 (Base off).

## Tests (USD'000, after sweeps): before → after

| Case | Group Dec-27 | Group low (week) | Group weeks < 4,000 | TUT Dec-27 | TUT low | TUT weeks < 200 | ILT low | ILT weeks < 200 | HTL Dec-27 |
|---|---|---|---|---|---|---|---|---|---|
| Base off | 9,533 → 12,772 | 2,016 → 4,602 (26 Apr) | 12 → 0 | 3,963 → 6,008 | −1,623 → 366 | 20 → 0 | −486 → 200 | 17 → 0 | 4,508 → 5,697 |
| Upside off | 10,223 → 13,462 | 2,600 → 5,185 (26 Apr) | 9 → 0 | 4,476 → 6,521 | −1,461 → 366 | 13 → 0 | −486 → 200 | 17 → 0 | 4,678 → 5,867 |
| Base on | 6,679 → 9,917 | 3,400 → 5,559 (25 Jan) | 1 → 0 | 3,963 → 6,008 | −1,623 → 366 | 20 → 0 | −486 → 200 | 17 → 0 | 1,853 → 3,043 |
| Upside on | 6,290 → 9,528 | 3,795 → 6,624 (28 Dec) | 2 → 0 | 4,476 → 6,521 | −1,461 → 366 | 13 → 0 | −486 → 200 | 17 → 0 | 901 → 2,091 |
| Downside | 6,663 → 9,564 | 2,355 → 4,603 (26 Apr) | 20 → 0 | 2,009 → 4,054 | −1,461 → 366 | 24 → 0 | **−990 → −250** (25 Oct) | 22 → 11 | 3,591 → 4,447 |

Notes on the test table:
- TUT moves +2,045 in every case: R-01 +1,611 and R-04 +434.
- ILT's gain is swept to HTL, so ILT ends at its minimum: 204 / 200.
- SMO, ONC, KGP and BOB are unchanged in every case. KGP shows 0 with Nexxus on because it is sold.
- The full per-entity table is in `/tmp/fixF/tab.md`.

Other checks:
- **TUT first-13-week POs against NetSuite:** model £386.8k against NetSuite £386.7k. OK.
- **TUT cover** is at least 2.9 months in every case. The rule is ≥ 2.5; TUT Dec-27 stock falls about 1.6M because of R-01.
- **Completeness** is 0 everywhere.
- **Errors:** no page errors. The only console message is the blocked Google-fonts request from the harness.

## Still open (not changed here)

- **The Downside ILT is still below 200 in 11 weeks** (low −250, 25 Oct). This is R-03, an owner decision on exempting the Downside from q16.
- `adj-dn27-ilt-poslag-w51` and `adj-dn27-tut-poslag-w51` were built from the Base-versus-Downside purchase difference before this fix.
  - For TUT the R-01 change is identical in all cases, so nothing changes.
  - For ILT, Base now buys 338 less than the Downside in March, from the Jan–Feb part. That narrows the Base–Downside gap, and the Downside lag item could be rebuilt.
- POs due after 7 Mar (5 CNY POs, £7.3k) are left to the 2027 purchase lines.
