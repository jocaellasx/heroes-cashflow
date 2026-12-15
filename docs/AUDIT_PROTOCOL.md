# Heroes Group – Master Audit Protocol, Cash Flow Application (v2.0, Dec 2026)

Given by Joanna on 15 Dec 2026. Applies whenever the application is created, modified, extended, updated, reviewed or delivered. This is a faithful condensed copy; the original text is in the project thread.

## 1. Objective and principles
- The objective is to try to PROVE THE MODEL WRONG, not that it works. Exhaustive, independent, adversarial, reproducible, documented.
- Never accept correctness because it loads, runs, reconciles, looks plausible, displays well, or agrees with a calculation using the same logic.
- Classify findings: mathematical; programming/implementation; financial accounting; treasury/cash methodology; business logic; data integrity; scenario/simulation; UI/interaction; model limitation; assumption requiring confirmation.
- Never change assumptions, decisions, policies or methodology without explicit authorisation. Never silently correct: identify, explain impact, propose.

## 2. Architecture
HTML + JavaScript + JSON (not Excel). Cover index.html, all JS calculation functions, embedded rules, historical/forecast JSON, scenario inputs, editable items, financing/exceptional items, entity and consolidation calcs, controls, persistence, versions and reconciliation. Build a full dependency map; for each important output: source, transformations, function, dependencies, scenario sensitivity, presentation.

## 3. Preserve the original
Immutable copy, all JSON preserved, SHA-256 per file, version + audit date, differences vs audited version, never overwrite. Reproducible with same files/inputs/settings. Every modification gets its own version id and trail.

## 4. Code and structural audit
4.1 Code integrity: undefined vars/functions, scope, arguments, indexing, missing elements, object refs, async/race, state, shared-data mutation, defaults, fallbacks, unhandled/silenced errors, duplicate/conflicting definitions, dead code, unused calcs, unintended dependencies.
4.2 Calculation integrity: signs, units, scaling, dates, weekly→monthly→annual aggregation, opening/closing, cumulative, missing values, rounding, inconsistent formulas between entities, scenario switching, stale inputs, results not updating after edits.
4.3 Application integrity: test every button/selector/switch/field; changes flow to all dependents, are saved, survive reload, don't corrupt other scenarios, entity filters reset correctly, horizon change consistent.

## 5. Data integrity
Inspect every JSON independently: records, entities, categories, items, dates, weekly amounts, scenario inputs, actuals, forecasts, financing, exceptionals, opening balances, previous versions. Check duplicates, missing records/IDs/entities, invalid dates, wrong weeks, signs, currency, units, missing/unexplained zeros, unintended negatives, payments outside horizon, multi-category data, source vs application differences.

## 6. Direct cash flow engine
Weekly direct cash flow = primary engine (bank movements, not EBITDA). Reconstruct independently: opening + receipts − suppliers − payroll − opex − tax ± financing ± exceptionals ± other = closing, every week and entity. Verify opening = previous closing (unless documented bank reconciliation), every movement once, right week, entity balances, group consolidation, sweeps, minimum cash monitoring, restricted cash, nothing omitted. Rebuild group cash from transactions independently of the app.

## 7. Entity and group consolidation
TUT, ILT, SMO, ONC, KGP, BOB, HTL (+ any other). Opening/movements/closing per entity, IC transfers, sweeps, funding, minimums, group cash, disposed entities, restricted cash. IC transfers must net to zero at group level. Group = sum of relevant entity balances.

## 8. EBITDA to cash (critical)
8.1 EBITDA source/calc per entity (budget, actual, revenue, COGS, logistics, marketing, overheads, central, adjustments, monthly, FY, group); hardcoded/estimated figures; no omission/double count.
8.2 Sales variance: revenue changes, margins, COGS ratios, entity/scenario specifics; correct contribution margin per business.
8.3 Cost variance: fulfilment, logistics, marketing, 3PL, payroll, overheads, central, HTL Lite, restructuring; duplicate deductions.
8.4 Working capital (highest risk): inventory, supplier payments, AP, accruals, prepayments, receipts, AR, VAT, GST, import VAT, other. Distinguish accounting WC vs direct cash vs timing vs WC embedded elsewhere. No residual WC unless justified. Reconcile purchases/supplier payments/COGS. No omission or double count.
8.5 Corporation tax vs VAT/GST/import VAT; jurisdictions; entity assumptions per scenario.
8.6 Every exceptional item: in reported EBITDA? adjusted EBITDA? direct cash flow? accrued? paid when? in the bridge? consistent between periods? No double counting.
8.7 Nexxus/M&A: consideration, instalments, completion, holdbacks, deal costs, cash left in disposed entities, post-completion treatment, removal of future op cash flows, historical balances. Not EBITDA / operating cash. No accidental elimination or duplication.
8.8 Financing: HSBC, Flexport, Shopify, loan bonds, ID, refi, injections, drawdowns, repayments, interest. Principal vs interest; financing never in EBITDA/op cash.

