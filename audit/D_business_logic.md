# D. Business-logic audit: Heroes Cash Flow v189 (frozen)

Auditor: senior business-sense auditor (agent D), 15 Dec 2026. Protocol: docs/AUDIT_PROTOCOL.md §8, 9, 10, 15, 18 (plus §1 categories).
References used: FY27 budget (`inputs/ebe/bud_gbp.xlsx` and the hard-coded `EBE27`/`EB27`), the owner's Amazon-brands file v3 (`inputs/up22/her.json`), NetSuite (read-only SuiteQL: 2026 P&L by subsidiary, stock on hand, open POs, Amazon marketing by month), docs/RULES.md, and the 2026 close bridge (`months/2026-10`).
Builds on A_code_architecture.md and B_data_integrity.md. Their findings are referenced, not repeated.
Nothing in the subject, db, /mnt/project-files or any artifact was modified or published. No database was written.

**Conclusion for this workstream: NOT APPROVED.** The entity cash itself rolls. But the 2027 EBITDA the app shows does not survive an independent rebuild:
- The EBITDA tab and the stock tab of the same page use two different cost-of-sales bases, 3.9M apart (D-001).
- The budget is in USD at budget FX and the cash is at model FX, so FX shows up as "sales shortfall" (D-002).
- After those two effects, TUT and SMO still carry unexplained Base gaps of −1.5M and −0.9M against budget (D-003).
- With Nexxus on, Upside ends below Base (D-004).
- The Nexxus post-completion cash treatment needs an SPA-level decision worth 2.4–3.3M (D-005).

## 0. Method and reproducibility

- **Harness.** The frozen v189 page with only the read-only `__cfX` hook: `/tmp/audA/page_v189_hooks.html`, built by `audit/A_tests/build_hooks_page.py`. I did not use `engine/page_with_hooks.html`, because it carries the pending Shopify fix (A-028).
- **Reproduction.** Dec-27 group cash: Base off 11,972 / Upside off 12,662 / Base on 10,208 / Upside on 9,820 / Downside 8,257. This matches the README to within rounding.
- **Scripts** (all in `audit/D_tests/`, all read-only):
  - `hD.js` is the harness.
  - `dump.js` dumps 17 cases and button combinations (entity lines, cats, bop/eop, ebEnt, visible items) to `/tmp/audD/dump`. Run: `cd /tmp/audD && NODE_PATH=$(npm root -g) node /home/user/heroes-cashflow/audit/D_tests/dump.js`.
  - `bridge.py` is my own EBITDA-to-cash build from the weekly lines. It does **not** use the app's `ebEnt` rows; ebEnt is only shown alongside for comparison.
  - `stock.py` is an independent stock roll, with no clamp.
  - `tables.py` builds the tables below.
  - Outputs are in `audit/D_tests/out/`.
- **Definitions in my build** (fixed before looking at gaps):
  - FY27 = weeks starting 4 Jan to 27 Dec 2027, the app's convention, so that cash ties (A-021).
  - Gross collections = cobros lines excluding (+)VAT/GST lines.
  - TUT UK VAT inside receipts = 1/6 of UK-domestic lines. This is the same estimate as the app; A-011.
  - Stock purchases = pos lines excluding HSBC/FXPC/Shopify/loan-bond/ID lines and import VAT.
  - COGS = owner's stock-only K × gross collections, excluding 2026 receivables. K was calibrated as FY27 budget COGS / Base gross collections; TUT .487 × 43,061 = 20,971 ≈ the EBE27 COGS of 20,976.
  - Costs = log + mkt + opex, excluding VAT/GST lines.
  - Corporate tax = tax/timing items whose label says income/corporation tax or "HTL TAX".
- **"Expected EBITDA"** = budget, restated at the model's FX, plus the case cuts documented in the app's own case notes:
  - Base: TUT Q1 −5%, SMO H1 −5%.
  - Upside: SMO Q1 −5%.
  - Downside: "2026 level from April", so there is no budget expectation; it is tested in §2 instead.
  - ONC/KGP/BOB (Nexxus off and Downside): the owner's v3 file at K, less model 3PL/opex, plus the documented Tutti Amazon EU/US layer.
- **Tolerance:** ±300k per entity (RULES).

## Summary

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 1 | D-001 |
| HIGH | 4 | D-002, D-003, D-004, D-005 |
| MEDIUM | 8 | D-006 to D-013 |
| LOW | 3 | D-014, D-015, D-016 |

Group 2027 EBITDA, Base, Nexxus off:

| Source | EBITDA | vs FY26 (6,606, close bridge) |
|---|---|---|
| App `ebEnt` | 9,280 | +40% |
| App `ebData` (A-001) | 20,731 | |
| My stock-consistent build (K basis) | 6,472 | −2% |
| My build with FX-consistent K | ≈8,130 | |

**Where the EBITDA figures come from**

- **Hard-coded:**
  - `EBE27`: FY27 budget by legal entity (TUT 6,907 / ILT 4,254 / SMO 3,352 / HTL −3,818), in USD at the budget's 1.3426 USD/GBP and 0.7070 USD/AUD.
  - `HERB`: ONC/KGP/BOB, = owner file **v2**, not v3 (D-007).
  - `STK_K`: the cost ratios.
  - `STK26`: 2026 stock.
  - `EB27` (dead).
- **Derived:** `sv`, `cv` and `ebc` in ebEnt are back-solved from cash (A-002), and the "EBITDA Generation" row of ebData is budget plus a plug (A-001). No 2027 EBITDA in the app is computed from a P&L.

---

## 1. EBITDA to cash per entity × case (independent build)

Gaps over ±300k are in bold.
- In every case the residual is 0: my build reproduces each entity's Δcash. That is by construction, so the test is the **gap row**, built − expected.
- "App ebEnt" is the app's own case EBITDA, for comparison.
- The −6,000 / −4,108 HTL gap is the rule "HTL as today, HTL Lite memo only" against an HTL Lite budget. It is explained by rule, but it is never shown as such (see D-013).

