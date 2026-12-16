#!/usr/bin/env python3
"""Workstream C - tests: app vs independent engine, identities (s12), properties (s14), stress/boundaries (s13).

Run:  python3 -I tests.py            (needs node + playwright via NODE_PATH=$(npm root -g) for the app runs)
Writes results.json next to this file.  Never writes to the db or to the page.
"""
import json, os, sys, random, subprocess, copy, datetime as dt, hashlib, math
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import engine as G
G.AUTO_SW = False  # frozen v189 page has no dashboard-computed sweeps

DB = os.path.join(HERE, "..", "frozen_v189", "db")
TMP = "/tmp/audC"
PAGE = os.path.join(TMP, "page_v189_hooksC.html")
BASELINE = os.path.join(HERE, "..", "..", "baseline", "wk51_v189")

# ---------------------------------------------------------------- tolerances: fixed BEFORE any test was run
TOL = {
    "flow": 1.0,          # USD'000 per entity x week x category flow, app vs engine
    "bal": 1.0,           # USD'000 per closing balance (entity or group), app vs engine
    "identity": 0.05,     # USD'000 per week for arithmetic identities (data are stored at 3 decimals)
    "prop_engine": 0.01,  # USD'000 for property / stress tests evaluated inside the engine (exact arithmetic)
    "prop_app": 1.0,      # USD'000 for property / stress spot checks evaluated through the app
}
SEED = 20261215
N_RANDOM_PROP = 200      # random single-item receipts and payments (100 each)
N_RANDOM_COMBO = 300     # random combined perturbations (1-8 items each)
N_APP_SPOT = 12          # of the combined perturbations, how many are replayed through the app

CASE_APP = {"Base_NexxusOff": ("sale", {}), "Upside_NexxusOff": ("upside", {}), "Base_NexxusOn": ("sale", {"nexxus": True}),
            "Upside_NexxusOn": ("upside", {"nexxus": True}), "Downside": ("harvest", {})}
LEVERS = ["refi", "shopify", "goglobal", "flexport", "hsbc"]

D = G.load_db(DB)
W = D["weeks"]
N = len(W)
WI = {w: i for i, w in enumerate(W)}
CASEMAP = {c["name"]: c for c in G.CASES}
MINS = {e: (250 if e == "SMO" else float(D["settings"].get("entityMin") or 0)) for e in G.ENTS}
GMIN = float(D["settings"].get("minCash") or 0)

results = {"meta": {}, "tolerances": TOL, "seed": SEED, "comparison": {}, "identities": {}, "properties": {},
           "stress": {}, "findings_auto": []}


def case_with(name, **lev):
    c = copy.deepcopy(CASEMAP[name]); c["lev"].update(lev); c["name"] = name + "".join("+" + k for k in lev if lev[k])
    return c


def mk_item(iid, e, sec, pay, kind="adj"):
    return {"id": iid, "week": G.CUR, "kind": kind, "e": e, "sec": sec, "line": "cX", "nline": "Audit C test line", "label": "AUDIT-C " + iid, "pay": pay}


# ---------------------------------------------------------------- app runner
APP_RUNS = []          # list of dicts sent to app_run.js
ENG_EQ = {}            # run name -> (case dict, build kwargs) for the engine equivalent


def app_job(name, case_name, lev=None, add=None, drop=None, zero_open=False, fresh=False, ebe=False, eng=True):
    s, l0 = CASE_APP[case_name]
    lv = dict(l0); lv.update(lev or {})
    R = {"name": name, "scenario": s, "lev": lv, "fresh": fresh, "ebe": ebe}
    if add: R["add"] = add
    if drop: R["drop"] = drop
    kw = {"extra_items": add or [], "drop_ids": drop or []}
    if zero_open:
        ob = D["week"]["openingBank"]
        R["weekPatch"] = {"entities": {e: {"eopShift": -ob[e]} for e in ob}}
        kw["opening_override"] = {e: 0.0 for e in G.ENTS}
    APP_RUNS.append(R)
    if eng:
        c = copy.deepcopy(CASEMAP[case_name]); c["lev"].update({k: v for k, v in (lev or {}).items() if k != "nexxus"})
        ENG_EQ[name] = (c, kw)


def run_app():
    os.makedirs(TMP, exist_ok=True)
    if not os.path.exists(PAGE):
        build_page()
    jobs = os.path.join(TMP, "jobs_c.json"); out = os.path.join(TMP, "app_c.json")
    with open(jobs, "w") as f:
        json.dump({"db": os.path.abspath(DB), "page": PAGE, "runs": APP_RUNS}, f)
    env = dict(os.environ)
    env["NODE_PATH"] = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()
    subprocess.run(["node", os.path.join(HERE, "app_run.js"), jobs, out], check=True, env=env, cwd=TMP)
    with open(out) as f:
        return json.load(f)


def build_page():
    """frozen v189 + the read-only __cfX hook (as audit/A_tests/build_hooks_page.py) + a read-only __cfRawC hook
    (returns C(doc) totals unrounded, elPays and idfSched; it calls existing functions and changes nothing)."""
    s = open(os.path.join(HERE, "..", "frozen_v189", "index.html")).read()
    h = open(os.path.join(HERE, "..", "..", "engine", "page_with_hooks.html")).read()
    i = h.index("window.__cfX="); j = h.index("window.__cfTest=", i); k = s.index("window.__cfTest=")
    hook = ("window.__cfRawC=id=>{const d=St.weeks.find(w=>w.id===id);const X=C(d);const o={weeks:d.weeks,g_eop:X.fc.eop,g_bop:X.fc.bop,g_net:X.fc.net,sec:{},ent:{},cats:{},vis:St.items.filter(i=>i.week===d.id).map(i=>i.id)};\n"
            " for(const s of X.fc.sections)o.sec[s.id]=s.total;for(const [e,en] of Object.entries(X.fc.entities||{}))o.ent[e]={bop:en.bop,eop:en.eop,flow:en.flow};for(const [e,x] of Object.entries(X.ed||{}))o.cats[e]=x.cats;\n"
            " const ep=elPays(d);o.elpays=ep?Object.fromEntries([...ep.entries()]):{};const sc=new Map();for(const it of St.items)if(it.mode===\"idf\"){const S=idfSched(d,it.id);if(S)sc.set(it.id,S.map(x=>({w:x.w,draw:x.draw,repay:x.repay,close:x.close,cash:x.cash})))}o.idf=Object.fromEntries([...sc.entries()]);return o};\n")
    with open(PAGE, "w") as f:
        f.write(s[:k] + h[i:j] + hook + s[k:])


# ---------------------------------------------------------------- helpers
def eng(case, **kw):
    return G.run_case(D, case, **kw)


def maxabs(a):
    return max((abs(x) for x in a), default=0.0)


FIND = []


def finding(fid, sev, cat, title, evidence, expected, actual, impact, fix, ref=None):
    FIND.append({"id": fid, "severity": sev, "category": cat, "title": title, "evidence": evidence, "expected": expected,
                 "actual": actual, "impact_usd_k": impact, "fix": fix, "related": ref})


def compare(app_raw, R, label):
    """app (C() output) vs engine, closings and category flows."""
    out = {"entity_closing_exceed": [], "flow_exceed": [], "group_exceed": []}
    md = {"entity_closing": 0.0, "flow": 0.0, "group": 0.0}
    for e in G.ENTS:
        a = app_raw["ent"][e]["eop"]; b = R["entities"][e]["closing"]
        for i in range(N):
            d = b[i] - a[i]; md["entity_closing"] = max(md["entity_closing"], abs(d))
            if abs(d) > TOL["bal"]:
                out["entity_closing_exceed"].append([e, W[i], round(a[i], 3), round(b[i], 3), round(d, 3)])
        cats = set(app_raw["cats"][e]) | set(R["entities"][e]["cats"])
        for c in cats:
            x = app_raw["cats"][e].get(c) or [0] * N; y = R["entities"][e]["cats"].get(c) or [0] * N
            for i in range(N):
                d = y[i] - x[i]; md["flow"] = max(md["flow"], abs(d))
                if abs(d) > TOL["flow"]:
                    out["flow_exceed"].append([e, c, W[i], round(x[i], 3), round(y[i], 3), round(d, 3)])
    for i in range(N):
        d = R["group"]["closing"][i] - app_raw["g_eop"][i]; md["group"] = max(md["group"], abs(d))
        if abs(d) > TOL["bal"]:
            out["group_exceed"].append([W[i], round(app_raw["g_eop"][i], 3), round(R["group"]["closing"][i], 3), round(d, 3)])
    out["max_abs_diff"] = {k: round(v, 4) for k, v in md.items()}
    out["n_exceed"] = sum(len(out[k]) for k in ("entity_closing_exceed", "flow_exceed", "group_exceed"))
    for k in ("entity_closing_exceed", "flow_exceed", "group_exceed"):
        out[k] = out[k][:40]
    return out


