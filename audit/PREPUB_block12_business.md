# Pre-publication review, blocks 1+2: business sense against the references (protocol reviewer 4)

Date 15 Dec 2026. Candidate: `page/index_work.html` over `data/wk51_block2_db`. Outputs reproduced in `/tmp/audB/r.json`: the EBITDA tab equals `baseline/wk51_block2` exactly. Old outputs: `baseline/wk51_v189`, plus the pre-block-2 run in `/tmp/fixT/r0.json`.

References used:
- Budget: `EBE27` in the page, built from `inputs/ebe/bud_gbp.xlsx`, at budget FX.
- NetSuite, read-only SuiteQL:
  - third-party sales by subsidiary and month, Dec 2025–Dec 2026 (accounts 400003/400101/400099/400190);
  - open POs (unbilled quantity × rate) by subsidiary, currency and due date;
  - open vendor bills.
- Owner's assumptions: `docs/RULES.md`, the item notes, and the fix reports.
- Her Amazon file v3, through the `HERB` values.
- `STK26`: 2026 stock, purchases and COGS.

Scratch and scripts: `/tmp/audB/` (`run.js`, `runS.js`, `mon.py`, `tab.py`, `r.json`, `s.json`, `s0.json`, `bridge.md`).

Nothing in the repo, db or project files was changed except this report. No git and no publishing.

## Verdict

**NOT READY TO PUBLISH as the financial result.**

- The bridge arithmetic holds. Every entity and case reconciles from budget to cash with a completeness check of 0.
- But three things make the cash result materially wrong against NetSuite and the owner's rules:
  1. **R-01.** A currency error in the TUT NetSuite PO item overstates TUT purchases in the first 13 weeks by about **1.67M**. It existed before block 2. Block 2 makes it worse: it is now the main driver of TUT's −1.6M low.
  2. **R-02.** ILT purchases were not cut with ILT sales. Stock builds by 2.7M to 6.8 months of cover, and ILT goes negative: −486 Base, −990 Downside.
  3. **R-03.** The ILT budget cut was carried into the Downside. The Downside ILT is now about 21% below NetSuite 2026, against the rule "perform like 2026".
- The rest are owner decisions or presentation.

## Findings register (USD'000; + = more cash)