**Base NxOff** (USD'000, FY27 = weeks 4 Jan–27 Dec 2027)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB) | 6907 | 4254 | 3352 | 2647 | 1521 | 727 | -3818 | 15590 |
| FX restatement of budget to model rates | -253 | -322 | 0 | – | – | – | 140 | -435 |
| Documented case cuts (caseNote) at entity CM | -225 | 0 | -290 | – | – | – | 0 | -516 |
| Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec) | – | – | – | 198 | 0 | 291 | – | 489 |
| = Expected case EBITDA | 6429 | 3932 | 3062 | 2647 | 1521 | 727 | -3679 | 14639 |
| Case EBITDA built from weekly lines (K basis) | 4952 | 3969 | 2191 | 2770 | 1521 | 747 | -9678 | 6472 |
| UNEXPLAINED GAP (built − expected) | **-1477** | 37 | **-870** | 123 | 1 | 20 | **-6000** | **-8166** |
| App ebEnt "EBITDA of this case" | 6702 | 3757 | 3461 | 2770 | 1521 | 747 | -9678 | 9280 |
| Stock: COGS − supplier payments | 221 | -693 | 901 | 98 | 849 | 1430 | 0 | 2805 |
| VAT / GST / import VAT | 1382 | -482 | -332 | 155 | 155 | 0 | -155 | 724 |
| 2026 receivables collected (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -733 | 0 | 0 | 0 | 0 | -865 | -1597 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | -0 | -2887 | -3094 |
| Nexxus proceeds | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Financing principal + interest | -657 | -68 | -313 | -354 | -131 | -71 | 0 | -1595 |
| Capital injection | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sweeps / IC | 0 | -2392 | -2670 | -3579 | -3167 | -2882 | 14690 | 0 |
| Δ cash 4 Jan–27 Dec 2027 (= app entity cash) | 5721 | -429 | -224 | -4 | 4 | -149 | 1104 | 6025 |
| Residual (end − my calc) | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

**Up NxOff** (USD'000, FY27 = weeks 4 Jan–27 Dec 2027)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB) | 6907 | 4254 | 3352 | 2647 | 1521 | 727 | -3818 | 15590 |
| FX restatement of budget to model rates | -253 | -322 | 0 | – | – | – | 140 | -435 |
| Documented case cuts (caseNote) at entity CM | 0 | 0 | -146 | – | – | – | 0 | -146 |
| Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec) | – | – | – | 198 | 0 | 291 | – | 489 |
| = Expected case EBITDA | 6655 | 3932 | 3206 | 2647 | 1521 | 727 | -3679 | 15009 |
| Case EBITDA built from weekly lines (K basis) | 5128 | 3969 | 2290 | 2770 | 1521 | 747 | -9678 | 6747 |
| UNEXPLAINED GAP (built − expected) | **-1526** | 37 | **-916** | 123 | 1 | 20 | **-6000** | **-8262** |
| App ebEnt "EBITDA of this case" | 6901 | 3757 | 3577 | 2770 | 1521 | 747 | -9678 | 9594 |
| Stock: COGS − supplier payments | 482 | -693 | 979 | 98 | 849 | 1430 | 0 | 3144 |
| VAT / GST / import VAT | 1458 | -482 | -332 | 155 | 155 | 0 | -155 | 800 |
| 2026 receivables collected (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -733 | 0 | 0 | 0 | 0 | -865 | -1597 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | -0 | -2887 | -3094 |
| Nexxus proceeds | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Financing principal + interest | -657 | -68 | -313 | -354 | -131 | -71 | 0 | -1595 |
| Capital injection | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sweeps / IC | 0 | -2392 | -2840 | -3579 | -3167 | -2882 | 14860 | 0 |
| Δ cash 4 Jan–27 Dec 2027 (= app entity cash) | 6234 | -429 | -217 | -4 | 4 | -149 | 1274 | 6714 |
| Residual (end − my calc) | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

**Base NxOn** (USD'000, FY27 = weeks 4 Jan–27 Dec 2027)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB) | 6907 | 4254 | 3352 | – | – | – | -3818 | 10695 |
| FX restatement of budget to model rates | -253 | -322 | 0 | – | – | – | 140 | -435 |
| Documented case cuts (caseNote) at entity CM | -225 | 0 | -290 | – | – | – | 0 | -516 |
| Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec) | – | – | – | – | – | – | – | – |
| = Expected case EBITDA | 6429 | 3932 | 3062 | – | – | – | -3679 | 9744 |
| Case EBITDA built from weekly lines (K basis) | 4952 | 3969 | 2191 | 811 | 200 | -137 | -7786 | 4200 |
| UNEXPLAINED GAP (built − expected) | **-1477** | 37 | **-870** | – | – | – | **-4108** | **-6418** |
| App ebEnt "EBITDA of this case" | 6702 | 3757 | 3461 | 811 | 200 | -137 | -7786 | 7008 |
| Stock: COGS − supplier payments | 221 | -693 | 901 | -700 | 10 | -281 | 0 | -542 |
| VAT / GST / import VAT | 1382 | -482 | -332 | 26 | 13 | 0 | -155 | 452 |
| 2026 receivables collected (her file) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Corporate tax | 0 | -733 | 0 | 0 | 0 | 0 | -865 | -1597 |
| Exceptionals | -177 | -30 | 0 | 0 | -200 | -0 | -4531 | -4938 |
| Nexxus proceeds | 0 | 0 | 0 | 3542 | 0 | 3065 | 2143 | 8750 |
| Financing principal + interest | -657 | -68 | -719 | -491 | -0 | -163 | 0 | -2099 |
| Capital injection | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sweeps / IC | 0 | -2392 | -2150 | -3145 | -228 | -2492 | 10407 | 0 |
| Δ cash 4 Jan–27 Dec 2027 (= app entity cash) | 5721 | -429 | -110 | 43 | -206 | -7 | -788 | 4225 |
| Residual (end − my calc) | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

**Up NxOn** (USD'000, FY27 = weeks 4 Jan–27 Dec 2027)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB) | 6907 | 4254 | 3352 | – | – | – | -3818 | 10695 |
| FX restatement of budget to model rates | -253 | -322 | 0 | – | – | – | 140 | -435 |
| Documented case cuts (caseNote) at entity CM | 0 | 0 | -146 | – | – | – | 0 | -146 |
| Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec) | – | – | – | – | – | – | – | – |
| = Expected case EBITDA | 6655 | 3932 | 3206 | – | – | – | -3679 | 10114 |
| Case EBITDA built from weekly lines (K basis) | 5128 | 3969 | 2290 | 644 | -0 | -244 | -7786 | 4001 |
| UNEXPLAINED GAP (built − expected) | **-1526** | 37 | **-916** | – | – | – | **-4108** | **-6513** |
| App ebEnt "EBITDA of this case" | 6901 | 3757 | 3577 | 644 | -0 | -244 | -7786 | 6848 |
| Stock: COGS − supplier payments | 482 | -693 | 979 | -1031 | 0 | -541 | 0 | -805 |
| VAT / GST / import VAT | 1458 | -482 | -332 | 26 | 0 | 0 | -155 | 515 |
| 2026 receivables collected (her file) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Corporate tax | 0 | -733 | 0 | 0 | 0 | 0 | -865 | -1597 |
| Exceptionals | -177 | -30 | 0 | 0 | -200 | -0 | -4531 | -4938 |
| Nexxus proceeds | 0 | 0 | 0 | 3542 | 0 | 3065 | 2143 | 8750 |
| Financing principal + interest | -657 | -68 | -714 | -488 | 0 | -161 | 0 | -2089 |
| Capital injection | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sweeps / IC | 0 | -2392 | -2520 | -2695 | 0 | -2122 | 9729 | 0 |
| Δ cash 4 Jan–27 Dec 2027 (= app entity cash) | 6234 | -429 | -298 | -3 | -200 | -3 | -1466 | 3836 |
| Residual (end − my calc) | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

**Down** (USD'000, FY27 = weeks 4 Jan–27 Dec 2027)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Budget EBITDA (hard-coded EBE27 / owner file v3 for ONC,KGP,BOB) | 6907 | 4254 | 3352 | 2647 | 1521 | 727 | -3818 | 15590 |
| FX restatement of budget to model rates | -253 | -322 | 0 | – | – | – | 140 | -435 |
| Documented case cuts (caseNote) at entity CM | 0 | 0 | 0 | – | – | – | 0 | 0 |
| Tutti Amazon EU/US layer in ONC/BOB (items, owner 7 Dec) | – | – | – | 198 | 0 | 291 | – | 489 |
| = Expected case EBITDA | – | – | – | 2647 | 1521 | 727 | -3679 | 1216 |
| Case EBITDA built from weekly lines (K basis) | 3793 | 2673 | 1418 | 2770 | 1521 | 747 | -9678 | 3244 |
| UNEXPLAINED GAP (built − expected) | – | – | – | 123 | 1 | 20 | **-6000** | **-5856** |
| App ebEnt "EBITDA of this case" | 5383 | 2589 | 2329 | 2770 | 1521 | 747 | -9678 | 5660 |
| Stock: COGS − supplier payments | -144 | -759 | 804 | 98 | 849 | 1430 | 0 | 2276 |
| VAT / GST / import VAT | 730 | -288 | -332 | 155 | 155 | 0 | -155 | 266 |
| 2026 receivables collected (her file) | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| Corporate tax | 0 | -391 | 0 | 0 | 0 | 0 | -865 | -1255 |
| Exceptionals | -177 | -30 | 0 | 0 | 0 | -0 | -2512 | -2719 |
| Nexxus proceeds | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Financing principal + interest | -756 | -68 | -432 | -354 | -131 | -71 | 0 | -1813 |
| Capital injection | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Sweeps / IC | 0 | -2085 | -1640 | -3579 | -3167 | -2882 | 13353 | 0 |
| Δ cash 4 Jan–27 Dec 2027 (= app entity cash) | 3446 | -947 | -183 | -4 | 4 | -149 | 142 | 2310 |
| Residual (end − my calc) | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

**Reading the tables:**
- **TUT:** −1.48M against budget (Base) and −1.53M (Upside), in both Nexxus states. About 0.77M of that is the FX inflation of K (D-002), which leaves about −0.7M unexplained (D-003). The app shows 6,702, i.e. on budget, only because its EBITDA uses a lower COGS than its own stock tab (D-001).
- **SMO:** −0.87M / −0.92M unexplained (D-003). The app shows +0.1M above budget for the same reason (D-001).
- **ILT:** within tolerance once FX is restated (+37). The app shows −497, which is pure FX (D-002).
- **ONC, KGP, BOB:** within tolerance against the owner's v3 file once the Tutti EU/US layer is included (+123 / +1 / +20). The app's own budget row for them uses v2 (D-007).
- **Nexxus on:** ONC/KGP/BOB have no expectation. Their result is trading to completion plus the post-completion tail (D-005).
- **HTL:** "HTL as today" costs 9,678 (Nexxus off and Downside) and 7,786 (Nexxus on; the Amazon team leaves in December), against the budget's HTL Lite 3,818 (3,679 at model FX).
- **Below EBITDA** (stock, VAT, AR, CT, exceptionals, Nexxus, financing, IC): these are traced to items and lines in §3–§5. No row needed a plug.

## 2. Sales and cost variances

**Contribution margin applied to revenue changes.**
- The app's `sv` = (net collections − budget revenue) × (1 − budget COGS%). That is the right CM concept per entity: TUT .481, ILT .493, SMO .654 (EBE27).
- **But the "revenue" difference is not volume.** It mixes three things:
  - (a) FX: budget at 1.3426/0.7070 vs cash at 1.2935/0.6535 (D-002).
  - (b) Amazon referral and FBA fees netted in payouts, while the budget revenue is gross with the fees in "log". SMO: revenue −4,565 against costs +3,094.
  - (c) the case cuts.
- So `sv`/`cv` are not interpretable as sales and cost variances (D-013).

**Downside test** (2026 level from April). Model ΔEBITDA against the expectation at the entity's CM and the budget variable-cost ratios:

| Entity | Δ net revenue vs Base | Δ costs saved | Saved % of lost revenue | Budget variable % (log+mkt) | Model ΔEBITDA | Expected ΔEBITDA | Gap |
|---|---|---|---|---|---|---|---|
| TUT | −5,697 | +1,420 | 24.9% | 22.7% | −1,159 | ≈ −1,424 | +265 |
| ILT | −3,351 | +484 | 14.4% | 22.8% | −1,296 | ≈ −1,015 | −280 (D-015) |
| SMO | −3,711 | +1,293 | 34.8% | 32.9% | −773 | ≈ −846 | +72 |

The Downside revenue levels match NetSuite 2026 for the legal entities:
- TUT Downside 31.3M USD = £24.2M, against £23.6M annualised for sub 17 in 2026.
- ILT AUD 30.9M against about AUD 31.7M.
- SMO 9.4M against 8.5M for sub 10.

**Duplicate cost deductions against budget overheads.** None found; the risk is the other way round:
- `adj-tut-fulbud-*` brings TUT fulfilment to the budget 16.89% of net sales, counting warehouse payroll (792 in opex) inside fulfilment. There is no second deduction of warehouse payroll.
- But TUT non-warehouse overheads (2026 lines, about 2,564) are about 650 **below** the FY27 budget overheads at model FX (3,213).
- SMO overheads are 1,395 against 2,394 budget: −999.
- ILT opex is 2,725 against 1,744: +981. It includes Shopify/Afterpay and PayPal fees (238), which the budget carries as commissions, plus rent/trust payments.
- So the rule "2027 uses the same lines as 2026" and "Base = budget" conflict by about ±1M per entity (D-003).
- HTL: no double count of exceptionals in opex was found. B-006 (D&O) and B-007 (HTL corporation tax) already cover the HTL overlaps.

## 3. Working capital

| Entity (Base, Nexxus off) | Supplier payments 2027 | COGS (K) | Purchases/COGS | Stock row | VAT row | 2026 AR row |
|---|---|---|---|---|---|---|
| TUT | 20,750 | 20,971 (20,203 FX-consistent) | 0.99 (1.03) | +221 | +1,382 | 0 |
| ILT | 12,426 | 11,733 (10,844) | 1.06 (1.15) | −693 | −482 | 0 |
| SMO | 4,915 | 5,816 | 0.85 | +901 | −332 | 0 |
| ONC | 3,120 | 3,218 | 0.97 | +98 | +155 | +907 |
| KGP | 1,536 | 2,385 | 0.64 | +849 | +155 | +777 |
| BOB | 2,694 | 4,124 | 0.65 | +1,430 | 0 | +627 |

- **Purchases vs cost of sales.**
  - TUT buys at budget COGS (rule: 52% from March), which is consistent, but its stock already covers more than 4.5 months (D-008).
  - Purchases are identical in Base and Upside (A-024).
  - KGP and BOB run stock down, as in the owner's file. In the Downside, the owner's file still buys in Q2 (D-008).
- **AR.** No AR is modelled beyond the owner's "opening receivables collected" (2,311 for ONC/KGP/BOB, Jan 2027). For the Nexxus-on cases, see D-004 and D-005.
- **AP and accruals.** NetSuite open vendor bills include large intercompany balances (for example KGP £11.2M, ONC $9.9M), so a third-party AP reconciliation was not possible from SuiteQL. This is a limitation.
- **VAT/GST.**
  - TUT collects about 6.0M of output VAT (1,359 explicit plus the 1/6 estimate of 4,674). It pays 3.6M of VAT plus 1.0M of import VAT, so about 1.4M of liability builds during 2027 (D-011).
  - ILT pays about 0.5M more GST/BAS than it collects (D-011).
  - ONC/KGP get +155 each from "VAT Payment 2026" items (B-013, signs).
- **Residual working capital:** none. My bridge closes to 0.1 with the rows above, so there is no "other" working capital.

## 4. Stock engine (independent roll; opening = STK26 Nov-26)

Variants:
- **A** = app method: K × all collections.
- **B** = A excluding 2026 AR.
- **C** = B with FX-consistent K.

Cover = Dec-27 stock ÷ average monthly COGS in Oct–Dec 2027. Values are Dec-27 stock, with cover in brackets.

| Entity | Base off A | Base off C | Upside off C | Downside A | Downside C | Rule |
|---|---|---|---|---|---|---|
| TUT | 8,880 (4.7 m) | 9,685 (5.3 m) | 9,434 (5.1 m) | 9,246 (5.6 m) | 9,936 (6.3 m) | ≥2.5 m: **piles up** (D-008) |
| ILT | 2,606 (2.45 m) | 3,538 (3.6 m) | 3,538 (3.6 m) | 2,672 (2.6 m) | 3,484 (3.65 m) | ≥3 m (case note): app breaches only because of K's FX (D-002) |
| SMO | 1,865 (3.7 m) | 1,865 | 1,787 | 1,962 (6.0 m) | 1,962 | ≥3 m: OK |
| ONC | 3,043 (11.1 m) | 3,434 (12.5 m) | = | = | = | Downside "Q2 sell all from stock": not reached (D-008) |
| KGP | 1,562 (8.3 m) | 1,936 (10.3 m) | = | = | = | same |
| BOB | 711 (1.9 m) | 1,114 (3.0 m) | = | = | = | app understates by 403 (D-006) |

- With Nexxus on, ONC/KGP/BOB stock is set to 0 at the completion month, which is hard-coded (A-013).
- No negative stock occurs in my roll for TUT, ILT or SMO in any case.
- Opening stock check against NetSuite. These are item-location average-cost values on hand today, local currency, excluding in-transit and locations shared between subsidiaries:

| Entity | NetSuite on hand | STK26 Nov-26 (incl. in transit) |
|---|---|---|
| KGP | £1,970k (≈$2,548k) | 2,576 ✓ |
| ONC | £2,257k (≈$2,920k) | 3,482 |
| SMO | $2,398k | 2,737 |
| BOB | $1,000k | 2,592 |
| TUT | £4,102k (≈$5,306k) | 8,453 (Nov estimated) |
| ILT | AUD 2,276k (≈$1,487k) | 2,251 |

- About 4.6M of stock sits in locations I could not map to one subsidiary, so the STK26 openings could not be confirmed. They stay unverified, and BOB (−1.6M) and TUT need a stock-ledger tie-out.
- **NetSuite open POs** (unbilled, Dec-26 onward, USD, by expected receipt) against the model's first 13 weeks:

| Entity | NetSuite open POs | Model, first 13 weeks |
|---|---|---|
| ILT | ≈2.65M | Live PO balance 1.8M + F&D 0.25M (consistent if 30% deposits are already paid) |
| TUT | ≈0.6M | Live PO balance 1.79M + Y 0.21M + freight 0.25M |
| SMO | ≈1.0M | 1.11M |
| ONC | ≈0.83M | 1.32M |
| KGP | ≈0.46M | 1.23M |
| BOB | ≈0.67M | 1.23M |

  - ILT also has about 2.0M of 2025-dated unbilled POs that are almost certainly stale.
  - TUT overdue POs sit in HSBC loan bonds by rule.
  - ONC/KGP/BOB are higher than NetSuite in the Downside and Nexxus-off cases (consistent with B-002).

## 5. Exceptionals, Nexxus and financing (§8.6–8.8)

Every exceptional is in section "one" (kind `exc`). It is outside EBITDA in every bridge row, as the rule "no exceptional in EBITDA" requires: ✓. Each is paid in a single week, in cash.

| Item | Cases | Cash (USD'000, week) | In EBITDA? | Bridge row | Remarks |
|---|---|---|---|---|---|
| Hedge unwind payment / collateral returned | all | −4,545 / +814 (14 Dec 26) | no | exc (2026) | FY26 close bridge fc had −3,700; "Postpone hedge" upl not included |
| AlixPartners | all | −458 (18 Jan 27) | no | exc | GBP 352.5k incl. VAT; Dec-26 part assumed already paid (2026 bridge fc −1,715) |
| SLT bonuses ~50% | Base, Upside | −375 (1 Mar) | no | exc | Excluded in Downside (D-016) |
| Performance bonuses HTL 1/3/4, TUT, ILT | all | −90, −693, −20, −177, −30 | no | exc | Bonuses are not also in the payroll lines (checked by label) |
| Performance bonus HTL 2 (retention, sale) | Nexxus on | −996 (28 Jun) | no | exc | Consistent |
| HTL Lite severance | all | −775 (29 Mar) | no | exc | B-004 |
| CH re-charges / One off | all | −535, −291 (Dec), −273 (26 Apr) | no | exc | |
| Salary D1, Eder Holguin, transition retention / severance | all | −66, −30, −60, −48 | no | exc | |
| Kunshan inventory (BOB) | all | −200 (28 Dec 26) | no | exc | Stock clearance: arguably a purchase (WC) |
| Deal legal / sale success fees / insurance / tax DD | Nexxus on | −500 (1 Feb), −148 (1 Mar), −100, −13 (Dec) | no | exc | Insurance 100: B-006 |
| KG Physio cash left at completion | Nexxus on | −200 (completion) | no | exc | ✓ |
| Nexxus proceeds | Nexxus on | ONC 3,542, BOB 3,065, HTL 2,143 (KGP shares) = 8,750; Base Feb/Mar/Mar-29, Upside Jan/Feb/Mar; 0.5M holdback in 2028, outside the horizon | no | nx | ✓ amounts; terms display A-005 |
| GoGlobal DD / legal / success | button | −200, −700 (26 Apr), −1,000 (28 Jun) | no | exc | Cat "Sanlucar fees" (A-006); no benefit modelled (D-010) |
| Refinancing | button | +25,000 (26 Apr, Base/Upside) / +20,000 (28 Jun, Downside) | no | **exc** (should be fin) | A-006. Not modelled: interest (≈2.0M in 2027 at an illustrative 12% on 25M from 26 Apr; ≈1.2M on 20M from 28 Jun), fees and use of proceeds. It arrives **after** the cash low point in Base off (low 3,474 on 29 Mar with refi) and Downside (2,496 on 26 Apr, unchanged) |
| CH capital injection | all | +5,000 (14 Dec 26) | no | fund | B-010 |

**Financing (principal vs interest)**

All financing is outside EBITDA ✓, and interest sits in "int" ✓.
- **TUT HSBC loan bonds:**
  - The bonds pay suppliers ("Y" −7,836, offset by a draw-down of +7,836). Principal repayment is −7,613, the ID facility repayment is −765, and interest is −115 (6.5% assumed; it implies an average balance of about 1.8M, plausible for 10-week bonds on about 7.8M a year).
  - HSBC +1M GBP button: the gross draw is 6,246 and repayment 4,953. **+1,293 lands in the `fin` row, and interest of −73 in `int`** ✓. About 1.3M is still drawn at Dec-27; the trade line is revolving.
- **Flexport (FXPC):**

  | Entity | Draws | Repayments |
  |---|---|---|
  | SMO | +1,362 | −1,487 |
  | ONC | +976 | −1,294 |
  | KGP | +320 | −415 |
  | BOB | +554 | −589 |

  - Interest is 36 per entity, about 180 in total, i.e. about 12% on 1.5M.
  - With Nexxus on, the facility is repaid by SMO (fin −719 against −313) and by ONC/BOB after completion, per the rule "lost with the sale".
  - "Lose Flexport" removes 614 (Downside) / 733 (Base off) of facility draws.
- **Shopify:**
  - Existing Capital 1 repayments: ILT −68, SMO −153.
  - New loan (button): AUD 3M drawn 22 Mar, with fee AUD 222k. It is repaid at 17.5% of D2C, so it is fully repaid inside 2027: net −146.
  - A-014 covers the static D2C basis.

## 6. Scenario logic (§10)

| Case | Dec-27 group | Low (w/c) | Weeks < 4,000 | TUT | ILT | SMO | ONC | KGP | BOB | HTL |
|---|---|---|---|---|---|---|---|---|---|---|
| Base_NxOff | 11972 | 3124 (2027-04-26) | 7 | 5347 | 203 | 253 | 200 | 208 | 205 | 5557 |
| Up_NxOff | 12662 | 3708 (2027-04-26) | 1 | 5860 | 203 | 259 | 200 | 208 | 205 | 5727 |
| Base_NxOn | 10208 | 4443 (2027-01-25) | 0 | 5347 | 203 | 257 | 249 | -0 | 200 | 3953 |
| Up_NxOn | 9820 | 5984 (2026-12-28) | 0 | 5860 | 203 | 258 | 204 | -0 | 204 | 3091 |
| Down | 8257 | 2496 (2027-04-26) | 14 | 3072 | 201 | 253 | 200 | 208 | 205 | 4119 |
| Base_NxOff_refi | 36972 | 3474 (2027-03-29) | 5 | 5347 | 203 | 253 | 200 | 208 | 205 | 30557 |
| Base_NxOn_refi | 35208 | 4443 (2027-01-25) | 0 | 5347 | 203 | 257 | 249 | -0 | 200 | 28953 |
| Down_refi | 28257 | 2496 (2027-04-26) | 12 | 3072 | 201 | 253 | 200 | 208 | 205 | 24119 |
| Down_flex | 7643 | 1838 (2027-03-29) | 22 | 3072 | 201 | 251 | 205 | 203 | 203 | 3509 |
| Base_NxOff_flex | 11239 | 2520 (2027-03-29) | 13 | 5347 | 203 | 262 | 205 | 203 | 203 | 4817 |
| Base_NxOn_flex | 10168 | 4081 (2027-01-25) | 0 | 5347 | 203 | 262 | 252 | -50 | 202 | 3953 |
| Base_NxOff_hsbc | 13193 | 3720 (2027-03-29) | 1 | 6567 | 203 | 253 | 200 | 208 | 205 | 5557 |
| Base_NxOff_shopify | 11826 | 3866 (2027-01-25) | 1 | 5347 | 57 | 253 | 200 | 208 | 205 | 5557 |
| Base_NxOff_goglobal | 10072 | 2224 (2027-04-26) | 11 | 5347 | 203 | 253 | 200 | 208 | 205 | 3657 |
| Up_NxOn_all | 33994 | 5984 (2026-12-28) | 0 | 7080 | 57 | 258 | 204 | -0 | 204 | 26191 |
| Down_all | 26473 | 3839 (2027-03-29) | 3 | 3948 | 55 | 251 | 205 | 203 | 203 | 21609 |
| Down_nxBtn | 8257 | 2496 (2027-04-26) | 14 | 3072 | 201 | 253 | 200 | 208 | 205 | 4119 |


**Ordering of the cases**
- On trading, Upside ≥ Base holds for every entity in Nexxus off (+690).
- It fails with Nexxus on: Upside is 389 below Base (D-004).
- Downside < Base holds (−3,715 Nexxus off).

**What each case actually changes**
- Upside differs from Base only by removing the documented cuts: TUT +536 collections, SMO +177. It has no upside of its own beyond budget, and purchases are identical (A-024).
- Downside:
  - TUT −6,403 collections, purchases +2,702 saved.
  - ILT −3,380 collections, saved +1,506 purchases, +532 tax, +517 costs.
  - SMO −3,711 collections, +1,428 purchases saved, +1,294 costs saved.
  - HTL: SLT bonus +375 not paid.

**Buttons**
- Refi is additive (+25,000 / +20,000) and does not move the low point.
- GoGlobal = −1,900 with nothing offsetting it.
- HSBC +1M GBP = +1,221 net.
- Shopify: low point +742 (Base off), Dec-27 −146.
- Lose Flexport: −614 to −733, and −40 with Nexxus on.
- The combinations are additive within ±40 (Upside on with all buttons: 33,994 vs 33,955 summed; Downside with all: 26,473 vs 26,474).
- The Nexxus button in the Downside is correctly ignored (8,257 = 8,257).

**Entities leaving the group**
- KGP (share deal): 0 from completion, with no flows afterwards ✓, **except** Nexxus on + Lose Flexport, where KGP stays at **−50** after leaving (D-014).
- ONC/BOB (asset deals) remain as shells. They keep collecting (767 / 998) and paying POs (1,279 / 1,145) after completion (D-005).
- Shopify on: ILT closes at 55, below its 200 minimum, because the sweeps are static (extends A-007).

**Nexxus vs no sale (Base)**
- Dec-27: 10,208 against 11,972 (−1,764).
- Low point: 4,443 against 3,124 (+1,319).
- Neither figure is shown side by side with the deal costs (−1,757) and the forgone 2027 trading of the Amazon brands. This is information for the owner, not an error.

## 7. Plausibility vs 2026 actuals (§15)

- **Group EBITDA:** FY26 6,606 (close bridge; Jan–Oct 4,946 actual).
  - FY27 Base off: app 9,280 (+40%); my K basis 6,472 (−2%); FX-consistent K about 8,130 (+23%).
  - Downside: app 5,660; mine 3,244.
- **Operating cash** (EBITDA + working capital + corporate tax): FY26 7,917 against FY27 Base off 10,714 (+35%), Downside 6,842 (−14%), Base on 2,512. In Nexxus on, ONC/BOB pay about 2.4M of POs for stock that has gone (D-005).
- **Moves of more than 20% against 2026** (NetSuite, annualised from Jan–Nov), each needing an explanation:

| Item | 2026 actual | 2027 model | Move |
|---|---|---|---|
| TUT legal-entity net revenue | £23.6M | 37.0M USD = £28.6M | +21% |
| SMO collections | sub-10 revenue 8.5M | 13.1M | +55% |
| SMO Amazon PPC | NetSuite 551001, sub 10: ≈0.42M | 1.47M | +250% (some SMO Amazon marketing may sit in another subsidiary) |
| ONC Amazon PPC | Sep–Nov 2026 run-rate ≈$3.0M a year (£193k/month) | 1.75M | −42% |
| ONC collections, Feb–Jun 2027 (Downside / Nexxus off) | 2026 monthly ≈1.33M (STK26 COGS ÷ K) | 0.61–0.88M a month | −35% to −55% |
| KGP collections, Feb–Jun 2027 | ≈0.83M a month | 0.42–0.60M a month | −30% to −50% |
| PPC % | | ONC 25%, KGP 24%, BOB 18%, SMO 31%, TUT Amazon UK 17% | |

  - ONC and KGP: RULES say the Downside should "perform like 2026" through Q2 (D-012).
- **ILT:** 2027 net revenue of 23.5M USD = AUD 36.0M against AUD 31.7M in 2026 (+14%). That is within 20%, but it is 9.9% **above** the FY27 budget in AUD (D-003).

---

## 8. Findings

### D-001 · CRITICAL · Financial accounting / mathematical · the EBITDA tab and the stock tab use two different cost-of-sales bases on the same cash
- **Where:**
  - `ebEnt`: `cr=-bs("cogs")/bs("rev")` (budget COGS ÷ budget revenue, 0.519 / 0.507 / 0.346), applied to collections net of VAT. For ONC/KGP/BOB it uses K, excluding 2026 AR.
  - `stkData`: `STK_K` (0.487 / 0.465 / 0.443 / 0.39 / 0.435 / 0.58) applied to **gross** collections, including 2026 AR.
- **Evidence:** COGS implied in ebEnt (= `k.stk` − supplier payments) against the COGS of the stock tab for FY27:

| Case | TUT | ILT | SMO | ONC | KGP | BOB | Total |
|---|---|---|---|---|---|---|---|
| Base / Upside, Nexxus off | 19,224 vs 20,971 (+1,747) | 11,945 vs 11,733 (−212) | 4,546 vs 5,816 (+1,270) | +354 | +337 | +364 | **+3,860** |
| Downside | +1,585 | −84 | +911 | +354 | +337 | +364 | +3,467 |
| Nexxus on | | | | | | | ≈ +2,805 |

- **Expected:** one cost of sales per entity (the RULES "stock-only K on collections"), so that EBITDA + stock change = the same cash in both tabs.
- **Actual:** ebEnt's "EBITDA of this case" is 3.9M higher than the cost of sales the page's own stock chart uses. The "Stock" working-capital row is 3.9M more negative to compensate.
  - TUT is shown on budget (6,702 against 6,907). On the stock-consistent basis it is 4,952.
  - SMO is shown above budget (3,461). On the stock-consistent basis it is 2,191.
- **Impact:** 3.9M EBITDA, and the same amount of NWC, misallocated (group, Base). Cash is unaffected.
- **Correction:** one COGS function per entity used by ebEnt, ebData and stkData. That means either K on gross collections excluding 2026 AR, restated at model FX (D-002), or budget COGS% on revenue gross of VAT. Show the stock row as COGS − purchases from that function.
- **Owner decision:** which ratio is authoritative (K vs budget COGS%). The inconsistency itself is a fix.

### D-002 · HIGH · Treasury methodology / FX · budget and cost ratios at budget FX, cash at model FX
- **Evidence:**
  - `EBE27` = bud_gbp.xlsx at 1.342630597 USD/GBP and 1.3426/1.8989 = 0.7070 USD/AUD (EB27 TUT 8,527 = £6,351k × 1.3426).
  - The cash lines are at 1.2935 USD/GBP and 0.65352 USD/AUD (`weeks.fx`).
  - K was calibrated as USD budget COGS ÷ USD collections at model FX: TUT 20,976 / 43,061 = .487; the FX-consistent value is .469. ILT .465 → .430.
- **Effects:**
  - Budget EBITDA is overstated against the cash basis: TUT −253, ILT −322, HTL +140. The app reports these as "sales vs budget".
  - Budget revenue is overstated by 1,479 (TUT) and 1,755 (ILT).
  - Stock-tab COGS is overstated by 768 (TUT) and 889 (ILT) a year. Dec-27 ILT cover is 2.45 months against 3.6 months, so the app shows ILT **below** its own ≥3-month rule while it is in fact above it.
  - The ILT bridge shows −497 against budget for an entity that is "on budget". The FX-consistent build gives +37.
  - The AU tax item uses USD budget at 0.707 (+55).
- **Impact:** about 0.4M of budget EBITDA, 1.7M of stock a year, and ILT cover misstated by 1.1 months.
- **Correction:** carry the budget in local currency and translate at the model rate (or show an explicit FX row). Recompute K in local currency.
- **Owner decision:** whether the budget comparison is at budget FX (show an FX row) or at current FX.

### D-003 · HIGH · Business logic / assumption · Base and Upside carry unexplained EBITDA gaps over ±300k against budget, plus large offsetting revenue and cost gaps
- **Evidence** (Base, Nexxus off; budget at model FX; documented cuts at CM):

| Entity | Gap (my build) | Revenue vs budget | Costs vs budget |
|---|---|---|---|
| TUT | **−1,477** (≈ −709 after the K FX fix) | −1,432 unexplained, beyond the documented Q1 −5% | +959 (overheads −650 below budget, because the 2026 lines are used) |
| SMO | **−870** (Upside −916) | −4,121 beyond the documented H1 −5% (−444) | +3,094, of which overheads −999 |
| ILT | +37 overall | **+2,121** (+9.9% above budget in AUD) | **+981** opex above budget |

  - SMO: part of the revenue gap is Amazon fees netted in payouts.
  - ILT: both gaps are over 300k and cancel each other.
- **Expected:** Base = FY27 budget − Tutti Q1 −5% − Snuggle Me H1 −5%; Upside = budget − Snuggle Me Q1 −5% (caseNote).
- **Actual:** the trading lines are 2026-structured lines ("2027 uses the SAME lines as 2026") scaled only partly to budget. Revenue and overhead levels differ from budget by about ±1–4M per entity.
- **Impact:** TUT −0.7 to −1.5M, SMO −0.9M of EBITDA against what the owner believes Base is. Each gap is over 300k.
- **Correction (proposal):**
  - Reconcile each budget line to a cash line: revenue gross vs net of Amazon fees, and overheads.
  - Then either scale the lines to budget, or document the gap as a Base assumption.
- **Owner decision:** yes. "Base = budget" vs "2026 lines" conflict.

### D-004 · HIGH · Scenario · with Nexxus on, Upside ends below Base
- **Evidence:** Dec-27 group: Upside on 9,820 against Base on 10,208 (−389).
  - By entity: HTL −862 through fewer sweeps; ONC/KGP/BOB collections −850 / −598 / −450; costs +846; purchases +253.
  - The only trading upside is TUT +536 and SMO +177.
  - Cause: Upside completes on 4 Jan instead of 1 Feb. Collections stop at completion (`adj-nxdate-*-cobros-up`, `adj-kgp-share-up-cobros` −557), including payouts for sales made **before** completion and the owner's opening 2026 receivables (her file collects them 28 Dec–25 Jan). Purchases are still paid.
- **Expected:** Upside ≥ Base on trading. In an asset deal the seller normally keeps its pre-completion receivables (Amazon reserve/payouts).
- **Impact:** −0.39M at Dec-27 (Upside); about −1.9M of pre-completion collections are forfeited.
- **Correction:** keep collecting pre-completion receivables after completion (for example 2 weeks of payouts plus the unpaid opening AR), or reduce the proceeds explicitly. Give the Upside its own drivers.
- **Owner decision:** yes, the SPA treatment of receivables and the Upside definition.

### D-005 · HIGH · M&A (§8.7) · after completion, ONC/BOB pay for stock that went to Nexxus, with no consideration adjustment
- **Evidence:** post-completion flows:

| Case | ONC purchases paid (incl. FXPC repayment) | BOB purchases paid | BOB "Insurance – Vouch" opex | Collections after completion (ONC / BOB) |
|---|---|---|---|---|
| Base on | 1,279 (incl. 299) | 1,145 (incl. 120) | −574 | 767 / 998 |
| Upside on | 1,836 | 1,431 | −626 | similar |

  - The stock tab zeroes ONC/BOB stock at completion, so these purchases buy nothing.
  - The proceeds stay at 8,750 + 500.
  - The rule ("after close only pay what they owe") is followed literally, but the economics are unconfirmed.
- **Impact:** −2.4M (Base) to −3.3M (Upside) of cash, plus 0.6M of insurance.
- **Correction:** model the SPA mechanics: stock and in-transit goods transferred at value, POs assumed by the buyer, or a completion-accounts adjustment.
- **Owner decision:** yes.

### D-006 · MEDIUM · Stock engine (§9) · K applied to 2026 receivables collected in 2027
- **Evidence:** `stkData` uses `cc.cobros` including her file's "Opening receivables collected" (ONC 907, KGP 777, BOB 627). That gives COGS on 2026 sales a second time: 354 / 338 / 364 = 1,055.
  - Dec-27 stock: BOB 711 against 1,114 (cover 1.9 vs 3.0 months); ONC −391; KGP −374.
  - ebEnt excludes the AR, which is part of D-001.
- **Note on A-010:** I do **not** agree with A-010's proposed correction (apply K to collections net of VAT). K was calibrated on gross collections including VAT: TUT .487 × 43,061 = budget COGS 20,976; ILT .465 × 25,231 ≈ 11,733. Netting VAT before applying K would understate COGS by about 0.7M (TUT) and 0.8M (ILT). A-010's ONC/BOB negative-stock clamp point stands.
- **Impact:** 1.06M of stock understated in Nexxus-off and Downside cases.
- **Correction:** exclude 2026 AR from the COGS base. Keep K on gross, or recalibrate K net of VAT and apply it net.

### D-007 · MEDIUM · Data / hard-coded reference · `HERB` = owner file v2, not v3
- **Evidence:**

| Entity | HERB rec | v2 (up21) | v3 (up22) |
|---|---|---|---|
| ONC | 8,049.7 | identical | 7,717.5 |
| KGP | 5,733.2 | identical | 5,481.7 |
| BOB | 6,394.0 | identical | 6,228.6 |

  - Marketing is v2 as well.
- **Impact:** ebEnt's "EBITDA budget" for ONC/KGP/BOB is overstated by about 188 / 137 / 62 = 387, and `sv` absorbs it.
- **Correction:** derive the reference from `inputs/up22/her.json` at load, not from a constant.

### D-008 · MEDIUM · Stock / working capital · TUT stock piles up; the Downside releases no stock
- **TUT:** Dec-27 stock is 8.9–9.9M against an opening of 8.5M. Cover is 4.5–5.3 months (Base/Upside) and 5.6–6.3 months (Downside), against the rule of ≥2.5.
  - Downside TUT purchases are 17,997 against COGS of 17,852: the rule "purchase cut ≤ cost of lost sales, 1-month lag" produces **no** stock release in a falling-sales case.
  - Downside Q2 TUT purchases are 2.2–2.5M a month against collections of 2.5–3.3M.
- **Amazon brands, Downside:** they end with 6.5M of stock (ONC 3.4M ≈ 12 months cover, KGP 1.9M, BOB 1.1M), although RULES say "Q2 sell all SKUs from stock". The owner's file buys in Q2: ONC 140–220 a month, BOB 82–150.
- **Impact:** about 3.5–4.6M of cash above 2.5 months of TUT cover; about 4M of Amazon-brand stock not converted.
- **Correction (proposal):** a purchase rule driven by target cover (2.5–3 months of forward COGS) per case.
- **Owner decision:** yes.

### D-009 · MEDIUM · Hard-coded budget · legal-entity split of the budget (`EBE27`) is not reconciled to the budget file
- **Evidence:** EBE27 against the BU budget (EB27/xlsx):
  - TUT −1,620 (8,527 → 6,907).
  - ILT +1,153 on +1,875 of revenue (a 61% EBITDA margin on the Tutti AU revenue moved).
  - 467 (Tutti Amazon EU/US) has no budget row in ONC/BOB.
  - The xlsx "Revenue by region" puts Tutti AU at £2,817k (≈$3,783k), not $1,875k.
- **Impact:** about ±0.6–1.2M of entity budget EBITDA allocated between TUT and ILT; group −467.
- **Correction:** derive the legal-entity budget in the db from the regional budget, with documented mapping rules.
- **Owner decision:** yes.

### D-010 · MEDIUM · Scenario · GoGlobal button = costs only
- **Evidence:** −1,900 (DD 200 and legal 700 on 26 Apr, success fees 1,000 on 28 Jun). There are no proceeds, funding or trading effect. Low point 2,224 (Base off) against 3,124.
- **Impact:** −1.9M with no benefit modelled.
- **Correction:** model what the deal brings, or label the button "GoGlobal costs only".
- **Owner decision:** yes.

### D-011 · MEDIUM · Tax (§8.5) · VAT/GST positions not consistent with output tax
- **TUT:** about 6.0M of output VAT in receipts (explicit 1,359 + estimated 4,674) against fixed VAT payments of £2.8M (3,642) and import VAT paid in cash (1,009, inside purchases).
  - That implies about 1.38M of net VAT liability building up during 2027, to be paid in 2028.
  - If postponed VAT accounting is used, the 1.0M of import VAT should not be a cash outflow at the border.
- **ILT:** BAS/GST payments of 1,767 against GST collected of 1,682 and GST on costs of 397. That is a net −482, which implies no input-GST credit on about 12.4M of imports.
- **Impact:** ±0.4–1.4M of VAT/GST cash timing (TUT); −0.5M (ILT).
- **Correction:** derive the VAT payments from output − input VAT per return period. Confirm PVA/DGST.
- **Owner decision:** yes. The £100k/£500k plan is her rule.

### D-012 · MEDIUM · Plausibility (§15) · several 2027 lines move more than 20% against NetSuite 2026 without a recorded reason
- **Downside should "perform like 2026" to Q2, but:**
  - ONC/KGP collections in Feb–Jun 2027 are 35–55% / 30–50% below the 2026 monthly level.
  - ONC Amazon PPC is −42% against the Sep–Nov 2026 run-rate.
- **SMO:** collections +55% and Amazon PPC about +250% against 2026 sub-10 actuals.
- **TUT:** legal-entity revenue +21%.
- **Group EBITDA:** the app shows +40% against FY26, while the stock-consistent build shows −2%.
- **Correction:** add a "2026 actual" column to the per-entity bridge, and flag any move over 20%.
- **Owner decision:** yes. Her file drives ONC/KGP/BOB.

### D-013 · MEDIUM · UI / classification · bridge rows mislabel FX, fee netting and HTL Lite as sales and cost variances
- **Evidence:**
  - SMO `sv` −2,986 / `cv` +3,094; TUT −1,622 / +1,417: mostly Amazon fees netted in payouts, plus FX.
  - HTL `cv` −5,860 (Nexxus off) / −3,968 (on) is "HTL as today vs HTL Lite". The group "EBITDA budget" of 17,363 includes the HTL Lite −3,818, which no case can reach while HTL Lite is memo only.
- **Rule breached:** §18 "never show a precise number built on an undocumented estimate".
- **Correction:** add rows for FX, "Amazon fees netted in payouts" and "HTL as today vs HTL Lite (memo)".

### D-014 · LOW · Scenario combination · disposed or minimum-cash entities after button combinations
- With Nexxus on + Lose Flexport, KGP stays at **−50** from 1 Feb 2027, after it has left the group (`adj-fxfrt-kgp-salebase` removed before completion, and the static completion cash and sweeps do not adjust).
- With Shopify on, ILT closes at 55 (2 weeks below its 200 minimum).
- This extends A-007.
- **Impact:** 50 / 145.
- **Correction:** sweeps and completion cash as functions of each case's cash.

### D-015 · LOW · Business logic · Downside ILT variable-cost savings below the budget variable ratio
- **Evidence:** ILT saves 484 of costs on −3,351 of net revenue (14.4%), against the budget log+mkt of 22.8%. The EBITDA loss is about 280 larger than CM implies.
- **Owner decision:** yes.

### D-016 · LOW · Assumptions requiring confirmation
- SLT bonus (−375) excluded only in the Downside.
- AU income tax computed on USD budget at 0.707 and on EBITDA (no depreciation), paid Feb–Oct on calendar 2027 although the AU year runs Jul–Jun (±55).
- Kunshan inventory (−200) booked as an exceptional rather than as stock.
- The refinancing (A-006) lands after the cash trough in Base off and Downside, so it does not cure the 7 / 14 weeks below 4M; interest is not modelled (≈1.2–2.0M in 2027 at an illustrative 12%).

---

## 9. Limitations and what was not audited
- **NetSuite 2026 P&L for the Amazon brands:** ONC/KGP/BOB product revenue is not in their subsidiaries' income accounts (sub 3 product sales are only £1.7M Jan–Nov), so 2026 PC3 by brand could not be rebuilt. I used STK26 COGS ÷ K as a proxy for 2026 collections.
- **Stock on hand:** about 4.6M of stock sits in locations shared between subsidiaries, so the STK26 openings (TUT, BOB) are not confirmed.
- **Open AP:** it includes intercompany, so a third-party AP tie-out was not possible.
- **Nexxus SPA:** terms (stock, receivables, POs) are not available. D-004 and D-005 depend on them.
- **TUT UK VAT:** the 1/6 estimate (A-011) drives TUT net revenue by ±0.5M. My TUT EBITDA moves 1:1 with it.
