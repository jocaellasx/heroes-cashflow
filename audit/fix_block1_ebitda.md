# Fix block 1 — EBITDA-to-cash tab (questionnaire 1.1–1.5, 3.10, D-013)

Subject: `page/index_E.html` (live v189 + unpublished Shopify fix). Date 15 Dec 2026. Approved by Joanna (group treasurer).
Scope: EBITDA/stock constants and functions only (`EBE27`, `EB_CT`, new `EB_BFX`/`EB_CUTS`/`EB_UNX`/`ebParts`/`ebFxf`/`ebK`/`ebHerOn`, `ebData`, `ebTable`, `HERB`, `ebEnt`, `stkCogsAvg`, `stkData`, `stockChart`, `stkSection`, `vEbitda`) and the EBITDA sheet block (7b2) of `boardXLSX`. Diff: page lines 952–1153 and 3248–3269 only. Nothing published, no database written, no git commands. Scratch and evidence: `/tmp/fixE/`.

**Cash is unchanged.** All 5 cases × 8 series × 55 weeks equal `baseline/wk51_v189` (2,200 values, 0 differences > 0.01), and 12 case/button runs equal the original page (5,280 values, 0 differences; entity blocks identical).

## 1. What changed, function by function

### `ebParts(doc,X,P)` (new) — one cost-of-sales basis (1.2)
Single build per entity and period from the entity lines after every item, used by `ebData`, `ebEnt` and `stkData`:
- net revenue = collections − VAT/GST lines − Tutti UK VAT inside receipts (1/6 estimate, unchanged A-011) − 2026 receivables collected in 2027 (her file, weekly);
- cost of sales = `ebK(e)` × (collections incl. VAT − 2026 receivables). K stays on gross collections, as D recommended (calibration TUT .487 × 43,061 = 20,976); A-010's net-of-VAT proposal not applied;
- costs = logistics + marketing + overheads + other categories, VAT lines out;
- EBITDA = net revenue − cost of sales + costs. Exceptionals, tax, financing, interest, Nexxus, funding and IC are excluded;
- working capital: stock = supplier payments (POs excl. HSBC/FXPC/Shopify/loan bond/ID lines and import VAT) + cost of sales; VAT/GST timing = VAT lines + 1/6 estimate + import VAT + non-CT taxes; 2026 AR;
- corporate tax = Taxes items and tax timing items matching `EB_CT`; Nexxus = exc items "Nexxus proceeds"; exceptionals = one-offs − Nexxus.
Σ rows = Σ entity categories, so start + rows − end is a real completeness check that every flow reached a row.

### `ebK`, `ebFxf`, `EB_BFX` (new) — FX (1.4)
- Model rates verified in the page data: `weeks/2026-12-14.fx` and `entdetail` give **GBP 1.2935, AUD 0.65352** (TUT GBP, ILT AUD; all other entities USD).
- Budget rates from `bud_gbp.xlsx`: 1.342630597 USD/GBP; **0.7024348669 USD/AUD** (DB_IlTutto_Budget_2027; the brand GBP figures are AUD ÷ 1.91140 = 1.342630597/0.7024348669). D used 0.7070, so ILT FX here is −296 instead of D's −322.
- The budget is translated by entity currency: factor = model rate / budget rate (TUT 0.9634, ILT 0.9304, USD entities 1). K is translated the same way: **TUT .487 → .469, ILT .465 → .433**. SMO/ONC/KGP/BOB unchanged.
- HTL is a USD entity in the model, so its HTL Lite budget is not restated. D restated it at GBP (+140), so HTL's gap is −5,860 here instead of D's −6,000.

### `EBE27` — legal-entity budget rebuilt from the budget file (3.10, D-009)
- Rebuilt from `inputs/ebe/bud_gbp.xlsx` (script `/tmp/fixE/ebe_rebuild.py`, `/tmp/fixE/ebe_cmp.py`). Brand P&L comes from "TUT/ILT/SMO/HTL Lite monthly" (k GBP).
- Lines: rev = net revenue + commission; cogs = inventory + other non-allocated COGS; log = fulfilment + FBA + 3PL; mkt = marketing + other marketing; ovh = rest of opex. This mapping reproduces EB27 exactly.
- Slices move with their own PC3; overheads stay with the brand's entity:
  - `DB_Tutti_Budget_2027` by "Legal Entity": Tutti AU (HEROES AUSTRALIA) → ILT; Tutti Amazon EU (ONCO) → ONC; Tutti Amazon US (BOBA) → BOB.
  - `DB_IlTutto_Budget_2027` region GB (Il Tutto UK) → TUT.