# ================================================================= 0. build all app jobs
for cn in CASEMAP:
    app_job("clean|" + cn, cn, fresh=True, ebe=True)
# lever matrix, sequential on ONE page (also the contamination test)
APP_RUNS.append({"name": "__seq_start", "scenario": "sale", "lev": {}, "fresh": True}); ENG_EQ["__seq_start"] = (CASEMAP["Base_NexxusOff"], {})
for cn in CASEMAP:
    for L in LEVERS:
        app_job("lever|%s|%s" % (cn, L), cn, lev={L: True})
    app_job("lever|%s|ALL" % cn, cn, lev={L: True for L in LEVERS})
for cn in CASEMAP:     # the same five clean cases again, at the end of the sequence, without a fresh page
    app_job("seq|" + cn, cn)
# model-only (all items removed) - checks the model roll + no-sale deltas without any item
ALL_IDS = [i["id"] for i in D["items"]]
for cn in ("Base_NexxusOff", "Base_NexxusOn", "Downside"):
    app_job("noitems|" + cn, cn, drop=ALL_IDS, fresh=True)
# stress through the app
app_job("zeroopen|Base_NexxusOn", "Base_NexxusOn", zero_open=True, fresh=True)
app_job("zeroopen|Downside", "Downside", zero_open=True, fresh=True)
FIRST, LAST = W[0], W[-1]
app_job("pay_first|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-first", "SMO", "opex", {FIRST: -777.0})], fresh=True)
app_job("pay_last|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-last", "SMO", "opex", {LAST: -777.0})], fresh=True)
OUTSIDE = {"2028-01-03": -999.0, "2026-12-07": -555.0, "2027-12-31": -333.0, "2027-03-02": -111.0}
app_job("pay_outside|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-out", "ILT", "opex", OUTSIDE)], fresh=True)
# receipts / payments through the app (property spot checks)
app_job("rcpt|Downside|ONC", "Downside", add=[mk_item("c-rc", "ONC", "cobros", {"2027-03-01": 500.0})], fresh=True)
app_job("pmt|Base_NexxusOn|HTL", "Base_NexxusOn", add=[mk_item("c-pm", "HTL", "opex", {"2027-06-07": -1234.5})], fresh=True)
# zero receipts for TUT and for SMO (negating item on the case's cobros, typed as an ordinary adjustment)
_tmp_base = eng(CASEMAP["Base_NexxusOff"])
for e in ("TUT", "SMO"):
    neg = {W[i]: -round(_tmp_base["entities"][e]["cats"].get("cobros", [0] * N)[i], 3) for i in range(N)}
    app_job("zerorcpt|Base_NexxusOff|" + e, "Base_NexxusOff", add=[mk_item("c-zr-" + e, e, "cobros", neg)], fresh=True)
# removing financing items
app_job("drop_CHinj|Base_NexxusOff", "Base_NexxusOff", drop=["fund-mxelt0lcx3j0-w51"], fresh=True)
app_job("drop_idf|Base_NexxusOff", "Base_NexxusOff", drop=["adj-tut-hsbc-id-repay-w51"], fresh=True)
# receipt on a financed (HSBC ID) TUT line through a typed week (eline man)
IDF = next(i for i in D["items"] if i.get("mode") == "idf")
_fl = IDF["idf"]["lines"][1]   # Argos
_E0 = _tmp_base["_res"]["lines"]
_k = G._find_line(_E0, "TUT", "cobros", _fl)
_wk = "2027-01-04"
_mv = _E0["TUT"]["lines"]["cobros"][_k]["v"][WI[_wk]]
_eff0, _ld0, _ = G.eline_effects(D, CASEMAP["Base_NexxusOff"], _E0, [i for i in D["items"] if i["id"] in set(_tmp_base["visible"])], W)
_mv += (_ld0.get(("TUT", "cobros", _k)) or [0.0] * N)[WI[_wk]]   # current effective value of the line (model + existing assumptions)
IDF_MAN = {"id": "c-idf-man", "week": G.CUR, "kind": "adj", "e": "TUT", "sec": "cobros", "line": "eadj", "eline": {"cat": "cobros", "idx": _k, "label": _fl["label"]},
           "mode": "man", "w": _wk, "val": round(_mv + 300.0, 3), "label": "AUDIT-C typed +300 on a financed line", "pay": {}}
app_job("idfline|Base_NexxusOff", "Base_NexxusOff", add=[IDF_MAN], fresh=True)
# same +300 as an ordinary split-free adjustment on cobros (should it repay the facility too?)
app_job("idfplain|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-idf-plain", "TUT", "cobros", {_wk: 300.0})], fresh=True)

# input-validation boundaries: a section that is not in the forecast, an entity outside the list, an ic leg to an unknown entity
app_job("badsec_oth|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-oth", "SMO", "oth", {"2027-02-01": -500.0})], fresh=True)
app_job("newentity|Base_NexxusOff", "Base_NexxusOff", add=[mk_item("c-new", "NEWCO", "opex", {"2027-02-01": -500.0})], fresh=True)
app_job("icunknown|Base_NexxusOff", "Base_NexxusOff", add=[{"id": "c-icx", "week": G.CUR, "kind": "ic", "e": "HTL", "from": "XYZ", "to": "HTL", "label": "AUDIT-C ic from unknown", "pay": {"2027-02-01": 500.0}}], fresh=True)

# random combined perturbations (engine), some replayed through the app
rng = random.Random(SEED)
SECS = ["cobros", "pos", "mkt", "log", "opex", "int", "tax"]
COMBOS = []
for k in range(N_RANDOM_COMBO):
    cn = rng.choice(list(CASEMAP))
    its = []
    for j in range(rng.randint(1, 8)):
        e = rng.choice(G.ENTS); sec = rng.choice(SECS); i = rng.randrange(N)
        amt = round(rng.uniform(-3000, 3000), 3)
        its.append(mk_item("c-rnd-%d-%d" % (k, j), e, sec, {W[i]: amt}))
    COMBOS.append((cn, its))
for k in range(N_APP_SPOT):
    cn, its = COMBOS[k]
    app_job("rnd|%d|%s" % (k, cn), cn, add=its, fresh=(k == 0))

# ================================================================= 1. run the app
A = run_app()
app_errs = {k: v["errs"] for k, v in A.items() if v.get("errs")}
results["meta"] = {
    "db": os.path.abspath(DB), "page": PAGE, "page_sha256": hashlib.sha256(open(PAGE, "rb").read()).hexdigest(),
    "frozen_index_sha256": hashlib.sha256(open(os.path.join(HERE, "..", "frozen_v189", "index.html"), "rb").read()).hexdigest(),
    "weeks": [W[0], W[-1], N], "app_runs": len(APP_RUNS), "app_page_errors": app_errs,
    "semantics_from_js": G.SEMANTICS_FROM_JS,
}

# ================================================================= 2. comparison app vs engine
ENGR = {cn: eng(CASEMAP[cn]) for cn in CASEMAP}
cmp = {}
for name, (c, kw) in ENG_EQ.items():
    if name not in A:
        continue
    R = eng(c, **kw)
    cmp[name] = compare(A[name]["raw"], R, name)
    if name.startswith("clean|") or name.startswith("lever|") or name.startswith("noitems|"):
        cmp[name]["visible_app_not_engine"] = sorted(set(A[name]["raw"]["vis"]) - set(R["visible"]) - {i["id"] for i in D["items"] if i["kind"] == "memo"})
        cmp[name]["visible_engine_not_app"] = sorted(set(R["visible"]) - set(A[name]["raw"]["vis"]))
results["comparison"]["runs"] = cmp
results["comparison"]["summary"] = {k: {"max": v["max_abs_diff"], "n_exceed": v["n_exceed"]} for k, v in cmp.items()}
# per-section summary for the five clean cases
sec_sum = {}
for cn in CASEMAP:
    a = A["clean|" + cn]["raw"]; R = ENGR[cn]; s = {}
    for e in G.ENTS:
        for c in set(a["cats"][e]) | set(R["entities"][e]["cats"]):
            x = a["cats"][e].get(c) or [0] * N; y = R["entities"][e]["cats"].get(c) or [0] * N
            s.setdefault(c, 0.0); s[c] = max(s[c], maxabs([y[i] - x[i] for i in range(N)]))
    sec_sum[cn] = {k: round(v, 4) for k, v in s.items()}
