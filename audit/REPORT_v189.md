# Heroes Cash Flow – Initial full audit (protocol v2.0, §21)

Subject: live dashboard v189 (version 1797356623-a855), WK51 data, frozen copy `audit/frozen_v189` (1,823 files, SHA-256 in MANIFEST.sha256, verified unchanged after all tests). Audit date 15 Dec 2026. Nothing was changed in the application or its database.

Workstreams (independent, each tried to prove the model wrong):
- A – code and architecture: `audit/A_code_architecture.md`, tests `audit/A_tests/`
- B – data integrity: `audit/B_data_integrity.md`, `audit/B_data_checks.py`
- C – independent Python engine and identities: `audit/C_independent_engine.md`, `audit/C_engine/`
- D – business logic (EBITDA to cash, WC, stock, tax, exceptionals, M&A, financing, scenarios): `audit/D_business_logic.md`, `audit/D_tests/`

## A. Executive summary

**Conclusion: NOT APPROVED.** Two critical findings remain open, both in the EBITDA-to-cash layer.

**What holds.** The weekly cash arithmetic is right. An independent Python ledger rebuilt every case from the raw JSON and matched the app within rounding:
- 0.10 on any entity closing, 0.64 on the group;
- 5 cases, 25 single-button runs, 5 all-button runs and 30+ modified-input runs.

These identities hold in every case: opening = previous closing; flows = change in cash; intercompany nets to zero; monthly and annual sums; levers change only their own items; no leakage between cases.

**What cannot yet be trusted:**
1. **The EBITDA-to-cash tab (CRITICAL).** EBITDA is hard-coded at budget in one bridge, and every case difference lands in "Change in NWC". The other bridge uses a cost-of-sales basis different from the stock tab, which overstates case EBITDA by about 3.9M in Base. Both bridges show "Unreconciled = 0" by construction, so they cannot detect errors.
2. **Inputs and rules, not arithmetic (HIGH).**
   - Sweeps are static, so minimums are breached with no response: TUT −708 from 21 Dec in every case; HTL −524 and ILT −84 in the Downside. Group cash is below 4M for 7 weeks in Base (Nexxus off) and 14 weeks in the Downside.
   - Sweep-cancel items no longer match: ONC +414 / BOB −122.
   - 2027 changes start before 8 Mar: +1,811 in Base/Upside, +646 in the Downside.
   - HTL Lite severance of 775 is loaded in every case, although HTL Lite is memo only.
   - The Upside Nexxus tab shows stale terms.
   - The "without sale" comparison inherits the current case's buttons.
3. **Presentation.** 4–6M gross per case is mapped to the wrong consolidated line, for example POs shown under "FXPC Repayment". The board Excel writes values instead of formulas exactly where the checks fail.

**Financial impact on closing cash (Dec 27)** of the open items that are errors rather than assumptions:
- ONC/BOB sweep mismatch: net 0 at group level.
- D&O phantom inflow: −100 in the Downside and Nexxus-off cases.
- TUT/HTL/ILT negative balances: funding need, not a cash change.
- Everything else is classification, or needs an owner decision.

Assumption items needing a decision could move Dec 27 cash by about ±1–5M:
- TUT stock build-up: 3.5–4.6M of cash tied above 2.5 months of cover.
- 2027 changes before 8 Mar.
- HTL Lite severance 775.
- Nexxus post-completion PO payments of 2.4–3.3M.

**Not fully audited:**
- Opening stock by entity (about 4.6M of NetSuite stock sits in locations not mapped to one entity).
- Third-party AP.
- The Nexxus agreement terms.
- The live database behaviour (tests ran on the frozen copy).
- A generated board Excel file.

## B. Architecture (summary; detail in A §1–3)
The application is a single HTML/JS page (≈590 KB, ≈430 functions) over a JSON database:
- `weeks/` holds her weekly model per week tab, with entity lines and base exceptionals and taxes;
- `items/` holds 1,797 editable items;
- `entdetail/`, `scen/`, `settings/`, `months/`, `recon/`, `notes/` and `src/` complete it.