| ID | Sev | Finding | Expected (reference) | Actual (model) | Impact | Fix / owner decision |
|---|---|---|---|---|---|---|
| R-01 | CRITICAL | TUT 13-week NetSuite PO item `adj-tut-nspo-w51` converts **transaction-currency** amounts at the GBP rate. CNY POs (86 POs, CNY 1.63M) are treated as GBP (about 11× too high) and USD POs as GBP (+29%). Week-by-week match: 21 Dec 664.2 = Σ txn amounts × 1.2935; 28 Dec 229.1; 11 Jan 191.5; 1 Feb 35.8; 1 Mar 53.8, exact | NetSuite future-dated unbilled TUT POs due by 7 Mar = £386k ≈ **445–500** | 1,787 cash (21 Dec–25 Jan) + 324 bond-financed (repaid Mar–May) = **2,111** | **+1,666** TUT and group Dec-27 cash, every case. TUT low −1,623 → about −260. TUT stock at Dec-27 is overstated by the same amount | Error. Rebuild the item at `exchangerate` (sub currency GBP) × 1.2935. Then redo the bond-limit split |
| R-02 | HIGH | ILT purchases did not follow the 1.6 sales cut. 2027 collections fell 2,758 (1,783 + GST from 8 Mar, plus Jan–Feb 3.1) while ILT POs stayed at 12,426 | Purchases follow sales. The cut in COGS at K .433 is 1,194 (Base) / 855 (Down). 2026 purchases were 8,615 for Jan–Nov (≈9.4M FY) against 9,029 COGS | Purchases 12,426 (+32% on 2026). Stock 1,953 → **4,656** at Dec-27, cover 2.8 → **6.8 months** (was 4.1). ILT cash low **−486** Base/Up (25 Oct, 17 weeks below 200) and **−990** Downside (22 weeks) | +1,194 Base/Up, +855 Down to ILT (swept to HTL). Removes most of the ILT shortfall | Error against the rule "purchases follow sales". Cut ILT Live PO lines from 8 Mar by K × Δgross collections, phased on the cut, with a 1–2 month lead. Joanna to set an ILT target cover (none in RULES) |
| R-03 | HIGH | The Downside carries the ILT Base-to-budget cut (q16 is visible in every case). Downside `dn27-ilt` items are absolute 2026 levels, so q16 pushes the Downside below 2026 | Downside = 2026 level. NetSuite ILT (sub 19) third-party sales Mar–Dec 2026 = 31,052 AUD (Mar–Nov 27,278 + Dec-25 3,774); FY ≈ 36.0M AUD | Downside ILT net revenue Mar–Dec **24,482 AUD (−21%)**; FY 27,945 AUD (−22%). Before block 2: 27,116 / 30,907 | Downside ILT EBITDA −878 (3,381 → 2,503), cash −1,771 pre-purchase fix | **Owner decision.** Recommend exempting the Downside from q16 (instruction 1.6 said "Upside and Downside start from there", which conflicts with the RULES Downside definition) |
| R-04 | HIGH | The 3.1 Jan–Feb removal for TUT (−1,383) reinstated a known double count | `adj-bud27-tut-opex` note (Joanna 7 Dec, "Quitarlo (doble conteo)"): her "Payrun Opex other" (−5.0M a year) double-counts marketing and logistics. That is a model correction, not a 2027 assumption | Jan–Feb opex +433.5 removed, so the double count is back in 4 Jan–1 Mar | **+434** TUT (Jan–Feb, every case) | Error. Restore the opex part from 4 Jan. The rest of the −1,383: collections 549 (see R-07), marketing-to-budget 371 and logistics 30 are assumptions and stay at 8 Mar unless Joanna says otherwise |
| R-05 | MEDIUM | BOB first 13 weeks vs NetSuite: the "~414 above the model" is **confirmed and explained** | NetSuite BOB (sub 11, USD) unbilled open POs 958 = **577** due 14 Dec–7 Mar (Nov–Dec POs: Royaltex/JK) + **≈400** due Oct–Dec 2026, overdue, Aug–Oct POs status B/E/F | Model goods 418 (Live balance 402 + New 16) = about 70% of the 577, so 30% deposits are assumed paid. The ≈400 overdue POs are not in the model. NetSuite has **no payment records** for these suppliers since July in any subsidiary, so "paid" cannot be evidenced. SMO shows the same pattern: model 692 vs 955 future + 424 overdue | If the overdue POs and deposits are unpaid: BOB −400 to −560 in Jan. BOB low 200 → about −200 to −360 | **Owner/AP confirmation** (Airwallex) that Aug–Oct BOB POs and the 30% deposits are paid. Load the unpaid ones, as is done for every non-TUT entity |
| R-06 | MEDIUM | 3.3 dropped her-file New POs (ONC 204, KGP 233, BOB 685) from the first 13 weeks without re-timing them, while her file's sales from them continue | Placed POs only in the 13 weeks. Unplaced POs that her plan needs fall after 8 Mar | BOB stock Dec-27 1,114 → **429**, cover **1.6 months** and falling. Total 2027 purchases cut 1,122 | Up to −1,122 in 2027 if the POs are still needed, re-timed from 8 Mar | **Owner decision:** re-time to after 8 Mar (or reduce her file's H2 sales) |
| R-07 | MEDIUM | Jan–Feb after 3.1 vs the 2026 run-rate (net revenue, local currency) | NetSuite Jan–Feb 2026: TUT £4,066k, ILT AUD 4,600k, SMO $1,833k | TUT £3,680k (**−9.5%**; was £4,116k, +1%); ILT AUD 3,463k (**−25%**; was 4,800k, +4%; Feb 1,594 vs 2,455); SMO $1,925k (+5%) | The removed "budget" collections were not pure uplift: TUT ≈ −500 and ILT ≈ −740 below run-rate | **Owner decision.** The rule (changes from 8 Mar) was applied correctly, but her model's current-trading lines for TUT and ILT in Jan–Feb are below last year's Jan–Feb actuals. Confirm or lift them to the 2026 run-rate |
| R-08 | MEDIUM | Scenario order inverted in Q1. The Base-only cut `adj-base-tut-q1dec5` (−380 Jan–Feb) and `adj-smo-h1dec5-nodown` (−109) now apply to current-trading lines, but the Downside cuts start 8 Mar | Upside ≥ Base ≥ Downside | TUT Jan–Feb net revenue Base £3,680k < Downside £3,899k. TUT low: Base −1,623 < Downside −1,461. SMO Jan Base < Downside by ≈50 | ≈ −380 TUT and −109 SMO in Base Jan–Feb | **Owner decision** (already flagged by fix_block2_timing): apply the Base Q1/H1 cuts only from 8 Mar, or also cut the Downside in Q1 |
| R-09 | MEDIUM | TUT Mar–Dec EBITDA is on budget (−338) only because the to-be payroll saving (+1,117, Joanna 10 Dec) offsets a revenue shortfall. The fix report's "gross collections +0.7M above budget equivalent" is circular: K was calibrated on these same collections | Budget TUT net revenue Mar–Dec £25,380k | Model £24,525k (page VAT basis); gross collections / 1.2 = £23,745k. Revenue gap ≈ −1.1M USD, plus other costs, ≈ +1.1M payroll | 0 on EBITDA net. Revenue −1.1M is hidden | **Owner decision:** add the payroll to-be to the documented adjustments (`EB_CUTS`) and decide whether TUT sales Mar–Dec should be lifted to budget (instruction 1.6) |
| R-10 | MEDIUM | SMO growth cut (`adj-smo-growthcut-*`, Joanna 14 Dec): collections −1,510, EBITDA −403 Mar–Dec, every case. Not in `EB_CUTS`, so it shows as unexplained | Base = budget − documented cuts | SMO Mar–Dec net revenue $11,188k: −24% vs budget, **+41% vs NetSuite 2026** ($7,929k) | −403 EBITDA (−1,510 collections) | **Owner decision:** keep it and document it as a case cut (then the SMO residual of −221 is under 300), or remove it. Note: SMO Base is still +41% on 2026 (>20% plausibility flag; Amazon may sit outside sub 10) |
| R-11 | MEDIUM | The EBITDA tab's "Expected" uses the full-year budget, including Jan–Feb, although by rule Jan–Feb is current trading | Expected Jan–Feb = 2026 run-rate (or model) | Base off unexplained: TUT −1,837 (Jan–Feb −1,499), ILT −329 (Jan–Feb −330), SMO −706; Downside TUT −2,215, ILT −1,002, SMO −795, all red | Presentation. Red flags are not actionable | Show Jan–Feb separately ("current trading, no budget expectation") or set Expected Jan–Feb = model |
| R-12 | MEDIUM | Entity balances below minimum, not funded (correct per rules: only Joanna funds) | Minimum 200 (SMO 250), group 4M | TUT low **−1,623** Base/On, −1,461 Up/Down; 20 / 13 / 24 weeks below 200. ILT −486 / −990 (R-02). Group <4M: 12 weeks Base off (low 2,016, 26 Apr), 9 Up off, 1 Base on, 2 Up on, 20 Down (low 2,355). HTL ≥585 | Funding need before fixes: TUT ≈1.8M, ILT ≈0.7M (Down 1.2M). After R-01/R-02/R-04: TUT ≈0, ILT ≈0 | Funding is Joanna's decision. Fix R-01/R-02/R-04 first, then re-measure |
| R-13 | LOW | Stock cover at Dec-27 above the minimums (cash tied) | TUT ≥2.5 months (only rule) | TUT 6.6 (Base) / 6.1 (Up) / 6.6 (Down), stock 9.9M, includes the R-01 overstatement. ONC 13.8, KGP 9.5 (her file). SMO 4.0. ILT 6.8 (R-02). BOB 1.6 (R-06) | TUT ≈6M above 2.5 months | Known F-28, owner decision |
| R-14 | INFO | HTL as-is vs HTL Lite budget (approved assumption) | HTL Lite budget −3,818 | HTL −9,678 (Nexxus on −7,786) | −5,860 / −3,968 | Not an error (RULES: HTL Lite memo only) |
| R-15 | INFO | Upside Nexxus on ends 389 below Base on | – | 6,290 vs 6,679 | −389 | Known F-16 (earlier completion), owner decision |