- Mapping (USD at budget FX):

  | Slice | From → to | Revenue | PC3 |
  |---|---|---|---|
  | Tutti AU | TUT → ILT | 3,734 | 1,478 |
  | Tutti Amazon EU | TUT → ONC | 837 | 161 |
  | Tutti Amazon US | TUT → BOB | 1,317 | 305 |
  | Il Tutto UK | ILT → TUT | 1,859 | 324 |

- **Finding:** the 10 Dec split was already right at FY level, line by line (TUT 6,908, ILT 4,255; every FY line within 0.4).
  - D-009's "+1,153 EBITDA on +1,875 revenue (61%)" is the net of two slices moving in opposite directions: Tutti AU in (40% margin) and Il Tutto UK out (17%). It is not an error.
  - What changed: the **monthly phasing**, which differed by up to 223 a month and matters for the Q1/H1 and Apr–Dec cuts, and two **new rows ONC 161 / BOB 305**, the Tutti Amazon EU/US budget (A-022).
- `EB27` (brand budget, dead code) is left untouched.

### `HERB` — her Amazon-brands file v3 (1.5, D-007)
- Computed from `inputs/up22/her.json` with HERB's definitions, for weeks starting 1 Jan–31 Dec 2027:
  - rec = Amazon + DTC + B2B receipts;
  - oar = opening receivables collected;
  - mkt = PPC + DTC + B2B marketing;
  - ful = DTC & B2B fulfilment and commissions.
- New values: ONC rec 7,717.5 / oar 907.0 / mkt −1,740.4 / ful −76.2; KGP 5,481.7 / 776.6 / −1,342.7 / 0; BOB 6,228.6 / 627.2 / −912.3 / −66.2.
- The v2 values were ONC 8,049.7, KGP 5,733.2 and BOB 6,394.0.
- Added `oarW`, the weekly opening receivables including w/c 28 Dec 2026, so the 2026 AR comes out of the cost-of-sales base monthly as well (stock tab).
- The comment names the source file and date.

### `ebData` (close-format bridge, 1.1) and `ebTable`
- "EBITDA Generation" = Σ entities' case EBITDA from `ebParts`, by month. It was budget `EBE27` + all ONC/KGP/BOB cash.
- "Change in Net Working Capital" = stock + VAT/GST timing + 2026 AR only, shown as three kid rows. It is no longer a residual.
- Corporate tax, exceptionals, HSBC/Flexport/Shopify, Nexxus, interest, funding and IC stay on their own rows. Close-bridge row titles are kept.
- "Unreconciled" 2027 is relabelled "completeness check … not an EBITDA control". 2026 columns, the `eb26` mapping and Excel label prefixes are unchanged. Kid rows have no 2026 value and no gap.
- `EB_CT` is widened to `/corporat|income tax|corp\.? ?tax|^HTL TAX|^SMO extra/i`, and tax timing items are included, following A-012/D. This moves **HTL TAX −520 and HTL corporation tax timing −328** from VAT/WC to corporate tax (HTL CT −17 → −865).

### `ebEnt` (by entity) — real control (1.3) and labels (D-013)
Rows:
- Budget by legal entity at budget FX;
- **FX row** (D-013);
- documented case cuts;
- **Expected EBITDA**;
- **EBITDA of this case** from the cash lines;
- **Unexplained vs budget**, red when |x| > 300 (`EB_UNX`), with kids for net revenue, cost of sales and logistics/marketing/overheads. The kids add up exactly to the gap. Labels name the Amazon fee netting and "HTL as today vs HTL Lite budget (memo)" (D-013);
- working capital (stock, VAT/GST, 2026 AR); corporate tax; exceptionals; Nexxus; financing; interest; funding; IC; calc; reported;
- completeness check.

Expected EBITDA:
- **TUT/ILT/SMO/HTL** = EBE27 × FX factor + `EB_CUTS` from the case note:
  - Base: TUT Q1 −5% and SMO H1 −5% of budget net revenue, at budget gross margin (the model cuts collections only).
  - Upside: SMO Q1 −5%.
  - Downside: "2026 level from April" = Apr–Dec budget revenue × (FY2026 reforecast ÷ FY27 budget legal-entity net revenue − 1). The shares are TUT −14.0%, ILT −10.3% and SMO −22.9%, from bud_gbp.xlsx "Margin profile" and "Revenue by region" with the same slices. The cut is valued at the budget margin after fulfilment and marketing, because the model also scales those.