Calculation:
- Weekly cash = her model lines + Σ visible items − base items.
- Item visibility comes from `itVis` (scen / hscen / gscen / lever / nxf).
- Group = Σ entities.

Separate engines cover EBITDA to cash (`ebEnt` / `ebData`), working capital (`wcData`), stock and cover (K ratios), the Nexxus tab, version comparison and the board Excel export.

Persistence: one-off loaders `ldN` write change packs into the live database whenever a writer opens the page. 25 packs have been applied (b…x). They do not reproduce the database exactly: 14 items differ from their pack and 11 items are in no pack.

## C. Findings register (deduplicated across workstreams)

| ID | Sev | Finding | Source | Impact (USD k) | Needs owner decision |
|---|---|---|---|---|---|
| F-01 | CRITICAL | Close-format bridge: "EBITDA Generation" = budget 20,731 in every case; case differences pushed into "Change in NWC" (−9,167 Base, −13,381 Down) | A-001 | presentation of the whole bridge | no |
| F-02 | CRITICAL | EBITDA tab uses budget COGS% on net collections, stock tab uses K on gross incl. 2026 AR → case EBITDA overstated 3,860 Base (TUT +1,747, SMO +1,270, Amazon ~350 each); Base group EBITDA 9,280 vs 6,472 consistent (FY26 6,606) | D-001 | EBITDA overstated ~3.9M; cash unaffected | no |
| F-03 | HIGH | Both bridges reconcile by construction ("Unreconciled" ≡ 0) | A-002 | detects nothing | no |
| F-04 | HIGH | Split parts with unknown line id fall to the section's first line: POs/HSBC bonds → "FXPC Repayment", D2C/B2B → "Amazon collections"; What-moves counts purchases as financing | A-003 | 4–6M gross per case misclassified | no |
| F-05 | HIGH | "Without sale" comparison runs with current case buttons (refi on → Downside 28,257 instead of 8,257) | A-004 | display | no |
| F-06 | HIGH | Upside Nexxus tab shows stale deal terms; "Apply" would rewrite proceeds | A-005, B-018 | risk of wrong proceeds | no |
| F-07 | HIGH | Refi (+25M/+20M) booked as exceptional; Shopify under "CH Capital Injection"; GoGlobal costs as Nexxus fees | A-006 | classification | no |
| F-08 | HIGH | Sweeps static (not recomputed per case/edit); entity balances negative with no funding: TUT −708 (21 Dec, all cases), HTL −524 / ILT −84 (Down); HTL sweeps out at −52; group <4M 7 wks Base off / 14 wks Down (low 2,496) | A-007, B-005, C-009 | funding need | yes (funding) |
| F-09 | HIGH | Sweep-cancel items built on an older model: ONC +414 (Down/Nexxus off), +389 (Nexxus on), BOB 122 sweep left | B-001, C-007 | entity ±414, group 0 | no |
| F-10 | HIGH | Board Excel writes values, drops "entities − group" check when it would fail (it fails today, A-009) | A-008 | control failure | no |
| F-11 | HIGH | Stock engine clamps negative stock to zero (ONC/BOB); K on 2026 AR understates stock 1.06M (A and D disagree on VAT basis of K — D: K calibrated on gross, keep) | A-010, D-006 | stock tab ~1M | no |
| F-12 | HIGH | 2027 assumption changes start before 8 Mar 2027 | B-003 | +1,811 Base/Up, +646 Down | yes |
| F-13 | HIGH | HTL Lite severance 775 visible in every case (HTL Lite memo only) | B-004 | −775 | yes |
| F-14 | HIGH | FX: budget and K at budget FX (1.3426 / 0.707), cash at 1.2935 / 0.6535 → ILT shows −497 vs budget (FX-consistent +37); stock COGS overstated 768 TUT / 889 ILT | D-002 | EBITDA bridge, stock cover | no |
| F-15 | HIGH | Unexplained Base EBITDA gaps > ±300k: TUT −1,477 (≈ −709 after K fix), SMO −870; ILT nets +37 but hides +2.1M revenue and +1.0M opex gaps | D-003 | up to ~2M | yes |
| F-16 | HIGH | Nexxus on: Upside ends 389 below Base (earlier completion stops ~1.9M pre-completion Amazon collections while POs still paid) | D-004 | −389 | yes (deal terms) |
| F-17 | HIGH | After completion ONC/BOB pay 2.4–3.3M POs for stock that goes to Nexxus + 0.6M Vouch, no price adjustment | D-005 | 2.4–3.9M | yes (LOI) |
| F-18 | HIGH* | First 13 weeks: Downside/Nexxus-off POs follow owner's Amazon file, ~1,117 above NetSuite placed POs (ONC 204, KGP 225, BOB 688) | B-002 | −1,117 | *owner said 15 Dec 14:34 "13w New POs leave as her file" → confirm |
| F-19 | MEDIUM | Cash on a non-Monday date or outside the horizon disappears silently (323.4 already lost) | C-001 | −323 | no |
| F-20 | MEDIUM | Item in a section not in the summary (e.g. "oth") or entity outside the 7 is dropped / breaks group = Σ entities | C-002, C-003 | guard | no |
| F-21 | MEDIUM | HSBC ID repayment ignores collection cuts entered as adjustments (−504 Base, −4,070 Down); TUT understated up to 194 (11 Jan) | C-004 | ≤194 timing | no |
| F-22 | MEDIUM | Group sections exceed entities by 3.03/wk from 31 May 27; Shopify consolidated line positive; group flows overstate 93.9 (closing right) | A-009, B-008, C-008 | display 94 | no |
| F-23 | MEDIUM | D&O timing item creates +100 HTL inflow in Down/Nexxus-off (other half before horizon) | B-006 | −100 | no |
| F-24 | MEDIUM | HTL corporation tax 328 possibly counted twice (unresolved since 14 Dec) | B-007 | −328 possible | yes |
| F-25 | MEDIUM | TUT Q1-2026 VAT arrears plan (1,076; 942 in 2027) deleted without trace | B-009 | up to −942 | yes |
| F-26 | MEDIUM | CH capital injection 5,000 on 14 Dec in every case, no note/source | B-010 | 5,000 traceability | yes (confirm) |
| F-27 | MEDIUM | `HERB` (Amazon-brands reference in EBITDA tab) = owner file v2, not v3 → reference overstated 387 (ONC 188 / KGP 137 / BOB 62) | D-007 | 387 in bridge | no |
| F-28 | MEDIUM | TUT stock piles up to 4.5–6.3 months cover; Downside purchase rule releases no stock; Amazon brands end Down with 6.5M stock | D-008 | 3.5–4.6M cash tied | yes |
| F-29 | MEDIUM | EBE27 legal-entity split not reconciled to budget file (TUT −1,620; ILT +1,153 on +1,875 revenue) | D-009 | bridge reference | yes |
| F-30 | MEDIUM | Packs do not reproduce the db (14 items differ, 11 in no pack); up to 9 layers stacked on ONC/KGP/BOB lines | B-015, B-016 | traceability | no |
| F-31 | MEDIUM | Loaders write to the live db when a writer opens the page; optimistic saves without rollback; case excursions mutate global state | A-016–A-018 | integrity risk | no |
| F-32 | MEDIUM | Other: TUT VAT 1/6 heuristic (A-011), CT by label regex (A-012), Shopify static D2C (A-014), mixed FX (A-015, B-011/12), aggregation by week start (A-021, C-010), unexplained "Other" lines incl. SMO purchases +360 (A-023, B-017), version comparison under today's rules (A-029), tax signs (B-013), GoGlobal costs only (D-010), VAT/GST vs output tax (D-011), >20% moves vs 2026 (D-012), bridge labels (D-013) | various | see reports | partly |
| F-33 | LOW | Week labels wrong 52/55, Nexxus KGP cash row zeros, default minimums, dead code/data, junk test item, facility money owed at Dec 27 not shown (805–2,099), KGP Flexport draw swept before share sale (50) | A-019/20/26/27/30, B-014/19–25, C-005/06/10/11, D-014–16 | small | partly |