## 1. Bridge, budget EBITDA → cash, per entity and case (check 1)

The full tables are in the appendix. In every case and entity, opening + case EBITDA + stock + VAT + AR + tax + exceptionals + Nexxus + financing + interest + IC = closing, with a completeness check of 0.

Gaps over ±300 between expected and case EBITDA, and their causes:

| Entity | Base off | Up off | Base/Up on | Down | Explained by |
|---|---|---|---|---|---|
| TUT | −1,837 | −1,871 | −1,837 / −1,871 | −2,215 | Jan–Feb on current trading (3.1): −1,499, of which 434 is the reinstated double count (R-04). Mar–Dec −338 = revenue ≈ −1.1M offset by payroll to-be +1,117 (R-09). Downside: as Base, plus the 2026-level cut valued at a different margin |
| ILT | −329 | −329 | −329 | −1,002 | Jan–Feb −330 (3.1, R-07). Mar–Dec +2 (q16 fix works). Downside −1,002: q16 carried into the Downside (R-03) |
| SMO | −706 | −752 | as off | −795 | Growth cut −403 (R-10), Jan–Feb −82, fee netting/basis −221 |
| ONC/KGP/BOB | 161 / 0 / 5 | same | – | same | Within ±300 |
| HTL | −5,860 | −5,860 | −3,968 | −5,860 | HTL as-is (approved, R-14) |