- **ONC/KGP/BOB with her file active** (Nexxus off, Downside) = her v3 file (rec × (1−K) + mkt + ful) + their 3PL/overheads as in the model (her file has none) + the Tutti Amazon EU/US budget.
- **ONC/KGP/BOB with Nexxus on**: "–" (sold, no expectation). Group expected and unexplained add only the entities that have an expectation.

### Stock (`stkData`, `stkCogsAvg`, `stockChart`, `stkSection`; 1.2)
- Purchases and cost of sales now come from `ebParts`: the same K (at model FX) and 2026 AR excluded. The result equals D's independent roll, variant C, within 1 per entity.
- The `Math.max(0,…)` clamp is removed. A negative month is drawn below zero in red, with a tooltip and a red warning line naming entity, low point and month.
- `stkCogsAvg` no longer reads a negative month as "sold".
- In the board Excel, the stock formulas lose `MAX(0,…)`.

### `vEbitda` and board Excel (7b2)
- New KPIs: "EBITDA 2027 (this case)" and "Unexplained vs budget" (entities over ±300 named, red). The texts and "How to read this" are rewritten.
- In the Excel entity block, Expected = budget + FX + cuts and Unexplained = case − expected, as formulas. Cells over ±300 are red. WC = SUM(kids). Completeness = reported − calc.

## 2. Before / after by case (`window.__cfEbE("2026-12-14")`, live wk51 db)

