# Fix block 1: presentation and controls (questionnaire 2.4–2.8, 4.1)

- Page edited: `page/index_P.html`. Base: v189 plus the unpublished Shopify-selector fix, which is kept unchanged (`shpOv`, `cf-shprcv`).
- SHA-256 before: `0d8efd0d…0999`. After: `84946b0c…941a`.
- Nothing was published. No database was written. No git command was run.
- The functions owned by the parallel EBITDA agent were not touched: `ebEnt`, `ebData`, `ebTable`, `vEbitda`, `HERB`, `EBE27`, `STK_K` and the stock tab. The entity data (`X.ed`) that they read is unchanged. The `ebEnt` output printed by `run_cases.js` is byte-identical before and after.
- Scratch and test scripts are in `/tmp/fixP/` (`t/*.js`, `xlchk.py`, `xlall.py`, `mkhook.py`). The read-only `__cfX` hook, and a test-only `__cfEval`, were added only to temporary copies, never to `index_P.html`.

**Result: cash is unchanged.** Every entity × week closing in all 5 cases equals `baseline/wk51_v189`. Base and the Downside with each of the five buttons on also equal the original page exactly.

## 1. Changes, function by function

### 2.4 Consolidated line mapping (A-003)

**`C()`.** A split part whose `cl` is not a line of its section used to fall to the section's first line (`L0`). It is now mapped in this order:
1. By `cl`, when `cl` is a line of the section.
2. Otherwise through its entity line `el`, using `clOfLabel(doc, e, sec, el, idx)`. The index is the `oc`-th entity line with that label (new local helper `elAt`), so "(+) VAT" lines follow the line above them, as in `clOfLabel`.
3. Otherwise to the section's "Other" line (or its first line if it has none). These parts are recorded in `fc.unmapped`.

`P.cl` and the entity-line handling are unchanged, and the cash arrays (`dG`, `dE`, `ed`) are untouched.

**New `unmappedHTML(fc)`.** Shows a warning card with the count and a list of the unmapped parts: item, entity, block, `cl`/`el`, and the line used. It appears under the Cashflow (group) table and the Consol. FCF table.
- With WK51 it shows nothing: 0 unmapped parts in all 5 cases.
- Tested with a synthetic item: the card appears, and the item's −100 reaches cash as before.

**`wfSteps` / `wfWeekly` (What moves cash, tab and board Excel).** Financing is still taken from the pos lines that match `/fxpc|hsbc|shopify|lending/`. Because the lines are now correct, purchases are no longer counted as financing. The Downside's "financing" was overstated by +3,095: it was +1,990 and is now −1,105.