## 9. Stock engine
Opening + purchases − COGS (± disposals, write-offs) = closing, by entity and group; coverage on the correct future COGS period; minimums/constraints; cost ratios (hardcoded?); consistency when sales/COGS/disposal change.

## 10. Scenario engine
Base, Upside, Downside, Nexxus sale/no-sale, Refinance, Shopify, GoGlobal, Flexport, HSBC, every switch. Per scenario: changed inputs, affected calcs, unaffected inputs unchanged, no contamination, independent group and entity cash, lowest point, weeks below minimum, closing, bridge. Test switch combinations; entities leave on completion; dates of proceeds/costs/operating changes consistent.

## 11. Independent engine (Python)
Independent reconstruction from the original JSON, not a line-by-line translation: weekly entity and group cash, monthly, annual, EBITDA, WC, stock, tax, exceptionals, financing, M&A, closing, sensitivities, bridge. Tolerances set BEFORE testing; never widen to pass.

## 12. Invariants (all entities, periods, scenarios)
Opening + net = closing; prev closing = next opening; entity movements = closing − opening; external movements = group net after IC elimination; stock identity; debt identity; EBITDA + adjustments = op cash; CFO+CFI+CFF+FX = Δcash; monthly = Σ weekly; annual = Σ monthly; every bridge reconciles.

## 13. Adversarial / stress tests
A ordinary; B extreme (zero revenue/costs, negative EBITDA, very high, no receipts/payments/purchases, zero/negative opening cash, no financing, full repayment); C boundaries (first/last week, month start/end, year-end, leap years, completion and drawdown dates, payments outside horizon, switch changes); D combined; E randomised with fixed seed (record seed, distribution, ranges, count, failures, reproduction). Count justified by coverage.

## 14. Property tests
Monotonicity, continuity, sign consistency, sensitivity (more receipts never less cash; more payments never more cash; removing a facility removes its proceeds; disposal removes only the right flows...). Document expected exceptions.

## 15. Version comparison
Previous vs actual opening, previous vs updated movements, actual vs forecast, input changes, entity/group/lowest point/EBITDA/WC changes; identical periods; horizon changes create no false variances; every "Other"/"Rounding"/"Unreconciled" line investigated.

## 16. Permanent control framework
Each version runs: structural, data, code, weekly cash, entity, consolidation, EBITDA-to-cash, WC, inventory, financing, scenario, version comparison, UI tests. Each test: ID, description, expected, actual, tolerance, pass/fail, severity, source function/file, failure explanation. Severity: CRITICAL (wrong cash/EBITDA/financing/consolidation/material), HIGH (material methodology/data/scenario), MEDIUM (limited calc/classification/UI), LOW (cosmetic/docs/usability).

## 17. Regression
Every modification: full suite, compare with previous approved version, changed calcs/outputs, new errors, reappeared errors, side effects; preserve previous approved version. Approval needs the complete suite, not just the modified area.

## 18. UI
Displayed values = engine; currency/units/dates/labels/negatives/zeros/missing/rounding/charts/tables/tooltips/exceptions/min-cash warnings/actual vs forecast. Never show a precise number built on an undocumented estimate or incomplete calc.

## 19. Report
A executive summary (conclusion, critical, high, financial impact, not fully audited areas); B architecture; C findings (ID, severity, description, function/data, evidence, expected, actual, impact, correction); D reconciliations (weekly/monthly/annual/entity/group/bridge/WC/stock/financing/scenarios); E independent engine comparison; F outstanding issues; G conclusion APPROVED / APPROVED WITH CONDITIONS / NOT APPROVED (never approve with an unexplained critical).

## 20. Correcting
Audit and correction separate. First identify, explain, quantify, propose, side effects. Only with authorisation: preserve previous, smallest change, rerun affected tests, full regression, verify outputs, document, new version, keep evidence. Never sacrifice correctness for presentation or apparent reconciliation.

## 21. First execution
No modifications. Deliver: architecture map; inventory of files/JSON; calculation engines; mapping of direct cash flow, EBITDA-to-cash, WC, stock, scenario engines; hardcoded assumptions; heuristics and fallbacks; double-counting risks; reconciliation weaknesses; independent reconstruction; findings by severity; prioritised remediation plan. Test actual calculations on the data, establish whether results are correct.

Final principle: a calculation that balances is not necessarily correct; an independent reconstruction using the same wrong assumptions is not independent validation. Prove it, or say exactly why it cannot yet be trusted.