Counts per workstream (before deduplication): A 1 C / 8 H / 15 M / 6 L; B 0 / 5 / 11 / 9; C 0 / 2 / 5 / 4; D 1 / 4 / 8 / 3.

## D. Reconciliation results
- Weekly, monthly, annual, entity and group cash: app = independent engine within tolerance (1.0) in all cases and button combinations (C §2–3).
- Intercompany nets to zero at group level every week; no sweep takes an entity below its minimum. Minimums are breached by the forecast itself (F-08).
- EBITDA to cash: does not reconcile independently. The app's bridges are tautological (F-01 to F-03). D's independent rebuild leaves the gaps in F-14 and F-15.
- Stock: identity not closed. Opening stock is only partly mapped to entities; the K ratios have issues (F-02, F-11, F-14, F-28).
- Financing: principal and interest are separated, but financing sits in the wrong section (F-07). Facility balances still owed at Dec 27 are not shown (F-33).
- Amazon brands, Downside vs owner file v3 (separate check, 15 Dec): the model equals her file line by line. Extras (USD k): Tutti EU/US +490, 3PL −760, Flexport Capital −365, entity opex −1,032 (BOB Vouch −679), interest −111, VAT refunds +1,563. The model is 10,680 against her 10,895.

## E. Independent engine comparison
Dec 27 group closing: Base off 11,972 / Upside off 12,662 / Base on 10,208 / Upside on 9,820 / Downside 8,257, identical in app and engine. Largest differences: 0.64 group, 0.10 entity (rounding). The engine takes her model lines and item amounts as given, so it confirms the arithmetic, not the inputs. Those were tested by B and D.