**What is unexplained by any documented item:**
- R-01: TUT purchases. They are not an EBITDA gap, so the bridge cannot see them: they sit in the stock row (TUT stock −804).
- R-02: ILT stock row −2,704 (was −1,510).

Both are cash errors that the EBITDA bridge passes as working capital. The stock row has no reference check against NetSuite POs or a cover target.

Below EBITDA, nothing else breaks a reference:
- AU corporate tax: 733 Base and 391 Downside, on budget profit after the 6% licence fee (rule).
- HTL CT: 865.
- TUT VAT: per rule.
- Nexxus: 8,750 = 3,542 ONC + 3,065 BOB + 2,143 HTL, consistent with 8.75M in 3 payments and the 0.5M holdback in 2028.
- IC nets to 0.

## 2. ILT change (−1,783 collections from 8 Mar) and the TUT/SMO conflicts (check 2)

Net revenue, local currency thousands:

| | NetSuite 2026 (3P sales) | Budget FY27 | Model before block 2 | Model now | Downside now |
|---|---|---|---|---|---|
| ILT Jan–Feb (AUD) | 4,600 | 5,000 | 4,800 | 3,463 | 3,463 |
| ILT Mar–Dec (AUD) | 31,052 (Dec = Dec-25) | 28,004 | 31,235 | 28,424 | 24,482 |
| ILT FY (AUD) | ≈35,980 | 33,004 | 36,035 | 31,887 | 27,945 |
| TUT FY (GBP) | ≈22,710 | 30,095 | 28,629 | 28,205 | 24,160 |
| SMO FY (USD) | 9,766 (sub 10 only) | 17,693 | 13,128 | 13,113 | 9,622 |

**Is the ILT cut right?** Against the budget, yes:
- Mar–Dec net revenue is now +1.5% on budget;
- EBITDA Mar–Dec is on budget (+2).