**Base NexxusOff** (FY2027, USD'000; `__cfEbE("2026-12-14")`)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Before: EBITDA budget (eb0) | 6908 | 4254 | 3352 | 3078 | 1892 | 1699 | -3818 | 17363 |
| Before: EBITDA of this case (ebc) | 6702 | 3757 | 3461 | 2770 | 1521 | 747 | -9678 | 9280 |
| Before: Change in WC (nwc) | -147 | -963 | -601 | 1160 | 1781 | 2057 | -1003 | 2284 |
| Before: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -17 | -850 |
| After: EBITDA budget, budget FX | 6908 | 4255 | 3352 | 2609 | 1521 | 742 | -3818 | 15568 |
| After: FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| After: documented cuts | -220 | 0 | -290 | 0 | 0 | 0 | 0 | -510 |
| After: **Expected EBITDA** | 6435 | 3958 | 3062 | 2609 | 1521 | 742 | -3818 | 14509 |
| After: **EBITDA of this case** | 5723 | 4786 | 2191 | 2770 | 1521 | 747 | -9678 | 8060 |
| After: **Unexplained vs budget** | **-712** | **828** | **-870** | 161 | 0 | 5 | **-5860** | -6449 |
|   of which net revenue | -1439 | 1980 | -4121 | -304 | -0 | -434 | 0 | -4317 |
|   of which cost of sales | -232 | 25 | 157 | 194 | 0 | 91 | 0 | 235 |
|   of which logistics/marketing/overheads | 959 | -1177 | 3094 | 270 | 1 | 348 | -5860 | -2366 |
| After: Change in WC | 832 | -1992 | 669 | 1160 | 1781 | 2057 | -155 | 4351 |
|   stock | -547 | -1510 | 901 | 98 | 849 | 1430 | 0 | 1220 |
|   VAT/GST | 1378 | -482 | -232 | 155 | 155 | 0 | -155 | 820 |
|   2026 AR | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| After: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| After: completeness check | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

Close-format bridge (ebData) FY2027: EBITDA Generation 20731 → 8060; Change in NWC -9167 → 4351; Corporate tax -850 → -1697.

**Upside NexxusOff** (FY2027, USD'000; `__cfEbE("2026-12-14")`)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Before: EBITDA budget (eb0) | 6908 | 4254 | 3352 | 3078 | 1892 | 1699 | -3818 | 17363 |
| Before: EBITDA of this case (ebc) | 6901 | 3757 | 3577 | 2770 | 1521 | 747 | -9678 | 9594 |
| Before: Change in WC (nwc) | 168 | -963 | -540 | 1160 | 1781 | 2057 | -1003 | 2660 |
| Before: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -17 | -850 |
| After: EBITDA budget, budget FX | 6908 | 4255 | 3352 | 2609 | 1521 | 742 | -3818 | 15568 |
| After: FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| After: documented cuts | 0 | 0 | -146 | 0 | 0 | 0 | 0 | -146 |
| After: **Expected EBITDA** | 6655 | 3958 | 3206 | 2609 | 1521 | 742 | -3818 | 14873 |
| After: **EBITDA of this case** | 5909 | 4786 | 2290 | 2770 | 1521 | 747 | -9678 | 8344 |
| After: **Unexplained vs budget** | **-746** | **828** | **-916** | 161 | 0 | 5 | **-5860** | -6529 |
|   of which net revenue | -1436 | 1980 | -4165 | -304 | -0 | -434 | 0 | -4359 |
|   of which cost of sales | -246 | 25 | 155 | 194 | 0 | 91 | 0 | 219 |
|   of which logistics/marketing/overheads | 936 | -1177 | 3094 | 270 | 1 | 348 | -5860 | -2389 |
| After: Change in WC | 1159 | -1992 | 747 | 1160 | 1781 | 2057 | -155 | 4757 |
|   stock | -295 | -1510 | 979 | 98 | 849 | 1430 | 0 | 1550 |
|   VAT/GST | 1454 | -482 | -232 | 155 | 155 | 0 | -155 | 896 |
|   2026 AR | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| After: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| After: completeness check | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

Close-format bridge (ebData) FY2027: EBITDA Generation 20731 → 8344; Change in NWC -8477 → 4757; Corporate tax -850 → -1697.

**Base NexxusOn** (FY2027, USD'000; `__cfEbE("2026-12-14")`)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Before: EBITDA budget (eb0) | 6908 | 4254 | 3352 | 0 | 0 | 0 | -3818 | 10695 |
| Before: EBITDA of this case (ebc) | 6702 | 3757 | 3461 | 811 | 200 | -137 | -7786 | 7008 |
| Before: Change in WC (nwc) | -147 | -963 | -601 | -674 | 23 | -281 | -1003 | -3646 |
| Before: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -17 | -850 |
| After: EBITDA budget, budget FX | 6908 | 4255 | 3352 | – | – | – | -3818 | 10696 |
| After: FX to model rates | -253 | -296 | 0 | – | – | – | 0 | -549 |
| After: documented cuts | -220 | 0 | -290 | – | – | – | 0 | -510 |
| After: **Expected EBITDA** | 6435 | 3958 | 3062 | – | – | – | -3818 | 9637 |
| After: **EBITDA of this case** | 5723 | 4786 | 2191 | 811 | 200 | -137 | -7786 | 5788 |
| After: **Unexplained vs budget** | **-712** | **828** | **-870** | – | – | – | **-3968** | -4722 |
|   of which net revenue | -1439 | 1980 | -4121 | – | – | – | 0 | -3579 |
|   of which cost of sales | -232 | 25 | 157 | – | – | – | 0 | -51 |
|   of which logistics/marketing/overheads | 959 | -1177 | 3094 | – | – | – | -3968 | -1093 |
| After: Change in WC | 832 | -1992 | 669 | -674 | 23 | -281 | -155 | -1579 |
|   stock | -547 | -1510 | 901 | -700 | 10 | -281 | 0 | -2127 |
|   VAT/GST | 1378 | -482 | -232 | 26 | 13 | 0 | -155 | 548 |
|   2026 AR | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| After: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| After: completeness check | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

Close-format bridge (ebData) FY2027: EBITDA Generation 10637 → 5788; Change in NWC -7275 → -1579; Corporate tax -850 → -1697.

**Upside NexxusOn** (FY2027, USD'000; `__cfEbE("2026-12-14")`)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Before: EBITDA budget (eb0) | 6908 | 4254 | 3352 | 0 | 0 | 0 | -3818 | 10695 |
| Before: EBITDA of this case (ebc) | 6901 | 3757 | 3577 | 644 | -0 | -244 | -7786 | 6848 |
| Before: Change in WC (nwc) | 168 | -963 | -540 | -1006 | 0 | -541 | -1003 | -3885 |
| Before: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -17 | -850 |
| After: EBITDA budget, budget FX | 6908 | 4255 | 3352 | – | – | – | -3818 | 10696 |
| After: FX to model rates | -253 | -296 | 0 | – | – | – | 0 | -549 |
| After: documented cuts | 0 | 0 | -146 | – | – | – | 0 | -146 |
| After: **Expected EBITDA** | 6655 | 3958 | 3206 | – | – | – | -3818 | 10001 |
| After: **EBITDA of this case** | 5909 | 4786 | 2290 | 644 | -0 | -244 | -7786 | 5599 |
| After: **Unexplained vs budget** | **-746** | **828** | **-916** | – | – | – | **-3968** | -4802 |
|   of which net revenue | -1436 | 1980 | -4165 | – | – | – | 0 | -3621 |
|   of which cost of sales | -246 | 25 | 155 | – | – | – | 0 | -67 |
|   of which logistics/marketing/overheads | 936 | -1177 | 3094 | – | – | – | -3968 | -1115 |
| After: Change in WC | 1159 | -1992 | 747 | -1006 | 0 | -541 | -155 | -1788 |
|   stock | -295 | -1510 | 979 | -1031 | 0 | -541 | 0 | -2399 |
|   VAT/GST | 1454 | -482 | -232 | 26 | 0 | 0 | -155 | 611 |
|   2026 AR | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| After: Corporate tax | 0 | -733 | -100 | 0 | 0 | 0 | -865 | -1697 |
| After: completeness check | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

Close-format bridge (ebData) FY2027: EBITDA Generation 9549 → 5599; Change in NWC -6585 → -1788; Corporate tax -850 → -1697.

**Downside** (FY2027, USD'000; `__cfEbE("2026-12-14")`)

| Row | TUT | ILT | SMO | ONC | KGP | BOB | HTL | Group |
|---|---|---|---|---|---|---|---|---|
| Before: EBITDA budget (eb0) | 6908 | 4254 | 3352 | 3078 | 1892 | 1699 | -3818 | 17363 |
| Before: EBITDA of this case (ebc) | 5383 | 2589 | 2329 | 2770 | 1521 | 747 | -9678 | 5660 |
| Before: Change in WC (nwc) | -1004 | -962 | -339 | 1160 | 1781 | 2057 | -1003 | 1690 |
| Before: Corporate tax | 0 | -391 | -100 | 0 | 0 | 0 | -17 | -508 |
| After: EBITDA budget, budget FX | 6908 | 4255 | 3352 | 2609 | 1521 | 742 | -3818 | 15568 |
| After: FX to model rates | -253 | -296 | 0 | 0 | 0 | 0 | 0 | -549 |
| After: documented cuts | -1058 | -454 | -982 | 0 | 0 | 0 | 0 | -2494 |
| After: **Expected EBITDA** | 5597 | 3504 | 2370 | 2609 | 1521 | 742 | -3818 | 12525 |
| After: **EBITDA of this case** | 4450 | 3381 | 1418 | 2770 | 1521 | 747 | -9678 | 4608 |
| After: **Unexplained vs budget** | **-1147** | -124 | **-952** | 161 | 0 | 5 | **-5860** | -7917 |
|   of which net revenue | -3420 | 343 | -5252 | -304 | -0 | -434 | 0 | -9068 |
|   of which cost of sales | 843 | 618 | 907 | 194 | 0 | 91 | 0 | 2654 |
|   of which logistics/marketing/overheads | 1431 | -1085 | 3392 | 270 | 1 | 348 | -5860 | -1503 |
| After: Change in WC | -71 | -1754 | 572 | 1160 | 1781 | 2057 | -155 | 3589 |
|   stock | -798 | -1467 | 804 | 98 | 849 | 1430 | 0 | 915 |
|   VAT/GST | 727 | -288 | -232 | 155 | 155 | 0 | -155 | 362 |
|   2026 AR | 0 | 0 | 0 | 907 | 777 | 627 | 0 | 2311 |
| After: Corporate tax | 0 | -391 | -100 | 0 | 0 | 0 | -865 | -1355 |
| After: completeness check | -0 | 0 | -0 | -0 | -0 | 0 | 0 | -0 |

Close-format bridge (ebData) FY2027: EBITDA Generation 20731 → 4608; Change in NWC -13381 → 3589; Corporate tax -508 → -1355.

## 3. Tests (tolerances fixed before running)

| Test | Tolerance | Result |
|---|---|---|
| Cash regression: `engine/run_cases.js` on `data/wk51_live_db`, temp page = index_E + read-only `__cfX` hook (`/tmp/fixE/page_new_hooks.html`; hook not in index_E), vs `baseline/wk51_v189/case_*.json` | 0.01 | **PASS**: 2,200 values (5 cases × group + 7 entities × 55 weeks), 0 differences |
| Base (Nexxus off) with each button (refi, shopify, flexport, hsbc, goglobal), all buttons Base+Nexxus on and Downside, vs original page | 0.01 | **PASS**: 12 runs, 5,280 closing values, 0 differences; entity blocks identical |
| New case EBITDA per entity vs D's independent rebuild (`audit/D_tests/bridge.py`, run unchanged except K at model FX, `KFX=1`) | 50 | **PASS**: 35 entity×case values, max 3.75 (TUT: D treats the "TUT- ILT" receipt as IC, so it is outside the 1/6 UK VAT estimate) |
| Stock tab vs D's `stock.py` variant C (AUD rate 0.70243) | 50 | **PASS**: Dec-27 stock, cost of sales and purchases within 1 |
| Completeness check (Σ bridge rows − Δcash) | 1 | **PASS**: entity ≤ 0.09; group FY −0.62 (Nexxus off/Downside) / −0.08 (on); same as before, data rounding |
| Console/page errors: 12 runs + DOM render of the EBITDA tab (4 cases) + stock-case buttons | 0 | **PASS**: none |
| Negative stock flag (synthetic: BOB opening stock set to 200 in a test copy) | shown | **PASS**: warning "Boba lowest −1,278 in Dec-27"; 7 red bars below zero |
| Board Excel (`/tmp/stk/build_board_nx.js`, Base off, Base on, Downside), recalculated in LibreOffice | errors 0 | **PASS**: builds with no errors; EBITDA sheet 291 / 251 formulas, 0 `#` errors; recalculated values = app (e.g. Base EBITDA 8,060, NWC 4,351, TUT Dec-27 stock 9,685) |

Scripts and evidence are in `/tmp/fixE/`:
- `run.js`, `dom.js`, `cmp.py` and `mkhook.py`;
- `D/bridge.py`, `D/stock.py` and `D/bridge_FX.txt`;
- `out/`, `out_orig/` and `out_rc/`;
- `xl/`;
- `tables.md`.

## 4. Unexplained gaps that remain (owner items, not bridge errors)
Base, Nexxus off:

| Entity | Unexplained | Cause |
|---|---|---|
| TUT | **−712** | Revenue −1,439 (UK VAT 1/6 estimate and revenue below budget beyond Q1 −5%), partly offset by overheads +959 (2026 lines below budget). D-003 |
| ILT | **+828** | Revenue +1,980 above budget in AUD, opex −1,177 |
| SMO | **−870** | Undocumented "prudence, half of the FY27 growth" cut (`adj-smo-growthcut`, collections −1,525) and Amazon fee netting |
| HTL | **−5,860** | HTL as today vs HTL Lite budget (rule: HTL Lite memo only) |

- **ILT:** this gap was hidden until now. With the K FX-consistent, the +2.1M revenue and +1.0M opex gaps (D-003) no longer offset: D's +37 used the FX-restated budget but the unrestated K.
- **Downside:** TUT −1,147, SMO −952 and HTL −5,860 are over the threshold, against the 2026-level expectation.
- **Nexxus on:** HTL −3,968 (Amazon team leaves).

## 5. Not done / limitations
- 2026 receivables are excluded only where they can be identified (her Amazon-brands file). TUT/ILT/SMO 2026 AR inside the 2027 lines cannot be separated from the cash lines.
- The ONC/KGP/BOB expectation takes their 3PL/overheads from the model (her file has none), so it tests collections, marketing and cost of sales only.
- The Downside Tutti Amazon EU/US at 2026 level (−84 / −123 payouts) is not in `EB_CUTS`.
- The Downside 2026 level uses the budget file's FY2026 reforecast by brand and region, with the Amazon EU/US 2026 share estimated pro rata to region.
- Not addressed, outside this block:
  - Refi still sits in "Exceptionals" and the Shopify loan in "CH Capital Injection" in the close-format bridge (A-006 / F-07). The entity table labels the row "Funding (CH capital injection, Shopify loan)".
  - The 1/6 UK VAT estimate (A-011).
  - The hard-coded Nexxus completion months in the stock tab (A-013).
- No negative stock occurs in today's data, with or without the clamp. A-010's ONC −25 / BOB −85 do not reproduce on `wk51_live_db`. The flag was tested synthetically.
- Merge note: `boardXLSX` block 7b2 (EBITDA sheet) is edited (entity-section formulas, stock `MAX(0,…)`). If `index_P.html` touches the same block, merge by hand.