## F. Prioritised remediation plan (nothing applied; each needs Joanna's OK)
1. **EBITDA-to-cash rebuild, no cash change.**
   - One cost-of-sales basis, FX-consistent: F-02, F-11, F-14.
   - Case EBITDA in both bridges, with a real independent "Unreconciled" (cash engine vs bridge): F-01, F-03.
   - HERB from the v3 file: F-27.
   - Correct bridge labels.
2. **Classification and controls, no cash change.**
   - Consolidated-line mapping: F-04.
   - Financing section: F-07.
   - "Without sale" button isolation: F-05.
   - Nexxus tab stale terms: F-06.
   - Board Excel formulas and check row: F-10.
   - Silent-drop guards for off-Monday dates, unknown sections and unknown entities, with a warning on screen: F-19, F-20.
   - Group section gap: F-22.
3. **Cash fixes that are errors.**
   - Rebuild the sweep-cancel items: F-09.
   - D&O +100: F-23.
   - HSBC ID repayment rule: F-21.
   - Sweeps computed per case in the engine and recomputed after every edit, never below minimum: F-08.
4. **Owner decisions.**
   - Funding for TUT −708 (Jan) and HTL/ILT in the Downside.
   - HTL Lite severance 775: F-13.
   - 2027 changes before 8 Mar: F-12.
   - First-13-week POs, her file vs NetSuite: F-18.
   - HTL corporation tax 328: F-24.
   - TUT VAT arrears 942: F-25.
   - CH 5,000 source: F-26.
   - Stock cover rule per case, TUT build-up: F-28.
   - Nexxus terms (stock and POs after completion, Upside vs Base): F-16, F-17.
   - EBE27 legal-entity split: F-29.
   - Base EBITDA gaps: F-15.
5. **Process.**
   - Replace the stacked packs with rules rebuilt each week from inputs: F-30.
   - Remove the self-firing loaders: F-31.
   - Run this suite (B checks, C engine and identities, D bridge) on every change, as a regression against the last approved version (protocol §16–17).

## G. Conclusion
**NOT APPROVED.** The cash arithmetic is proven by independent reconstruction. The EBITDA-to-cash methodology is not, and several inputs break the owner's rules. Once items 1–3 are fixed and items 4 are decided, the full suite should be rerun for an APPROVED WITH CONDITIONS review.