But four things go with it:
- **The +2.0M "above budget" was the 2026 run-rate.**
  - The ILT budget is about 10% below NetSuite 2026 actuals. Il Tutto AU and Tutti AU in sub 19: AUD 30.6M + 4.7M, Dec-25 to Nov-26.
  - So Base ILT now plans a decline of about 4–8% on 2026. The range depends on whether you compare after or before rebates and commissions (≈ AUD 1.5M a year).
  - It is within ±20%, but Joanna should know that the budget-aligned ILT is below last year.
- **Purchases were left at the old sales level (R-02).** This is the material error.
- **The Downside inherits the cut (R-03).**
- **Il Tutto UK is not the cause.** It is booked in sub 17 (£0.55M Dec-25 to Nov-26), consistent with EBE27 moving it to TUT.

**TUT payroll to-be +1,117 (R-09).**
- It is a real Joanna decision (10 Dec), but not documented in `EB_CUTS`.
- It masks a TUT revenue shortfall of about −1.1M Mar–Dec against the budget.
- TUT Base FY revenue is +24% on NetSuite 2026 (budget +32%); the Downside is +6%.

**SMO growth cut −403 (R-10).**
- It explains 403 of the −624 Mar–Dec gap; the rest (−221) is under the threshold.
- SMO Base is still +41% on 2026 sub-10 sales, so the prudence cut is directionally sensible.
- Decide whether to document it as a case cut.

## 3. First 13 weeks: purchases = NetSuite placed unpaid POs (check 3)

NetSuite open POs (status A/B/D/E/F/P, unbilled quantity × rate, third party, due 14 Dec–7 Mar), converted to USD, against the model's PO goods lines (Live/Closed/New POs plus 13w items, 14 Dec–8 Mar; excluding FXPC, HSBC and Shopify):

| Entity | NetSuite future-dated | NetSuite overdue (due before 14 Dec) | Model goods (+ freight & duty) | Assessment |
|---|---|---|---|---|
| TUT | £386k ≈ 500 | £140k (in HSBC bonds per rule) | 1,787 cash + 324 bond-financed | **R-01: overstated ≈1,666 (FX error)** |
| ILT | AUD 3,256k ≈ 2,128 | – | 2,157 + 271 F&D | OK |
| SMO | 955 | ≈424 | 692 (+152 New/uplift in 1–8 Mar, + 376 F&D) | ≈70% of future POs, so deposits assumed paid; overdue not loaded (R-05) |
| BOB | 577 | ≈400 | 418 (+142 F&D) | **≈414 gap confirmed:** 70% balances of Nov–Dec POs plus no overdue POs (R-05) |
| ONC | 554 (USD POs; NetSuite sub currency GBP) | ≈525 | 823 (+300 F&D) | Between future and future + overdue. OK |
| KGP | ≈395 | ≈283 | 803 (+194 F&D) | Model above NetSuite by ≈125–400. Probably billed-unpaid bills; not separated |

Notes:
- The timing agent's ONC 820 / KGP 500 were in GBP (NetSuite sub currency for subs 2 and 3), not USD.
- Small New-PO forecast lines remain in the weeks of 1 and 8 Mar (SMO ≈152, ONC/BOB ≈20). That is within tolerance, but strictly they are forecast on top.

## 4. 2027 changes from 8 Mar; Jan–Feb vs the 2026 run-rate (check 4)

No assumption-driven bud27 or dn27 item is active before 8 Mar.

The TUT −1,383 Jan–Feb removal splits into:
- collections 549: brings Jan–Feb to −9.5% on NetSuite Jan–Feb 2026. It was closer to real than to uplift;
- opex 433.5: a double-count correction (R-04, error);
- marketing 371: budget level, an assumption;
- logistics 30.

ILT −586: ILT Jan–Feb is now −25% on 2026 (R-07).

The Base Q1/H1 case cuts stay in Jan–Feb and invert the case order (R-08).

## 5. Stock and cover at Dec-27, balances and funding (check 5)