results["comparison"]["max_abs_diff_by_section"] = sec_sum
# eline items: engine effect vs the app's elPays, per item and week
elc = {}
for cn in CASEMAP:
    ap = A["clean|" + cn]["raw"]["elpays"]; en = ENGR[cn]["_res"]["eline"]; worst = 0.0; nb = 0
    for iid in set(ap) | set(en):
        if any(i["id"] == iid and i.get("mode") == "idf" for i in D["items"]):
            continue
        x = ap.get(iid) or {}; y = en.get(iid) or {}
        for w in set(x) | set(y):
            d = abs(float(x.get(w, 0)) - float(y.get(w, 0))); worst = max(worst, d); nb += d > TOL["flow"]
    elc[cn] = {"items_app": len(ap), "items_engine": len(en), "max_abs_diff": round(worst, 4), "n_exceed": nb,
               "items_with_no_effect": sorted(k for k, v in en.items() if not v)}
results["comparison"]["eline_items_vs_app_elPays"] = elc
results["comparison"]["eline_unmatched_lines"] = {cn: ENGR[cn]["eline_unmatched"] for cn in CASEMAP}
# the stored baseline (produced with engine/page_with_hooks.html = v189 + pending Shopify fix)
bl = {}
for cn in CASEMAP:
    p = os.path.join(BASELINE, "case_%s.json" % cn)
    if not os.path.exists(p):
        continue
    b = json.load(open(p))["weekly"]
    R = ENGR[cn]
    gd = maxabs([R["group"]["closing"][i] - b["group_closing"][i] for i in range(N)])
    ed = {e: round(maxabs([R["entities"][e]["closing"][i] - b["entities"][e]["closing"][i] for i in range(N)]), 3) for e in G.ENTS}
    blk = {}
    for e in G.ENTS:
        for c, v in b["entities"][e]["blocks"].items():
            y = R["entities"][e]["cats"].get(c) or [0] * N
            blk[e + "|" + c] = round(maxabs([y[i] - v[i] for i in range(N)]), 3)
    bl[cn] = {"group_max": round(gd, 3), "entity_max": ed, "block_max_over_0.1_rounding": {k: v for k, v in blk.items() if v > 0.06}}
results["comparison"]["vs_baseline_wk51_v189"] = bl
# app group closing vs sum of its own entity closings
gvs = {}
for cn in CASEMAP:
    a = A["clean|" + cn]["raw"]
    d = [a["g_eop"][i] - sum(a["ent"][e]["eop"][i] for e in G.ENTS) for i in range(N)]
    gvs[cn] = {"max": round(maxabs(d), 3), "week": W[max(range(N), key=lambda i: abs(d[i]))]}
results["comparison"]["app_group_minus_sum_entities"] = gvs
# the ebEnt FY27 start/end (Summary bridge) vs engine
ebc = {}
cols = ["TUT", "ILT", "SMO", "ONC", "KGP", "BOB", "HTL", "GROUP"]
i0 = next(i for i, w in enumerate(W) if w >= "2027-01-01"); i1 = max(i for i, w in enumerate(W) if w <= "2027-12-31")
for cn in CASEMAP:
    E = A["clean|" + cn]["ebe"]; rows = {r["k"]: r["v"] for r in E["rows"]}
    R = ENGR[cn]; d = {}
    for j, e in enumerate(cols):
        o = R["group"] if e == "GROUP" else R["entities"][e]
        d[e] = {"start_app": round(rows["start"][j], 1), "start_eng": round(o["opening"][i0], 1), "end_app": round(rows["end"][j], 1),
                "end_eng": round(o["closing"][i1], 1), "calc_app": round(rows["calc"][j], 1)}
        d[e]["ok"] = abs(d[e]["start_app"] - d[e]["start_eng"]) <= TOL["bal"] and abs(d[e]["end_app"] - d[e]["end_eng"]) <= TOL["bal"]
    ebc[cn] = d
results["comparison"]["ebitda_bridge_start_end_vs_engine"] = ebc

