# Heroes cashflow – model as code (started 15 Dec 2026)

Snapshot of everything behind the live dashboard (v189 + pending Shopify fix), moved out of temporary folders.

- data/wk51_live_db/  : the dashboard database as loaded (weeks, items, entdetail, scen, settings...). Source of truth for WK51.
- page/               : dashboard HTML (live v189, and pending Shopify-fix version).
- packs/              : every load_w51*.json change pack applied to the live db, in order (b..x).
- scripts/<folder>/   : all scripts used to build each change (folder = original scratch folder, e.g. q20 = Downside purchase cap).
- inputs/             : Joanna's Amazon brands files (up20 v1, up21 v2, up22 v3), budget (ebe).

Plan:
1. Engine: run the page calculation headless on data/ → per-entity weekly cash per case (reproduce dashboard to the cent).
2. Rules: rewrite each stacked adjustment pack as one rule function rebuilt from inputs every week.
3. Tests before any publish: no double counting, cash vs budget EBITDA bridge, first 13 weeks = placed POs, minimums, sweeps.
4. Generate dashboard data + board Excel from the same run.

## Run
cd /tmp/stk/sc && OUT=<dir> NODE_PATH=$(npm root -g) node engine/run_cases.js data/wk51_live_db engine/page_with_hooks.html
Baseline (baseline/wk51_v189) Dec27 group: Base off 11,973 / Up off 12,662 / Base on 10,209 / Up on 9,820 / Down 8,258 = live dashboard v189.

## Dashboard (artifact)
Live dashboard: https://claude.ai/artifact/4AAcbVYEHsxtyaN2hrV3BQ (slug 199308d9-30ab-4b5a-b51c-3319e0a7b1d3, title "Heroes Cash Flow", shared public).
To update it a session needs the claude-artifacts tools (publish_files / db_write). Every publish: shared_live "public", artifact_title "Heroes Cash Flow", base_version = live version. NEVER publish without Joanna's explicit OK.