Stock at Dec-27 (USD'000) and cover in months, against the next 3 months' COGS:

| Entity | Base off | Up off | Base on | Down | Before block 2 (Base off) |
|---|---|---|---|---|---|
| TUT | 9,942 (6.6) | 9,691 (6.1) | 9,942 (6.6) | 9,960 (6.6) | 9,685 (6.1) |
| ILT | 4,656 (6.8) | 4,656 (6.8) | 4,656 (6.8) | 4,275 (6.9) | 3,463 (4.1) |
| SMO | 1,872 (4.0) | 1,793 (3.9) | 1,872 (4.0) | 1,872 (4.1) | 1,865 (4.0) |
| ONC | 3,230 (13.8) | same | sold | 3,230 (13.8) | 3,434 (14.7) |
| KGP | 1,703 (9.5) | same | sold | 1,703 (9.5) | 1,936 (10.8) |
| BOB | 429 (1.6) | same | sold | 429 (1.6) | 1,114 (4.3) |

Notes:
- TUT stays ≥2.5 months every month: the minimum is 3.9–5.1. TUT stock and Dec-26 opening are overstated by R-01.
- Opening stock comes from `STK26` (Nov-26), which is not reconciled to the NetSuite GL (known limitation, REPORT §A).
- Balances and funding: see R-12. The model generates no funding, which is correct per the rules.

## 6. Scenario order (check 6)

- **Full year:** Upside ≥ Base ≥ Downside holds for every entity's EBITDA and for group closing (off: 10,224 ≥ 9,534 ≥ 6,664).
- **Inversions:**
  - Q1, Base below Downside: R-08.
  - Upside Nexxus on below Base Nexxus on by 389: R-15, known.

## 7. Plausibility against 2026 (check 7)

- **Group EBITDA FY27** against FY26 6,606 (close bridge):
  - Base off 5,913 (−10%), Upside off 6,198, Base on 3,672, Downside 2,789 (−58%).
  - After block 2, Base fell 2,147 against block 1 (8,060): TUT −1,125, ILT −1,156.
- **Operating cash** (EBITDA + working capital + corporate tax) against FY26 7,917:
  - Base off 8,295 (+5%), Downside 5,269 (−33%), Base on −917.
  - Base on includes paying 2.4–3.3M of POs after completion, which is F-17.
- **Moves over ±20% against NetSuite 2026:**

| Line | Base | Downside | Reason recorded? |
|---|---|---|---|
| TUT revenue | +24% | +6% | Budget (+32%). Yes |
| ILT revenue | −11% | **−22%** | Downside: no (R-03) |
| ILT purchases | +32% | +16% | **No (R-02)** |
| SMO revenue (sub 10) | +34% (FY) / +41% (Mar–Dec) | −1% | Budget/growth, partly. Amazon outside sub 10 (D-012) |
| Downside group EBITDA | | −58% | Only partly: HTL as-is, her Amazon file, R-03 |

## 8. Decisions needed from Joanna

1. **R-03:** exempt the Downside from the ILT budget cut, so the Downside stays at the 2026 level.
2. **R-02:** an ILT purchase rule (purchases follow sales) and a target cover.
3. **R-05:** confirm that the BOB/SMO Aug–Oct overdue POs and the 30% deposits are paid (≈400 BOB, ≈260 SMO).
4. **R-06:** re-time her-file New POs (1,122) after 8 Mar, or accept the BOB stock run-down.
5. **R-07:** accept the TUT/ILT Jan–Feb current-trading levels, which are below Jan–Feb 2026.
6. **R-08:** the Base Q1/H1 cuts in Jan–Feb.
7. **R-09 / R-10:** document the payroll to-be and the SMO growth cut as case adjustments, and decide on TUT sales Mar–Dec.
8. **R-12:** funding for any remaining shortfall after the fixes.

Errors to fix before publishing (no decision needed, the rules already say so):
- **R-01:** TUT PO FX.
- **R-04:** restore the TUT opex double-count correction from 4 Jan.
- **R-11:** Jan–Feb expectation in the EBITDA tab.

## Appendix: EBITDA tab per case (`window.__cfEbE("2026-12-14")`, candidate)

**Base NexxusOff** (FY2027, USD'000)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Opening cash 1 Jan 27 | -374 | 1148 | 346 | 205 | 209 | 206 | 4188 | 5928 |
| Budget EBITDA (budget FX) | 6908 | 4255 | 3352 | 2600 | 1518 | 724 | -3818 | 15538 |
| FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| Documented case cuts | -220 | 0 | -290 | 0 | 0 | 0 | 0 | -510 |
| Expected EBITDA | 6435 | 3958 | 3062 | 2600 | 1518 | 724 | -3818 | 14479 |
| Case EBITDA | 4598 | 3630 | 2356 | 2761 | 1518 | 729 | -9678 | 5913 |
| Unexplained vs budget | -1837 | -329 | -706 | 161 | 0 | 5 | -5860 | -8565 |
| Stock (purchases − COGS) | -804 | -2704 | 894 | 347 | 1009 | 2062 | 0 | 804 |
| VAT/GST timing | 1378 | -337 | -232 | 155 | 155 | 0 | -155 | 964 |
| 2026 AR (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | 0 | -2887 | -3094 |
| Financing | -542 | -68 | -278 | -318 | -95 | -35 | 0 | -1336 |
| Interest | -115 | 0 | -36 | -36 | -36 | -36 | 0 | -259 |
| IC (sweeps) | 0 | -706 | -2700 | -3820 | -3330 | -3350 | 13906 | 0 |
| Closing cash Dec 27 | 3963 | 200 | 251 | 201 | 207 | 203 | 4508 | 9534 |
| Completeness | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Upside NexxusOff** (FY2027, USD'000)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Opening cash 1 Jan 27 | -374 | 1148 | 346 | 205 | 209 | 206 | 4188 | 5928 |
| Budget EBITDA (budget FX) | 6908 | 4255 | 3352 | 2600 | 1518 | 724 | -3818 | 15538 |
| FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| Documented case cuts | 0 | 0 | -146 | 0 | 0 | 0 | 0 | -146 |
| Expected EBITDA | 6655 | 3958 | 3206 | 2600 | 1518 | 724 | -3818 | 14843 |
| Case EBITDA | 4784 | 3630 | 2454 | 2761 | 1518 | 729 | -9678 | 6198 |
| Unexplained vs budget | -1871 | -329 | -752 | 161 | 0 | 5 | -5860 | -8645 |
| Stock (purchases − COGS) | -553 | -2704 | 973 | 347 | 1009 | 2062 | 0 | 1134 |
| VAT/GST timing | 1454 | -337 | -232 | 155 | 155 | 0 | -155 | 1040 |
| 2026 AR (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | 0 | -2887 | -3094 |
| Financing | -542 | -68 | -278 | -318 | -95 | -35 | 0 | -1336 |
| Interest | -115 | 0 | -36 | -36 | -36 | -36 | 0 | -259 |
| IC (sweeps) | 0 | -706 | -2870 | -3820 | -3330 | -3350 | 14076 | 0 |
| Closing cash Dec 27 | 4476 | 200 | 258 | 201 | 207 | 203 | 4678 | 10224 |
| Completeness | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Base NexxusOn** (FY2027, USD'000)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Opening cash 1 Jan 27 | -374 | 1148 | 336 | 207 | 206 | 207 | 4155 | 5884 |
| Budget EBITDA (budget FX) | 6908 | 4255 | 3352 | – | – | – | -3818 | 10696 |
| FX to model rates | -253 | -296 | 0 | – | – | – | 0 | -549 |
| Documented case cuts | -220 | 0 | -290 | – | – | – | 0 | -510 |
| Expected EBITDA | 6435 | 3958 | 3062 | – | – | – | -3818 | 9637 |
| Case EBITDA | 4598 | 3630 | 2356 | 811 | 200 | -137 | -7786 | 3672 |
| Unexplained vs budget | -1837 | -329 | -706 | – | – | – | -3968 | -6839 |
| Stock (purchases − COGS) | -804 | -2704 | 894 | -700 | 10 | -281 | 0 | -3584 |
| VAT/GST timing | 1378 | -337 | -232 | 26 | 13 | 0 | -155 | 692 |
| Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| Exceptionals | -177 | -30 | 0 | 0 | -200 | 0 | -4531 | -4938 |
| Nexxus proceeds | 0 | 0 | 0 | 3542 | 0 | 3065 | 2143 | 8750 |
| Financing | -542 | -68 | -684 | -486 | 2 | -159 | 0 | -1937 |
| Interest | -115 | 0 | -36 | -4 | -3 | -4 | 0 | -162 |
| IC (sweeps) | 0 | -706 | -2280 | -3190 | -228 | -2490 | 8894 | 0 |
| Closing cash Dec 27 | 3963 | 200 | 255 | 205 | 0 | 202 | 1853 | 6678 |
| Completeness | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Upside NexxusOn** (FY2027, USD'000)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Opening cash 1 Jan 27 | -374 | 1148 | 396 | 437 | 200 | 207 | 3870 | 5884 |
| Budget EBITDA (budget FX) | 6908 | 4255 | 3352 | – | – | – | -3818 | 10696 |
| FX to model rates | -253 | -296 | 0 | – | – | – | 0 | -549 |
| Documented case cuts | 0 | 0 | -146 | – | – | – | 0 | -146 |
| Expected EBITDA | 6655 | 3958 | 3206 | – | – | – | -3818 | 10001 |
| Case EBITDA | 4784 | 3630 | 2454 | 644 | 0 | -244 | -7786 | 3482 |
| Unexplained vs budget | -1871 | -329 | -752 | – | – | – | -3968 | -6919 |
| Stock (purchases − COGS) | -553 | -2704 | 973 | -1031 | 0 | -541 | 0 | -3857 |
| VAT/GST timing | 1454 | -337 | -232 | 26 | 0 | 0 | -155 | 755 |
| Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| Exceptionals | -177 | -30 | 0 | 0 | -200 | 0 | -4531 | -4938 |
| Nexxus proceeds | 0 | 0 | 0 | 3542 | 0 | 3065 | 2143 | 8750 |
| Financing | -542 | -68 | -679 | -484 | 0 | -157 | 0 | -1930 |
| Interest | -115 | 0 | -36 | -4 | 0 | -4 | 0 | -159 |
| IC (sweeps) | 0 | -706 | -2520 | -2880 | 0 | -2120 | 8226 | 0 |
| Closing cash Dec 27 | 4476 | 200 | 257 | 250 | 0 | 206 | 901 | 6290 |
| Completeness | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**Downside** (FY2027, USD'000)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Opening cash 1 Jan 27 | -374 | 1148 | 326 | 205 | 209 | 206 | 4208 | 5928 |
| Budget EBITDA (budget FX) | 6908 | 4255 | 3352 | 2600 | 1518 | 724 | -3818 | 15538 |
| FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| Documented case cuts | -1058 | -454 | -982 | 0 | 0 | 0 | 0 | -2494 |
| Expected EBITDA | 5597 | 3504 | 2370 | 2600 | 1518 | 724 | -3818 | 12495 |
| Case EBITDA | 3382 | 2503 | 1575 | 2761 | 1518 | 729 | -9678 | 2789 |
| Unexplained vs budget | -2215 | -1002 | -795 | 161 | 0 | 5 | -5860 | -9706 |
| Stock (purchases − COGS) | -822 | -2322 | 894 | 347 | 1009 | 2062 | 0 | 1168 |
| VAT/GST timing | 757 | -325 | -232 | 155 | 155 | 0 | -155 | 356 |
| 2026 AR (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -391 | -100 | 0 | 0 | 0 | -865 | -1355 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | 0 | -2512 | -2719 |
| Financing | -647 | -68 | -396 | -318 | -95 | -35 | 0 | -1560 |
| Interest | -110 | 0 | -36 | -36 | -36 | -36 | 0 | -253 |
| IC (sweeps) | 0 | -314 | -1780 | -3820 | -3330 | -3350 | 12594 | 0 |
| Closing cash Dec 27 | 2009 | 201 | 251 | 201 | 207 | 203 | 3591 | 6664 |
| Completeness | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