# ================================================================= 3. identities
ID = {}
for cn, R in ENGR.items():
    a = A["clean|" + cn]["raw"]; t = {}
    # I1 opening = previous closing (app, entity and group); reset detection
    br = []
    for e in G.ENTS:
        for i in range(1, N):
            d = a["ent"][e]["bop"][i] - a["ent"][e]["eop"][i - 1]
            if abs(d) > TOL["identity"]:
                br.append([e, W[i], round(d, 3)])
    for i in range(1, N):
        d = a["g_bop"][i] - a["g_eop"][i - 1]
        if abs(d) > TOL["identity"]:
            br.append(["GROUP", W[i], round(d, 3)])
    t["I1_opening_eq_prev_closing_app"] = {"breaks": br, "pass": not br}
    ob = D["week"]["openingBank"]
    t["I1b_first_opening_eq_bank_11Dec"] = {"bank_date": D["week"].get("openingBankDate"),
                                           "diff": {e: round(a["ent"][e]["bop"][0] - ob[e], 3) for e in G.ENTS},
                                           "group_app": round(a["g_bop"][0], 3), "group_bank": round(sum(ob.values()), 3),
                                           "pass": all(abs(a["ent"][e]["bop"][0] - ob[e]) <= TOL["identity"] for e in G.ENTS)}
    # I2 sum of flows = closing - opening (app entity categories; app group net)
    br = []
    for e in G.ENTS:
        for i in range(N):
            d = (a["ent"][e]["eop"][i] - a["ent"][e]["bop"][i]) - sum((a["cats"][e][c][i] or 0) for c in a["cats"][e])
            if abs(d) > TOL["identity"]:
                br.append([e, W[i], round(d, 3)])
    t["I2_entity_flows_eq_delta_app"] = {"breaks": br[:30], "n": len(br), "pass": not br}
    gb = [[W[i], round((a["g_eop"][i] - a["g_bop"][i]) - a["g_net"][i], 3)] for i in range(N) if abs((a["g_eop"][i] - a["g_bop"][i]) - a["g_net"][i]) > TOL["identity"]]
    t["I2b_group_net_eq_delta_app"] = {"breaks": gb, "n": len(gb), "sum": round(sum(x[1] for x in gb), 3), "pass": not gb}
    secsum = [round(sum(a["sec"][s][i] for s in a["sec"]) - a["g_net"][i], 3) for i in range(N)]
    t["I2c_group_sections_eq_net_app"] = {"max": maxabs(secsum), "pass": maxabs(secsum) <= TOL["identity"]}
    # group sections vs sum of entity categories (app)
    gs = []
    for i in range(N):
        se = sum(a["sec"][s][i] for s in a["sec"]); ee = sum(sum(a["cats"][e][c][i] for c in a["cats"][e] if c != "ic") for e in G.ENTS)
        if abs(se - ee) > TOL["identity"]:
            gs.append([W[i], round(se - ee, 3)])
    t["I2d_group_sections_eq_sum_entity_cats_ex_ic_app"] = {"breaks": gs[:10], "n": len(gs), "sum": round(sum(x[1] for x in gs), 3), "pass": not gs}
    # I3 group = sum of entities (app)
    gd = [[W[i], round(a["g_eop"][i] - sum(a["ent"][e]["eop"][i] for e in G.ENTS), 3)] for i in range(N)]
    gd = [x for x in gd if abs(x[1]) > TOL["identity"]]
    t["I3_group_eq_sum_entities_app"] = {"breaks": gd[:10], "n": len(gd), "max": maxabs([x[1] for x in gd]), "pass": not gd}
    # I4 IC nets to zero at group level each week (engine ledger by source, and app)
    L = R["_res"]["ledger"]; ic = defaultdict(lambda: [0.0] * N)
    for e, i, c, line, src, ref, amt in L.rows:
        if c == "ic":
            ic["model (her sweeps, incl. no-sale delta)" if src.startswith("model") else src][i] += amt
    # model sweeps vs their reversal items (ic-ovr-*): residual by entity-week should be 0
    resid = defaultdict(lambda: [0.0] * N)
    for e, i, c, line, src, ref, amt in L.rows:
        if c == "ic" and e != "HTL" and (src.startswith("model") or str(ref).startswith("ic-ovr-")):
            resid[e][i] += amt
    rl = [[e, W[i], round(v[i], 1)] for e, v in resid.items() for i in range(N) if abs(v[i]) > TOL["bal"]]
    t["I4c_model_sweeps_minus_reversal_items_residual"] = {"residuals": rl, "n": len(rl), "pass": not rl}
    t["I4_ic_net_zero_engine"] = {src: {"max_week_abs": round(maxabs(v), 3), "pass": maxabs(v) <= TOL["identity"]} for src, v in ic.items()}
    appic = [sum((a["cats"][e].get("ic") or [0] * N)[i] for e in G.ENTS) for i in range(N)]
    t["I4b_ic_net_zero_app"] = {"max_week_abs": round(maxabs(appic), 3), "pass": maxabs(appic) <= TOL["identity"]}
    # I5 monthly = sum weekly ; annual = sum monthly ; period closing - opening = flows (engine)
    P = R["periods"]; bad = []
    for scope, d in P["month"].items():
        for m, x in d.items():
            if abs(x["closing"] - x["opening"] - x["flows"]) > TOL["identity"]:
                bad.append([scope, m])
    yb = []
    for scope, d in P["year"].items():
        for y, x in d.items():
            ms = sum(v["flows"] for m, v in P["month"][scope].items() if m.startswith(y))
            if abs(ms - x["flows"]) > TOL["identity"] or abs(x["closing"] - x["opening"] - x["flows"]) > TOL["identity"]:
                yb.append([scope, y])
    t["I5_monthly_eq_sum_weekly_engine"] = {"breaks": bad, "pass": not bad}
    t["I5b_annual_eq_sum_monthly_engine"] = {"breaks": yb, "pass": not yb,
                                            "FY_by_week_start": {y: {"opening": round(v["opening"], 1), "flows": round(v["flows"], 1), "closing": round(v["closing"], 1)} for y, v in P["year"]["group"].items()}}
    # app monthly from app weekly (the app has no monthly control: we aggregate its weekly) = engine monthly
    am = defaultdict(float)
    for i in range(N):
        am[W[i][:7]] += a["g_eop"][i] - a["g_bop"][i]
    t["I5c_app_monthly_vs_engine"] = {m: round(am[m] - P["month"]["group"][m]["flows"], 3) for m in am if abs(am[m] - P["month"]["group"][m]["flows"]) > TOL["bal"]}
    # I6 sweeps: donors never below minimum after the sweep week; TUT never sweeps; >= 50
    closed = {}
    for it in D["items"]:
        if it["kind"] == "ic" and it.get("src") == "close" and it["id"] in R["visible"]:
            for k in it.get("pay") or {}:
                closed[it["from"]] = min(closed.get(it["from"], k), k)
    sw = []; tut = []; small = []; funding = []
    vis = set(R["visible"])
    for it in D["items"]:
        if it["kind"] != "ic" or it["id"] not in vis:
            continue
        for w, v in (it.get("pay") or {}).items():
            if w not in WI or not v:
                continue
            fr, to, amt = it.get("from"), it.get("to"), float(v)
            donor = fr if amt > 0 else to
            if donor == "TUT":
                tut.append([it["id"], w, amt])
            if donor == "HTL":
                funding.append([it["id"], to if amt > 0 else fr, w, amt]); continue
            if abs(amt) < 50 - 1e-9:
                small.append([it["id"], w, amt])
            mn = 0.0 if (donor in closed and w >= closed[donor]) else MINS[donor]
            cl = R["entities"][donor]["closing"][WI[w]]
            if cl < mn - TOL["identity"]:
                sw.append([it["id"], donor, w, round(amt, 1), round(cl, 1), mn])
    # model sweeps (her model's ic category) and the net IC by entity-week
    msw = []
    E = R["_res"]["lines"]
    for e in G.ENTS:
        if e == "HTL":
            continue
        for i in range(N):
            net_ic = R["entities"][e]["cats"].get("ic", [0] * N)[i]
            if net_ic < -TOL["identity"] and R["entities"][e]["closing"][i] < MINS[e] - TOL["identity"]:
                msw.append([e, W[i], round(net_ic, 1), round(R["entities"][e]["closing"][i], 1)])
    t["I6_sweeps"] = {"donor_below_min_after_item_sweep": sw, "net_ic_out_week_and_below_min": msw, "tut_sweeps": tut,
                      "sweeps_below_50": small, "htl_to_entity_transfers": funding,
                      "pass": not sw and not tut and not small and not msw}
    # I7 minimum monitoring and lowest point
    gl = R["group"]["closing"]; low_i = min(range(N), key=lambda i: gl[i])
    em = {}
    for e in G.ENTS:
        cl = R["entities"][e]["closing"]; below = [W[i] for i in range(N) if cl[i] < MINS[e] - 1e-9 and not (e in closed and W[i] >= closed[e])]
        li = min(range(N), key=lambda i: cl[i])
        em[e] = {"min": MINS[e], "weeks_below": len(below), "first": below[0] if below else None, "lowest": round(cl[li], 1), "lowest_week": W[li],
                 "negative_weeks": sum(1 for x in cl if x < 0)}
    t["I7_minimums"] = {"group_min": GMIN, "group_weeks_below": [W[i] for i in range(N) if gl[i] < GMIN],
                        "group_lowest": round(gl[low_i], 1), "group_lowest_week": W[low_i], "entities": em,
                        "closing_2027_12_27": round(gl[-1], 1)}
    # I8 every movement once: per item, ledger sum = in-horizon pay (or recomputed effect)
    per = defaultdict(float)
    for e, i, c, line, src, ref, amt in L.rows:
        if src in ("item", "item-ic"):
            per[ref] += amt
    miss = []
    for it in D["items"]:
        if it["id"] not in vis or it.get("eline") or it.get("mode") == "idf" or (it["kind"] == "upl" and (not it.get("inc") or it.get("removed"))):
            continue
        exp = sum(float(v or 0) for w, v in (it.get("pay") or {}).items() if w in WI)
        if it["kind"] == "ic":
            exp = 0.0
        if abs(per.get(it["id"], 0.0) - exp) > TOL["identity"]:
            miss.append([it["id"], exp, per.get(it["id"], 0.0)])
    t["I8_each_item_counted_once"] = {"breaks": miss, "pass": not miss}
    # model one-offs fully replaced by items (base reversal)
    one = defaultdict(lambda: [0.0] * N)
    for e, i, c, line, src, ref, amt in L.rows:
        if c == "one" and src in ("model", "model-unallocated", "base-reversal", "nosale-delta"):
            one[e][i] += amt
    t["I9_model_oneoffs_fully_reversed"] = {e: round(sum(v), 3) for e, v in one.items() if maxabs(v) > TOL["identity"]}
    tx = defaultdict(float)
    for e, i, c, line, src, ref, amt in L.rows:
        if c == "tax" and src in ("model", "model-unallocated", "base-reversal"):
            tx[e] += amt
    t["I9b_model_tax_left_after_base_reversal"] = {e: round(v, 1) for e, v in tx.items() if abs(v) > 0.5}
    ID[cn] = t
# model-level identities (independent of cases): model eop = bank opening + cumulative categories ; model group = sum entities
f = D["week"]["forecast"]; Ed = D["ed"]["entities"]; mi = {}
for e in G.ENTS:
    x = D["week"]["openingBank"][e]; worst = 0.0
    for i in range(N):
        x += sum(Ed[e]["cats"][c][i] for c in Ed[e]["cats"])
        worst = max(worst, abs(x - f["entities"][e]["eop"][i]))
    mi[e] = round(worst, 3)
mi["group_eop_minus_sum_entities"] = round(maxabs([f["eop"][i] - sum(f["entities"][e]["eop"][i] for e in G.ENTS) for i in range(N)]), 3)
mi["group_eop_minus_bop_minus_net_sum"] = round(sum((f["eop"][i] - f["bop"][i]) - f["net"][i] for i in range(N)), 3)
sc = D["scen"]; scd = {}
for e, d in sc["ent"].items():
    cs = [sum(v[i] for v in d["cats"].values()) for i in range(N)]
    scd[e] = round(maxabs([cs[i] - d["flow"][i] for i in range(N)]), 3)
mi["scen_delta_sum_cats_minus_flow"] = scd
mi["scen_ic_delta_net_by_week_max"] = round(maxabs([sum(sc["ent"][e]["cats"].get("ic", [0] * N)[i] for e in sc["ent"]) for i in range(N)]), 3)
results["identities"] = {"per_case": ID, "model_doc": mi}
# calendar / week-53 / year end
cal = {"n_weeks": N, "all_mondays": all(dt.date.fromisoformat(w).weekday() == 0 for w in W),
       "consecutive": all((dt.date.fromisoformat(W[i]) - dt.date.fromisoformat(W[i - 1])).days == 7 for i in range(1, N)),
       "weeks_starting_2027": sum(1 for w in W if w.startswith("2027")),
       "last_week": W[-1], "last_week_ends": str(dt.date.fromisoformat(W[-1]) + dt.timedelta(days=6)),
       "iso53_week_in_horizon": [w for w in W if dt.date.fromisoformat(w).isocalendar()[1] == 53],
       "weekNums_wrong": [[w, n, dt.date.fromisoformat(w).isocalendar()[1]] for w, n in zip(W, D["week"]["weekNums"]) if dt.date.fromisoformat(w).isocalendar()[1] != n]}