**Gross amounts moved to the right line** (Σ|weekly amount|, USD'000, all weeks; script `/tmp/fixP/t/gross.js`):

| Case | Moved | Main moves (before → after) |
|---|---|---|
| Base, Nexxus off | 3,629 | FXPC Repayment → New POs Balance 1,581; → FXPC Drawdown 718; → New POs Freight 474; Amazon collections → B2B 485, → D2C 217; "herdn" line → 3PL 149 |
| Upside, Nexxus off | 3,047 | same PO moves (1,581 / 718 / 474); Amazon → B2B 81, → D2C 43; herdn → 3PL 149 |
| Base, Nexxus on | 706 | Amazon → B2B 485, → D2C 217, → Expos 4 |
| Upside, Nexxus on | 124 | Amazon → B2B 81, → D2C 43 |
| Downside | 7,764 | FXPC Repayment → New POs Balance 1,655, → FXPC Drawdown 820, → New POs Freight 588, → Other (TUT "Y" and suppliers) 587, → HSBC Drawdown 510, → HSBC Repayment 405, → Live PO Balance 206, → Import VAT 53; Amazon → B2B 1,581, → D2C 723; Marketing Amazon → D2C 177; 3PL → TUT fulfilment 153, → SMO fulfilment 117 |

Some parts were already on the right line by chance and are not counted as moved: 1,383 / 1,225 / 209 / 168 / 2,053.

**Consolidated line totals (net, all weeks), before → after.** These are reclassification only: section totals and net are identical in every week. Full dump: `/tmp/fixP/lines_orig.json` and `/tmp/fixP/lines_new.json`.
- **Base, Nexxus off:**
  - Amazon collections 32,854 → 33,532
  - B2B 46,555 → 46,073
  - D2C 30,445 → 30,253
  - FXPC drawdown 4,242 → 3,524
  - FXPC repayment −2,760 → −4,097
  - New POs balance −4,353 → −2,773
  - New POs freight −2,270 → −1,796
- **Downside:**
  - Amazon collections 29,735 → 31,971
  - B2B 40,811 → 39,230
  - FXPC repayment −1,647 → −3,817
  - HSBC drawdown 8,548 → 8,039
  - HSBC repayment −8,221 → −7,816
  - New POs balance −3,603 → −1,962
  - Other POs −9,084 → −8,497

### 2.5 Financing classification (A-006)

This is a display change only. No item data changed: kind, section, category and lever are all kept. The classification rules are new global helpers next to `C()`:
- `finLine`: pos lines matching `fxpc|hsbc|shopify|lending`. These are the Flexport/FXPC, HSBC (including the HSBC ID facility repayment line), Shopify Capital and Amazon Lending lines.
- `finIt`: refinancing items (kind `exc` with lever `refi` or category `Refinancing`) and the Shopify loan (kind `fund` with lever `shopify`).
- `ggIt`: GoGlobal items (kind `exc`, lever `goglobal`).

`C()` also records the weekly amounts of `finIt` items in `fc.finIt`: "Refinancing proceeds" and "Shopify loan (drawdown and repayments)", each by entity and with its item ids. The amounts stay in their original section, so totals, net and cash are unchanged.

`finView(fc)` returns the financing lines and what each one takes out of POs, One-offs and Funding.

Where financing now shows on its own:

| View | Change |
|---|---|
| `vCashflow` (group) | POs block "(excl. financing)"; "Operating cash flow (OpFCF, before financing)"; new **Financing** block (facility lines with entity drill-down, Refinancing, Shopify loan, Total financing); One-offs and Funding net of them |
| `vConsol` (Consol. FCF) | Same layout. "OpFCF (before financing)", "Total Financing", plus a note saying that her Excel's OpFCF = OpFCF here + the facility lines. Total Cash Flow is unchanged |
| `wfSteps` / `wfWeekly` (Summary → What moves cash, 3-case table, board Excel) | Step "Financing (Flexport/FXPC, HSBC, Shopify Capital, Amazon Lending, refinancing, Shopify loan)" now includes the refinancing and Shopify loan items (kids by item id). They are taken out of One-offs and Funding |
| `excCard` (Summary · Exceptionals) | Refinancing is left out: it is not an exceptional |
| `boardHTML` (board PDF) | Cash table: blocks, "Operating cash flow (before financing)", one Financing row, One-offs, Funding (net of financing) |
| `boardXLSX` Consol. FCF | Financing block below OpFCF (see 2.8). The refinancing and Shopify loan rows are formulas over their rows in the One-offs & taxes and Funding sheets. One-offs = One-offs sheet total − refinancing row. Funding = Funding sheet total − Shopify row. The entity funding rows use SUMIF − Shopify kid row |
| `wcData` (Where the cash goes) | Refinancing moves from "Exceptionals" to the "Funding and financing (capital injections, loans, refinancing)" row |
| GoGlobal | Shown as **"GoGlobal deal costs"**: `wcFam`, the One-offs tab category (`catOf`), the other-case rows, the board exceptionals list (`catLab`). It is **excluded from the Nexxus "Deal fees and advisers"** group in `nxData` (Nexxus tab and Nexxus deal sheet) |

Block totals per case (all weeks, USD'000). Group net is identical in every week.

| Case | Before: POs / OpFCF / One-offs / Funding / Net | After: POs excl. fin. / OpFCF before fin. / **Financing** / One-offs / Funding / Net |
|---|---|---|
| Base, Nexxus off | −50,658 / 9,199 / −8,464 / 5,000 / 5,735 | −49,777 / 10,080 / **−881** / −8,464 / 5,000 / 5,735 |
| Upside, Nexxus off | −50,658 / 9,889 / −8,464 / 5,000 / 6,425 | −49,777 / 10,770 / **−881** / −8,464 / 5,000 / 6,425 |
| Base, Nexxus on | −46,855 / 643 / −1,671 / 5,000 / 3,972 | −45,374 / 2,124 / **−1,482** / −1,671 / 5,000 / 3,972 |
| Upside, Nexxus on | −46,598 / 254 / −1,671 / 5,000 / 3,583 | −45,123 / 1,728 / **−1,475** / −1,671 / 5,000 / 3,583 |
| Downside | −45,022 / 5,109 / −8,089 / 5,000 / 2,020 | −43,917 / 6,214 / **−1,105** / −8,089 / 5,000 / 2,020 |
| Base + refi | One-offs **+16,536** (refi inside) / net 30,735 | Financing **+24,119** (refinancing 25,000) / One-offs −8,464 / net 30,735 |
| Base + Shopify | Funding 4,854 (Shopify loan inside) | Financing −1,027 (Shopify loan −146) / Funding 5,000 |

What moves cash, before → after:
- **Downside:**
  - Trade payments (excl. financing): −47,013 → −43,917.
  - Financing: +1,990 → −1,105.
- **Base, Nexxus off:**
  - Trade payments (excl. financing): −51,832 → −49,777.
  - Financing: +1,174 → −881.
- **Nexxus-on cases:** unchanged, because no misrouted PO parts are visible there.

### 2.6 "Without sale" comparison (A-004)

**`altView`** now sets `St.lev` to the Downside's own buttons (`St.levBy.down`) and restores them afterwards, as `altGroupEop` does. It is used by the Summary (entity cash with/without sale), the board Excel Summary rows and the board What-moves "Downside" column.

Results, Downside at 27 Dec 2027 seen from Base (low point in brackets):

| Base buttons | Before | After |
|---|---|---|
| refi | **28,257** | **8,257** |
| shopify | 8,111 (low 3,855) | 8,257 (low 2,496) |
| flexport | 7,643 | 8,257 |
| hsbc | 9,134 | 8,257 |
| goglobal | 6,357 | 8,257 |

With the Downside's own refi button on, it shows 28,257, as it should.

In the board Excel built in Base with refi + Shopify on, the What-moves "Downside" column ends at 8,257.2 (before: 28,111.0).

### 2.7 Nexxus tab in the Upside (A-005, B-018)

- **New `nxCash`, `nxFits` and `nxStored`.** Terms stored on an item (`nxt`) are used only if `nxItems(terms)` rebuilds exactly the proceeds visible in this case's cash: each receiving entity, each forecast week, within ±0.5. Otherwise the terms are stale.
- **`nxTerms`.** When the stored terms are stale, the card shows the proceeds actually in the cash, as payments on a date, flagged `fromCash`. It never shows the stale terms.
  - Upside (Nexxus on): 2,500 on 4 Jan, 3,000 on 1 Feb, 3,250 on 1 Mar 2027. Before, it showed the stale 3,000 on 11 Jan, 2,662.5 on 1 Feb, 2,662.5 on 22 Feb, from holdback item `w51-exc-22`.
  - Base (Nexxus on): the stored terms match the cash, so they are shown as before.
- **Apply is blocked when the terms do not match.** The button is disabled with a tooltip, and the card and click handler explain why. Tested in the Upside: the click gives "Apply blocked: The deal terms stored on the item w51-exc-22 (3,000 on 11 Jan 2027, 2,663 on 1 Feb 2027, 2,663 on 22 Feb 2027) do not match the Nexxus proceeds in this case's cash (2,500 on 4 Jan 2027, 3,000 on 1 Feb 2027, 3,250 on 1 Mar 2027)." No writes.
- **`nxItems`** (code path only; Apply was never run against data):
  - Every item it generates gets `scen:"sale"` and `hscen:"base"` or `"up"` for the case on screen. Existing items keep their other fields.
  - KG Physio's share is now generated on the receiving entity HTL (`NX_RCV={KGP:"HTL"}`, share deal), as the current items are. Before, Apply would have created a new KGP-entity item and zeroed HTL's `w51-exc-25`.
  - Checked by calling `nxItems` without saving, in Base and Upside: 6 items, all on the existing ids, all stamped, HTL total 2,142.8.
- **B-018 (`doc.nexxus`, old deal block):** the tab reads only the static "Cash going with KG Physio" row from it. Proceeds and fees come from the items.

### 2.8 Board Excel, Consol. FCF (A-008, A-009, B-008, C-008)

**`boardXLSX` writes formulas everywhere:**
- every block total, OpFCF, Total Financing, One-offs, Funding and Total Cash Flow;
- group BoP: week 1 = Σ entities, then the previous EoP;
- group EoP = BoP + Total Cash Flow.

Where the parts do not add up to the dashboard figure, the difference is written as its own input row, so the formula still gives the dashboard value:
- "Other (block total not split by line)", "Other (OpFCF not in a block)" and "Other (Total Cash Flow not in a block)", each written only when the difference is ≥ 0.01;
- with WK51, none of these rows appears.

**The "Check: entities less group (should be 0)" row is always written** as SUM(entity EoP) − group EoP. Non-zero cells turn red through conditional formatting, which follows edits in Excel. When the difference reaches 0.5 or more, a note is written next to the row.

The existing "Check: entities less Total Cash Flow" row now carries its true difference as its cached value, instead of 0.

**Tested headless.** Built with `/tmp/stk/build_board_nx.js` (Base Y27, Downside Y27, Base + refi + Shopify Y27, Upside Nexxus on Y27, Base 13 weeks), then recalculated in LibreOffice:
- On Consol. FCF, every key row is 100% formulas (56/56 cells in Y27).
- Cached value vs recalculated value: at most 0.098 on Consol. FCF in the new files. That is the sum of 3-decimal rounding over 55 weeks. The original page's file had 93.4 there.
- With the current data the check row shows −3.03 a week from 31 May 2027, −93.4 cumulative by Dec 27 (−93.8 in Upside Nexxus on). This is the A-009 gap, made visible.

**Root cause of the 3.03/week: data, not page.** In `weeks/2026-12-14.json` the consolidated `shopify-capital-repayment` line turns positive from 31 May 2027 (+0.26, then +0.762), while the entity sheets have SMO −2.27 to −2.77 and ILT 0. The stored group `eop` already follows the entities: group = Σ entities within 0.001, and bop = previous eop. But `net` (and the pos section) is 3.03 too high each week, so eop − bop − net = −3.03.

WK50 had a `cfix` for exactly this. The WK51 doc has `cfix: []`. The page applies `cfix` correctly (`C()`), so there is nothing to fix in the page.

**Data fix proposed for approval (not applied).** Doc `weeks/2026-12-14`, field `cfix` (currently `[]`), new value:

```json
[{"sec":"pos","line":"shopify-capital-repayment","cashFrom":"2028-01-03",
  "why":"Consol. FCF row 45 (Shopify Capital Repayment) switches from HAP!64 to HAP!57 from 24 May 2027 and turns positive; set to the entity sheets (SMO repayment, ILT repaid). Line, block and net only: closing cash already follows the entities (cashFrom after the horizon).",
  "v":{"2027-01-04":-0.001,"2027-01-18":0.001,"2027-05-03":0.001,"2027-05-24":0.001,"2027-05-31":-3.032,"2027-06-07":-3.031,"2027-06-14":-3.032,"2027-06-21":-3.03,"2027-06-28":-3.032,"2027-07-05":-3.031,"2027-07-12":-3.032,"2027-07-19":-3.031,"2027-07-26":-3.031,"2027-08-02":-3.031,"2027-08-09":-3.031,"2027-08-16":-3.031,"2027-08-23":-3.031,"2027-08-30":-3.031,"2027-09-06":-3.031,"2027-09-13":-3.032,"2027-09-20":-3.031,"2027-09-27":-3.031,"2027-10-04":-3.031,"2027-10-11":-3.032,"2027-10-18":-3.031,"2027-10-25":-3.031,"2027-11-01":-3.031,"2027-11-08":-3.031,"2027-11-15":-3.031,"2027-11-22":-3.031,"2027-11-29":-3.032,"2027-12-06":-3.031,"2027-12-13":-3.031,"2027-12-20":-3.032,"2027-12-27":-3.031}}]
```

How the values were built:
- `v` = stored eop − bop − net for each week: 31 weeks of about −3.03, Σ −93.966, plus 4 rounding weeks of ±0.001.
- `cashFrom` after the last week means the correction moves the line, the block, net and OpFCF, but never `dG`, so closing cash cannot change.

**Dry run on a scratch copy** (`/tmp/fixP/db_cfix`):
- All 1,925 entity × week closings are unchanged.
- The Shopify Capital Repayment line ends at −1.465 (was +1.567).
- "Check: entities less Total Cash Flow" is at most 0.025.
- "Check: entities less group" is at most 0.525. This remainder is the known no-sale group vs Σ entities gap (C-006, Base Nexxus off and Downside), not this issue.

### 4.1 Self-firing loaders (A-016)

- `boot` no longer defines or calls `ld4…ld24`, `loadPack(db)` (`load_w51.json`) or `load_w51c.json`.
- `loadPack` is deleted: nothing else used it. A one-line comment marks the removal.

**Test** (`/tmp/fixP/t/boot.js`): the real `boot()` runs as a **writer** against a mock db loaded with the frozen db (`audit/frozen_v189/db`) and with the live dump. The pack files are served, and every set/update/delete/add is counted.

| Page | Writes | Packs fetched |
|---|---|---|
| Original | 1: `set weeks/2026-12-14`, `load_w51c` firing (A-016 reproduced) | `load_w51c.json` |
| New | **0** | none |

## 2. Tests (tolerances fixed before running)

| Test | Tolerance | Result |
|---|---|---|
| `engine/run_cases.js` on `data/wk51_live_db`: every entity × week closing in 5 cases vs `baseline/wk51_v189` | 0.01 | **1,925 compared, 0 differences**; pageerrors none; `ebEnt` printout identical to the original page |
| Base and Downside with each button (refi, shopify, flexport, hsbc, goglobal): entity closings, group closing and weekly net vs the original page | 0.01 | max difference **0.0000** (15 runs) |
| Consol. FCF line totals before/after; group net per week | net 0.01 | reclassification only; net identical every week (tables above) |
| altView, Downside from Base with refi | exact to 0.1 | **8,257.2** (before 28,257.2) |
| Loaders: writer + frozen db, db writes | 0 writes | **0** (original: 1) |
| Board Excel built headless (5 files), formulas + check row; LibreOffice recalculation vs cached | 0.1 | formulas on every key row, check row present; max 0.098 on Consol. FCF |
| Console / page errors: every tab × 13w and Y27 × Group/HTL/ILT, 15 case/button runs, plus `vConsol` with entity rows | none | **0**. The only console line in both old and new pages is the Google Fonts request blocked by the test sandbox |

## 3. Not done / for the owner

- **Data fix 2.8 (cfix above) needs approval.** Until it is applied, the board check row and the Consol. FCF check correctly show −3.03 a week from 31 May 2027.
- **OpFCF definition.** OpFCF in the Cashflow, Consol. FCF, board PDF and board Excel is now *before* financing. Her Excel's OpFCF includes the facility lines; the Consol. FCF note explains the difference.
- **Left alone:**
  - The "One-offs & financing" label of the entity cash tables. Entity data `ed` was not reclassified, so as not to touch the inputs of the EBITDA functions.
  - The Overview's per-case exceptionals list (`altExc`), which still lists refinancing.
- **A-006 in `ebEnt` / `ebData` is the EBITDA agent's area.** In those bridges:
  - refinancing sits in "Exceptionals paid";
  - the Shopify loan sits in "CH Capital Injection".
- **Not fixed, outside this block:**
  - "Cash by entity" group closing vs Σ entities differs by up to 0.52 in no-sale views (C-006). This shows as 0.52 in the board check row after the data fix.
  - Nexxus stored Base terms have 0 instalments (`inst.n:0`), so Apply is also refused by the existing validation ("1–52 instalments") until an instalment count is set.
- **Holdback items.** Apply would stamp the shared holdback items with the case it is run in (pay {} / 2028, no cash in the horizon).