cal["weekNums_wrong_count"] = len(cal["weekNums_wrong"]); cal["weekNums_wrong"] = cal["weekNums_wrong"][:4] + cal["weekNums_wrong"][-2:]
for cn in ("Base_NexxusOn", "Downside"):
    R = ENGR[cn]
    cal["flows_in_week_2026-12-28_(1-3 Jan 2027 inside, booked Dec-26)_" + cn] = round(R["group"]["net"][WI["2026-12-28"]], 1)
    cal["flows_in_week_2027-12-27_(28 Dec-2 Jan 2028 inside, booked FY27)_" + cn] = round(R["group"]["net"][WI["2027-12-27"]], 1)
results["identities"]["calendar"] = cal
# timing items: stored pay vs recomputed legs (incl. legs outside the horizon)
tim = []
for it in D["items"]:
    if it["kind"] != "tim":
        continue
    a, f_, w_ = float(it.get("amt") or 0), it.get("fcw") or "", it.get("w") or ""
    legs = {}
    if it.get("type") == "early":
        ww = f_ if w_ == "x" else w_
        if ww: legs[ww] = -a
    elif w_ == "x":
        if f_: legs[f_] = -a
    elif w_ and w_ != f_:
        legs[w_] = legs.get(w_, 0) + a
        if f_: legs[f_] = legs.get(f_, 0) - a
    outside = {k: v for k, v in legs.items() if k not in WI}
    tim.append({"id": it["id"], "legs": legs, "stored_pay": it.get("pay"), "legs_outside_horizon": outside,
                "in_horizon_matches": all(abs(float((it.get("pay") or {}).get(k, 0)) - v) < 1e-6 for k, v in legs.items() if k in WI)})
results["identities"]["timing_items"] = tim
# financing / debt identities on facility items
fin = {}
for it in D["items"]:
    if not it["id"].startswith(("adj-hsbc1m-tut-", "adj-fxfrt-")) or not it.get("split"):
        continue
    draw = {}; rep = {}
    for p in it["split"]:
        if p.get("el") in ("HSBC Loan Bond Draw-Down", "FXPC Drawdown"):
            for w, v in (p.get("v") or {}).items(): draw[w] = draw.get(w, 0) + v
        if p.get("el") in ("HSBC Loan Bond Repayment", "FXPC Repayment"):
            for w, v in (p.get("v") or {}).items(): rep[w] = rep.get(w, 0) + v
    lag, fee = (10, 1.0) if "hsbc" in it["id"] else (12, 1.03)
    mism = []
    exp = defaultdict(float)
    for w, v in draw.items():
        j = WI[w] + lag
        if j < N: exp[W[j]] += -v * fee
    for w in set(exp) | set(rep):
        if abs(exp.get(w, 0) - rep.get(w, 0)) > 0.01:
            mism.append([w, round(exp.get(w, 0), 3), round(rep.get(w, 0), 3)])
    owed = 0.0; peak = 0.0
    for w in W:
        owed += draw.get(w, 0) + rep.get(w, 0) / fee
        peak = max(peak, owed)
    fin[it["id"]] = {"draws": round(sum(draw.values()), 1), "repaid": round(sum(rep.values()), 1), "lag_weeks": lag, "fee": fee,
                     "repay_schedule_mismatches": mism[:5], "n_mismatch": len(mism), "outstanding_at_horizon_end": round(owed, 1), "peak_outstanding": round(peak, 1)}
results["identities"]["facility_items"] = fin
lv_ent = {}
for cn in CASEMAP:
    vis = set(ENGR[cn]["visible"])
    closes = {i["from"]: min(i["pay"]) for i in D["items"] if i["kind"] == "ic" and i.get("src") == "close" and i["id"] in vis}
    for iid, x in fin.items():
        it = next(i for i in D["items"] if i["id"] == iid)
        if iid in vis and it["e"] in closes and x["outstanding_at_horizon_end"] > 0.5:
            lv_ent.setdefault(cn, []).append({"item": iid, "entity": it["e"], "entity_cash_swept_to_HTL_week": closes[it["e"]], "drawn_not_repaid": x["outstanding_at_horizon_end"]})
results["identities"]["facility_debt_left_in_entity_leaving_group"] = lv_ent
# HSBC ID facility: owed vs limit
S = ENGR["Base_NexxusOff"]["idf"][IDF["id"]]; fx = float(IDF["idf"]["fx"]); lim = float(IDF["idf"]["lim"])
results["identities"]["hsbc_id_facility"] = {"limit_gbp": lim, "weekly": [{"w": x["w"], "draw_gbp": round(x["draw"] / fx, 1), "repay_gbp": round(x["repay"] / fx, 1), "owed_gbp": round(x["owed"] / fx, 1)} for x in S[:7]],
                                            "max_owed_after_draw_gbp": round(max((x["owed"] + x["repay"]) / fx for x in S), 1)}
_app_idf = A["clean|Base_NexxusOff"]["raw"]["idf"][IDF["id"]]
results["identities"]["hsbc_id_facility"]["app_vs_engine_cash_max"] = round(maxabs([_app_idf[i]["cash"] - (S[i]["draw"] - S[i]["repay"]) for i in range(N)]), 4)

# ================================================================= 4. properties (engine) + app spot checks
PR = {}
prng = random.Random(SEED + 1)
base_cache = {cn: ENGR[cn] for cn in CASEMAP}


def delta(R1, R0):
    return {e: [R1["entities"][e]["closing"][i] - R0["entities"][e]["closing"][i] for i in range(N)] for e in G.ENTS}


viol = {"receipt": [], "payment": []}
for k in range(N_RANDOM_PROP):
    kind = "receipt" if k % 2 == 0 else "payment"
    cn = prng.choice(list(CASEMAP)); e = prng.choice(G.ENTS); i = prng.randrange(N)
    amt = round(prng.uniform(0.1, 5000), 3) * (1 if kind == "receipt" else -1)
    sec = "cobros" if kind == "receipt" else prng.choice(["pos", "mkt", "log", "opex", "int", "tax"])
    R1 = eng(CASEMAP[cn], extra_items=[mk_item("p%d" % k, e, sec, {W[i]: amt})])
    d = delta(R1, base_cache[cn])
    for x in G.ENTS:
        for j in range(N):
            exp = amt if (x == e and j >= i) else 0.0
            if abs(d[x][j] - exp) > TOL["prop_engine"] or (kind == "receipt" and d[x][j] < -TOL["prop_engine"]) or (kind == "payment" and d[x][j] > TOL["prop_engine"]):
                viol[kind].append([cn, e, W[i], amt, x, W[j], round(d[x][j], 4)]); break
PR["P1_receipt_never_lowers_cash"] = {"n": N_RANDOM_PROP // 2, "violations": viol["receipt"][:10], "pass": not viol["receipt"]}
PR["P2_payment_never_raises_cash"] = {"n": N_RANDOM_PROP // 2, "violations": viol["payment"][:10], "pass": not viol["payment"]}
# receipts through the HSBC ID facility (financed line): +300 typed on Argos in w/c 4 Jan
R0 = ENGR["Base_NexxusOff"]; R1 = eng(CASEMAP["Base_NexxusOff"], extra_items=[IDF_MAN]); d = delta(R1, R0)["TUT"]
R2 = eng(CASEMAP["Base_NexxusOff"], extra_items=[mk_item("c-idf-plain", "TUT", "cobros", {_wk: 300.0})]); d2 = delta(R2, R0)["TUT"]
PR["P1b_receipt_on_financed_line"] = {"typed_on_line_delta_TUT_from_wk": [round(x, 2) for x in d[WI[_wk]:WI[_wk] + 4]], "plain_adj_delta_TUT_from_wk": [round(x, 2) for x in d2[WI[_wk]:WI[_wk] + 4]],
                                      "end_delta_typed": round(d[-1], 2), "end_delta_plain": round(d2[-1], 2),
                                      "min_delta": round(min(d), 3), "pass": min(d) >= -TOL["prop_engine"]}
# app spot checks of the receipt / payment / idf runs
spot = {}
for nm in ("rcpt|Downside|ONC", "pmt|Base_NexxusOn|HTL", "idfline|Base_NexxusOff", "idfplain|Base_NexxusOff", "pay_first|Base_NexxusOff", "pay_last|Base_NexxusOff"):
    cn = nm.split("|")[1]
    ad = {e: [A[nm]["raw"]["ent"][e]["eop"][i] - A["clean|" + cn]["raw"]["ent"][e]["eop"][i] for i in range(N)] for e in G.ENTS}
    spot[nm] = {"app_vs_engine": cmp[nm]["max_abs_diff"], "app_delta_nonzero": {e: [round(v[0], 2), round(v[-1], 2), round(min(v), 2), round(max(v), 2)] for e, v in ad.items() if maxabs(v) > TOL["prop_app"]}}
PR["P_app_spot_checks"] = spot
# P3 financing removal (lever on - off) and lever isolation (P5)
lv = {}
for cn in CASEMAP:
    off = ENGR[cn]; vis0 = set(off["visible"])
    for L in LEVERS:
        on = eng(case_with(cn, **{L: True})); vis1 = set(on["visible"])
        ch = (vis1 ^ vis0)
        items_ch = [i for i in D["items"] if i["id"] in ch]
        foreign = [i["id"] for i in items_ch if not (i.get("lever") == L or i.get("leverOff") == L or (L == "flexport" and i.get("nxf")))]
        dE = {e: round(on["entities"][e]["closing"][-1] - off["entities"][e]["closing"][-1], 1) for e in G.ENTS}
        exp = 0.0
        for it in items_ch:
            s = sum(float(v) for w, v in (it.get("pay") or {}).items() if w in WI)
            if it["kind"] == "ic":
                s = 0.0
            exp += s if it["id"] in vis1 else -s
        gd = on["group"]["closing"][-1] - off["group"]["closing"][-1]
        lv["%s|%s" % (cn, L)] = {"items_on": len(vis1 - vis0), "items_off": len(vis0 - vis1), "foreign_items": foreign,
                                 "group_delta_end": round(gd, 1), "sum_pay_of_changed_items": round(exp, 1),
                                 "entities_delta_end": {e: v for e, v in dE.items() if abs(v) > TOL["prop_engine"]},
                                 "pass": not foreign and abs(gd - exp) <= TOL["prop_engine"]}
PR["P3_P5_levers"] = lv
# app lever runs vs engine
PR["P5b_app_lever_runs_vs_engine"] = {k: v["max_abs_diff"] for k, v in cmp.items() if k.startswith("lever|")}
# contamination: same case computed fresh vs at the end of a sequence of 30 lever runs on one page
cont = {}
for cn in CASEMAP:
    a = A["clean|" + cn]["raw"]; b = A["seq|" + cn]["raw"]
    cont[cn] = round(max(maxabs([a["ent"][e]["eop"][i] - b["ent"][e]["eop"][i] for i in range(N)]) for e in G.ENTS), 4)
PR["P5c_app_contamination_fresh_vs_sequential"] = {"max_entity_closing_diff": cont, "pass": max(cont.values()) <= TOL["prop_app"]}
# P4 Nexxus on/off
nx = {}
PROC = [i for i in D["items"] if i.get("cat") == "Nexxus proceeds"]
for v in ("Base", "Upside"):
    off = ENGR[v + "_NexxusOff"]; on = ENGR[v + "_NexxusOn"]
    proceeds = {}
    for R, tag in ((off, "off"), (on, "on")):
        vs = set(R["visible"])
        proceeds[tag] = {e: round(sum(sum(float(x) for x in i["pay"].values()) for i in PROC if i["id"] in vs and i["e"] == e), 1) for e in ("ONC", "BOB", "HTL")}
    # non-IC category flows of TUT / ILT / SMO must not change
    keep = {}
    for e in ("TUT", "ILT", "SMO"):
        dd = {}
        for c in set(off["entities"][e]["cats"]) | set(on["entities"][e]["cats"]):
            x = off["entities"][e]["cats"].get(c) or [0] * N; y = on["entities"][e]["cats"].get(c) or [0] * N
            s = sum(y) - sum(x); m = maxabs([y[i] - x[i] for i in range(N)])
            if m > TOL["prop_engine"]:
                dd[c] = {"sum": round(s, 1), "max_week": round(m, 1)}
        keep[e] = dd
    # changed items in TUT/ILT/SMO
    vo, vn = set(off["visible"]), set(on["visible"])
    tis = [(i["id"], i.get("e") or "%s->%s" % (i.get("from"), i.get("to")), "on" if i["id"] in vn else "off", round(sum(float(x) for x in i["pay"].values()), 1))
           for i in D["items"] if i["id"] in (vo ^ vn) and (i.get("e") in ("TUT", "ILT", "SMO") or i.get("from") in ("TUT", "ILT", "SMO") or i.get("to") in ("TUT", "ILT", "SMO"))]
    # after completion: ONC/BOB/KGP operating flows in the ON case
    lastp = max(w for i in PROC if i["id"] in vn for w, x in i["pay"].items() if x)
    post = {}
    for e in ("ONC", "KGP", "BOB"):
        post[e] = {c: round(sum(on["entities"][e]["cats"].get(c, [0] * N)[WI[lastp] + 1:]), 1) for c in ("cobros", "pos", "mkt", "log", "opex", "ic") if abs(sum(on["entities"][e]["cats"].get(c, [0] * N)[WI[lastp] + 1:])) > 0.5}
    nx[v] = {"proceeds": proceeds, "proceeds_total_on": round(sum(proceeds["on"].values()), 1), "last_proceeds_week": lastp,
             "TUT_ILT_SMO_category_changes_on_vs_off": keep, "TUT_ILT_SMO_items_changing": tis[:40], "n_TUT_ILT_SMO_items_changing": len(tis),
             "post_completion_flows_on_case": post,
             "group_end_on_minus_off": round(on["group"]["closing"][-1] - off["group"]["closing"][-1], 1)}
PR["P4_nexxus"] = nx
# removing financing items through the app
PR["P3b_app_remove_CH_injection"] = {"engine_vs_app": cmp["drop_CHinj|Base_NexxusOff"]["max_abs_diff"],
                                     "group_end_delta_app": round(A["drop_CHinj|Base_NexxusOff"]["raw"]["g_eop"][-1] - A["clean|Base_NexxusOff"]["raw"]["g_eop"][-1], 1)}
PR["P3c_app_remove_hsbc_id"] = {"engine_vs_app": cmp["drop_idf|Base_NexxusOff"]["max_abs_diff"],
                                "TUT_delta_by_week_app": [round(A["drop_idf|Base_NexxusOff"]["raw"]["ent"]["TUT"]["eop"][i] - A["clean|Base_NexxusOff"]["raw"]["ent"]["TUT"]["eop"][i], 1) for i in range(7)]}
results["properties"] = PR

# ================================================================= 5. stress / boundary
ST = {}
for cn in ("Base_NexxusOn", "Downside"):
    R1 = eng(CASEMAP[cn], opening_override={e: 0.0 for e in G.ENTS}); d = delta(R1, ENGR[cn])
    ok = all(abs(d[e][i] + D["week"]["openingBank"][e]) <= TOL["prop_engine"] for e in G.ENTS for i in range(N))
    ad = {e: maxabs([A["zeroopen|" + cn]["raw"]["ent"][e]["eop"][i] - A["clean|" + cn]["raw"]["ent"][e]["eop"][i] + D["week"]["openingBank"][e] for i in range(N)]) for e in G.ENTS}
    ST["S1_zero_opening|" + cn] = {"engine_shift_exact": ok, "app_shift_error_max": round(max(ad.values()), 4), "app_vs_engine": cmp["zeroopen|" + cn]["max_abs_diff"],
                                   "group_low_zero_open": round(min(R1["group"]["closing"]), 1),
                                   "entities_negative_weeks": {e: sum(1 for x in R1["entities"][e]["closing"] if x < 0) for e in G.ENTS},
                                   "pass": ok and max(ad.values()) <= TOL["prop_app"]}
# negative opening
R1 = eng(CASEMAP["Base_NexxusOff"], opening_override={e: -1000.0 for e in G.ENTS}); d = delta(R1, ENGR["Base_NexxusOff"])
ST["S1b_negative_opening_-1000_each"] = {"pass": all(abs(d[e][i] - (-1000 - D["week"]["openingBank"][e])) <= TOL["prop_engine"] for e in G.ENTS for i in range(N))}
# zero receipts for each entity (engine: negate the case's collections with an ordinary adjustment)
zr = {}
for e in G.ENTS:
    cob = ENGR["Base_NexxusOff"]["entities"][e]["cats"].get("cobros", [0] * N)
    neg = {W[i]: -cob[i] for i in range(N) if cob[i]}
    R1 = eng(CASEMAP["Base_NexxusOff"], extra_items=[mk_item("zr-" + e, e, "cobros", neg)])
    co = R1["entities"][e]["cats"].get("cobros", [0] * N)
    rep = 0.0
    if e == "TUT":
        rep = sum(x["repay"] for x in R1["idf"][IDF["id"]])
    zr[e] = {"collections_removed": round(sum(cob), 1), "residual_collections": round(sum(co), 3), "end_delta": round(R1["entities"][e]["closing"][-1] - ENGR["Base_NexxusOff"]["entities"][e]["closing"][-1], 1),
             "lowest": round(min(R1["entities"][e]["closing"]), 1), "hsbc_id_repaid_from_collections_that_no_longer_exist": round(rep, 1) if e == "TUT" else None}
ST["S2_zero_receipts_per_entity_Base_NexxusOff"] = zr
ST["S2b_app_zero_receipts"] = {e: {"app_vs_engine": cmp["zerorcpt|Base_NexxusOff|" + e]["max_abs_diff"],
                                   "app_TUT_idf_repay_total": round(sum(x["repay"] for x in A["zerorcpt|Base_NexxusOff|" + e]["raw"]["idf"][IDF["id"]]), 1)} for e in ("TUT", "SMO")}
# payments on first and last week
for nm in ("pay_first|Base_NexxusOff", "pay_last|Base_NexxusOff"):
    a = A[nm]["raw"]; b = A["clean|Base_NexxusOff"]["raw"]
    d = [a["ent"]["SMO"]["eop"][i] - b["ent"]["SMO"]["eop"][i] for i in range(N)]
    first_nonzero = next((W[i] for i in range(N) if abs(d[i]) > TOL["prop_app"]), None)
    ST["S3_" + nm] = {"first_week_affected": first_nonzero, "end_delta": round(d[-1], 1), "app_vs_engine": cmp[nm]["max_abs_diff"],
                      "pass": abs(d[-1] + 777) <= TOL["prop_app"] and first_nonzero == (FIRST if "first" in nm else LAST)}
# payment outside the horizon / not on a Monday key
a = A["pay_outside|Base_NexxusOff"]["raw"]; b = A["clean|Base_NexxusOff"]["raw"]
dg = a["g_eop"][-1] - b["g_eop"][-1]
Rout = eng(CASEMAP["Base_NexxusOff"], extra_items=[mk_item("c-out", "ILT", "opex", OUTSIDE)])
ST["S4_payment_outside_horizon_or_not_monday"] = {"pay": OUTSIDE, "app_group_end_delta": round(dg, 3), "app_page_errors": A["pay_outside|Base_NexxusOff"]["errs"],
                                                  "engine_dropped_and_flagged": Rout["dropped"], "pass_app": abs(dg) > TOL["prop_app"] or bool(A["pay_outside|Base_NexxusOff"]["errs"])}
val = {}
for nm in ("badsec_oth|Base_NexxusOff", "newentity|Base_NexxusOff", "icunknown|Base_NexxusOff"):
    a = A[nm]["raw"]; b = A["clean|Base_NexxusOff"]["raw"]
    val[nm] = {"app_group_end_delta": round(a["g_eop"][-1] - b["g_eop"][-1], 3),
               "app_sum_entities_end_delta": round(sum(a["ent"][e]["eop"][-1] - b["ent"][e]["eop"][-1] for e in G.ENTS), 3),
               "app_group_minus_sum_entities_end": round(a["g_eop"][-1] - sum(a["ent"][e]["eop"][-1] for e in G.ENTS), 3),
               "app_page_errors": A[nm]["errs"], "engine_group_end_delta": round(eng(ENG_EQ[nm][0], **ENG_EQ[nm][1])["group"]["closing"][-1] - ENGR["Base_NexxusOff"]["group"]["closing"][-1], 3)}
ST["S4c_input_validation"] = val
# existing data: anything outside the horizon?
exist = []
for it in D["items"]:
    for w, v in (it.get("pay") or {}).items():
        if w not in WI and v:
            exist.append([it["id"], w, v])
for it in D["items"]:
    if it.get("mode") == "man" and it.get("w") and it["w"] not in WI:
        exist.append([it["id"], "typed week " + it["w"], it.get("val")])
for x in results["identities"]["timing_items"]:
    for w, v in x["legs_outside_horizon"].items():
        exist.append([x["id"], "timing leg " + w, v])
ST["S4b_existing_data_outside_horizon"] = exist
# random combined perturbations: additivity + identities, and app replay
cb = []
for k, (cn, its) in enumerate(COMBOS):
    R1 = eng(CASEMAP[cn], extra_items=its); d = delta(R1, ENGR[cn])
    exp = {e: [0.0] * N for e in G.ENTS}
    for it in its:
        for w, v in it["pay"].items():
            for j in range(WI[w], N):
                exp[it["e"]][j] += v
    err = max(abs(d[e][j] - exp[e][j]) for e in G.ENTS for j in range(N))
    gerr = maxabs([R1["group"]["closing"][j] - sum(R1["entities"][e]["closing"][j] for e in G.ENTS) for j in range(N)])
    if err > TOL["prop_engine"] or gerr > TOL["prop_engine"]:
        cb.append([k, cn, err, gerr])
ST["S5_random_combined"] = {"seed": SEED, "count": N_RANDOM_COMBO, "items_per_run": "1-8", "amount_range": [-3000, 3000], "sections": SECS,
                            "entities": G.ENTS, "weeks": "uniform over the 55 horizon weeks", "failures": cb, "pass": not cb,
                            "app_replay": {k: v["max_abs_diff"] for k, v in cmp.items() if k.startswith("rnd|")},
                            "app_replay_pass": all(v["n_exceed"] == 0 for k, v in cmp.items() if k.startswith("rnd|"))}
# extreme amount
R1 = eng(CASEMAP["Downside"], extra_items=[mk_item("big", "TUT", "cobros", {W[0]: 1e9})])
ST["S6_extreme_amount_1e9"] = {"end_delta_minus_1e9": R1["entities"]["TUT"]["closing"][-1] - ENGR["Downside"]["entities"]["TUT"]["closing"][-1] - 1e9}
# model only (no items) through the app
ST["S7_app_without_any_item_vs_engine"] = {k: v["max_abs_diff"] for k, v in cmp.items() if k.startswith("noitems|")}
results["stress"] = ST

# ================================================================= 6. idf with all collection changes (methodology check)
def idf_all_changes(cn):
    R = ENGR[cn]; E = R["_res"]["lines"]; vis = set(R["visible"])
    labs = {l["label"] for l in IDF["idf"]["lines"]}
    extra = [0.0] * N
    for it in D["items"]:
        if it["id"] not in vis or it.get("e") != "TUT" or it.get("kind") != "adj" or not it.get("split") or it.get("eline"):
            continue
        for p in it["split"]:
            if p.get("el") not in labs:
                continue
            if p.get("v"):
                for w, v in p["v"].items():
                    if w in WI: extra[WI[w]] += v
            else:
                for w, v in (it.get("pay") or {}).items():
                    if w in WI: extra[WI[w]] += float(v) * float(p.get("sh") or 0)
    # rerun the facility with financed collections = model + eline + split changes
    eff, ld, _ = G.eline_effects(D, CASEMAP[cn], E, [i for i in D["items"] if i["id"] in vis], W)
    f = IDF["idf"]; fx = float(f["fx"]); owed = float(f["bal"]) * fx; out = []
    lines = []
    for ref in f["lines"]:
        k = G._find_line(E, "TUT", "cobros", ref)
        if k >= 0:
            v = E["TUT"]["lines"]["cobros"][k]["v"]; l2 = ld.get(("TUT", "cobros", k)) or [0.0] * N
            lines.append([v[i] + l2[i] for i in range(N)])
    for i, w in enumerate(W):
        d = float((f.get("draws") or {}).get(w) or 0) * fx; owed += d
        fin = sum(l[i] for l in lines) + extra[i]
        r = min(max(0, owed), max(0, fin)); owed -= r; out.append(d - r)
    app = [x["draw"] - x["repay"] for x in R["idf"][IDF["id"]]]
    endd = sum(out) - sum(app)
    cum = 0.0; worst = 0.0; wk = None
    for i in range(N):
        cum += out[i] - app[i]
        if abs(cum) > abs(worst): worst, wk = cum, W[i]
    return {"split_changes_to_financed_lines_total": round(sum(extra), 1), "max_cum_TUT_cash_difference": round(worst, 1), "week": wk, "difference_at_horizon_end": round(endd, 1)}


results["properties"]["P6_hsbc_id_on_all_collection_changes"] = {cn: idf_all_changes(cn) for cn in CASEMAP}

# ================================================================= 7. failures -> findings (numbers taken from the results above)
ids = results["identities"]["per_case"]; st = results["stress"]; pr = results["properties"]
finding("C-001", "MEDIUM", "programming / data integrity", "Cash dated on a key that is not a horizon Monday disappears silently",
        "S4: item ILT opex %s -> app group closing delta %s, no page error; engine flags %d legs. Existing data: %s" % (OUTSIDE, st["S4_payment_outside_horizon_or_not_monday"]["app_group_end_delta"], len(st["S4_payment_outside_horizon_or_not_monday"]["engine_dropped_and_flagged"]), st["S4b_existing_data_outside_horizon"]),
        "Every pay key is a horizon week; anything else is rejected or shown in a 'before / after horizon' bucket", "Dropped by C() (indexOf<0 -> continue) with no message, including 31 Dec 2027 and a Tuesday inside the horizon",
        round(sum(abs(float(x[2] or 0)) for x in st["S4b_existing_data_outside_horizon"]), 1), "Validate pay keys on load/save (Monday, inside horizon); add an 'outside horizon' total per item and a control row", "B-006, B-021")
finding("C-002", "MEDIUM", "programming / consolidation", "Items whose section is not a consolidated section are dropped from entity AND group cash",
        "S4c: adj SMO sec 'oth' (a valid entity category) -500 -> app delta %s, engine %s" % (st["S4c_input_validation"]["badsec_oth|Base_NexxusOff"]["app_group_end_delta"], st["S4c_input_validation"]["badsec_oth|Base_NexxusOff"]["engine_group_end_delta"]),
        "Item counted, or rejected with a message", "Silently ignored (C(): if(!s)continue)", 500.0, "Reject unknown sec on save; load-time check", "A-003 (other fallbacks)")
finding("C-003", "MEDIUM", "consolidation", "Group no longer equals the sum of entities when an item names an entity outside the 7",
        "S4c: item e=NEWCO -500 -> group %s, entities %s; ic from XYZ +500 -> group %s, entities %s" % (st["S4c_input_validation"]["newentity|Base_NexxusOff"]["app_group_end_delta"], st["S4c_input_validation"]["newentity|Base_NexxusOff"]["app_sum_entities_end_delta"], st["S4c_input_validation"]["icunknown|Base_NexxusOff"]["app_group_end_delta"], st["S4c_input_validation"]["icunknown|Base_NexxusOff"]["app_sum_entities_end_delta"]),
        "Group = sum of entities always (protocol 7, '+ any other')", "Breaks by the item amount, no warning; 0 such items today", 500.0, "Validate e/from/to against the entity list; group computed as sum of entities", None)
p6 = pr["P6_hsbc_id_on_all_collection_changes"]
finding("C-004", "MEDIUM", "treasury methodology / financing", "HSBC ID facility repayment ignores collection changes entered as adjustments",
        "P1b: same +300 receipt on Argos w/c 4 Jan: typed on the line -> TUT %s; as an adjustment -> %s. P6: split changes to financed customers ignored: %s; TUT cash difference max %s" % (pr["P1b_receipt_on_financed_line"]["typed_on_line_delta_TUT_from_wk"], pr["P1b_receipt_on_financed_line"]["plain_adj_delta_TUT_from_wk"], {k: v["split_changes_to_financed_lines_total"] for k, v in p6.items()}, {k: (v["max_cum_TUT_cash_difference"], v["week"]) for k, v in p6.items()}),
        "Facility repaid from the financed collections actually forecast", "Repaid from model line + typed-line changes only; with all TUT receipts removed TUT still repays %s" % st["S2_zero_receipts_per_entity_Base_NexxusOff"]["TUT"]["hsbc_id_repaid_from_collections_that_no_longer_exist"],
        max(v["max_cum_TUT_cash_difference"] for v in p6.values()), "Compute financed collections from the final entity line values (model + every item on those lines)", None)
fl = results["identities"]["facility_debt_left_in_entity_leaving_group"]
finding("C-005", "LOW", "M&A / financing (assumption to confirm)", "KGP Flexport freight draws swept to HTL before the share sale and never repaid",
        str(fl), "Draws repaid (as ONC/BOB/SMO, 12 weeks, 3%) or deducted from the share price", "50.3 drawn 11-25 Jan 2027, swept with KGP cash 25 Jan, no repayment in the horizon", 51.8,
        "Confirm cash-free/debt-free terms; either repay before completion or reduce KGP proceeds", None)
finding("C-006", "LOW", "consolidation / rounding", "App group closing differs from the sum of its entity closings by up to 0.52 in no-sale views",
        "comparison.app_group_minus_sum_entities %s; model_doc scen net vs sum entity flows cumulative 0.525" % results["comparison"]["app_group_minus_sum_entities"],
        "Group = sum of entities", "Group = model group eop + cumulative scen net; entities use scen entity flows", 0.5, "Derive group as the sum of entities", "A-009 (section gap), A s7")
i4c = {cn: ids[cn]["I4c_model_sweeps_minus_reversal_items_residual"]["residuals"] for cn in ids}
finding("C-007", "HIGH", "intercompany / consolidation", "Model sweeps and their reversal items (ic-ovr-*) do not cancel (independent reproduction of B-001)",
        str({k: [x for x in v if abs(x[2]) > 50] for k, v in i4c.items()}), "Residual 0 per entity-week", "ONC +413.6 / +388.8, BOB -121.6 per case", 413.6,
        "Regenerate ic-ovr items from the current model ic category; residual test per entity-week", "B-001")
finding("C-008", "MEDIUM", "data integrity", "Group sections exceed the sum of entity categories by ~3.03/week from 31 May 2027 (reproduced)",
        "I2b/I2d per case: sum %s" % {cn: ids[cn]["I2d_group_sections_eq_sum_entity_cats_ex_ic_app"]["sum"] for cn in ids}, "Sections = sum of entities; net = delta closing", "Fails 31 weeks", 94.0,
        "Re-add the WK50 cfix; load-time invariant", "A-009, B-008")
mn = {cn: ids[cn]["I7_minimums"] for cn in ids}
finding("C-009", "HIGH", "treasury / minimum cash", "Minimum cash breached with no funding or sweep response (reproduced)",
        str({cn: {"group_weeks_below_4000": len(v["group_weeks_below"]), "group_low": [v["group_lowest"], v["group_lowest_week"]], "entities": {e: [x["weeks_below"], x["lowest"]] for e, x in v["entities"].items() if x["weeks_below"]}} for cn, v in mn.items()}),
        "Group >= 4,000; entities >= 200 (SMO 250)", "See evidence", 1504.1, "Flag shortfalls; Joanna to decide funding (HSBC button, injection)", "A-007, B-005")
cal = results["identities"]["calendar"]
finding("C-010", "LOW", "dates / aggregation", "Week labels and year boundaries",
        "weekNums wrong %d/55; ISO week 53 = %s; FY27 by week start includes the w/c 27 Dec 2027 week (28 Dec-2 Jan 2028) and excludes 1-3 Jan 2027 (in the w/c 28 Dec 2026 week)" % (cal["weekNums_wrong_count"], cal["iso53_week_in_horizon"]),
        "ISO labels; calendar-year boundaries stated", "Labels wrong; FY by week start", None, "Use isoWeek(); state the FY convention", "A-020, A-021")
finding("C-011", "LOW", "financing / model limitation", "Closing cash includes facility money still owed at 27 Dec 2027 and the dashboard shows no debt balance",
        "Flexport freight facility outstanding at horizon end: Base/Up Nexxus off 805.5, Downside 678.4, Base on 50.3; HSBC +1M lever adds 1,293.5 (943.8 Downside). Draw/repay schedules tie exactly (10 wks; 12 wks +3%)",
        "Closing cash shown with the facility balances owed", "Gross cash only", 2099.0, "Add a net-debt / facility balance row per case", "A-006")
results["findings"] = FIND
results["findings_auto"] = FIND
with open(os.path.join(HERE, "results.json"), "w") as f:
    json.dump(results, f, indent=1, default=str)
print("written results.json; app runs", len(APP_RUNS))
# short console summary
for k, v in results["comparison"]["summary"].items():
    if v["n_exceed"]:
        print("EXCEED", k, v)
print("clean max diffs", {k: v for k, v in results["comparison"]["summary"].items() if k.startswith("clean|")})
