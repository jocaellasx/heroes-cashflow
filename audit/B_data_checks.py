#!/usr/bin/env python3
"""Workstream B - independent data-integrity checks on the frozen v189 database.

Run:  python3 -I /home/user/heroes-cashflow/audit/B_data_checks.py
Reads only:  audit/frozen_v189/db/**, audit/frozen_v189/MANIFEST.sha256, audit/frozen_v189/index.html
             (index.html is read only to list the scen/hscen/gscen/lever values its code recognises),
             packs/load_w51*.json
Writes only: audit/B_data_checks_out.json  (machine-readable results used by B_data_integrity.md)

Case visibility is re-implemented from the documented rules (itVis / hHid / lvHid / gHidIn / saleOnly / nxSide)
so that a "duplicate" is only reported when both copies are visible in the SAME case.
Tolerances fixed before running: 0.5 (USD'000) for item/split/fx checks, 0.05 for week-doc identities.
"""
import glob, hashlib, json, os, re, sys, collections, datetime as dt, itertools

ROOT = "/home/user/heroes-cashflow"
FZ = os.path.join(ROOT, "audit/frozen_v189")
DB = os.path.join(FZ, "db")
OUT = os.path.join(ROOT, "audit/B_data_checks_out.json")
CUR = "2026-12-14"
H0, H1 = "2026-12-14", "2027-12-27"
W13_END = "2027-03-07"          # first 13 weeks: 14 Dec 2026 - 7 Mar 2027 (last Monday 2027-03-01)
ENTS = ["TUT", "ILT", "SMO", "ONC", "KGP", "BOB", "HTL"]
TOL, TOLW = 0.5, 0.05
R = {}  # results


def rd(p):
    with open(p) as f:
        return json.load(f)


def num(x):
    try:
        return float(x)
    except Exception:
        return 0.0


def yr(w):
    return w[:4]


# ---------------------------------------------------------------- 0. integrity of the frozen copy
bad = []
with open(os.path.join(FZ, "MANIFEST.sha256")) as f:
    for line in f:
        h, p = line.split(None, 1)
        p = os.path.join(FZ, p.strip())
        if not os.path.exists(p) or hashlib.sha256(open(p, "rb").read()).hexdigest() != h:
            bad.append(p)
R["manifest_failures"] = bad

# ---------------------------------------------------------------- load
COLS = {}
for d in sorted(os.listdir(DB)):
    COLS[d] = {os.path.basename(f)[:-5]: rd(f) for f in sorted(glob.glob(os.path.join(DB, d, "*.json")))}
items = list(COLS["items"].values())
weeks = COLS["weeks"]
ent = COLS["entdetail"]
scen = COLS["scen"]
settings = COLS["settings"]["main"]
doc = weeks[CUR]
W = doc["weeks"]
WI = {w: i for i, w in enumerate(W)}

# ---------------------------------------------------------------- re-implementation of the visibility rules
def saleOnly(i):
    sd = scen.get(i["week"])
    if not sd:
        return i.get("scen") == "sale"
    if i.get("scen") == "sale":
        return True
    if i.get("scen") == "both":
        return False
    so = sd.get("saleOnly") or {}
    if (i.get("cat") or "") in (so.get("cats") or []):
        return True
    if any((i.get("label") or "").startswith(l) for l in (so.get("labels") or [])):
        return True
    if any((i.get("id") or "").startswith(x) for x in (so.get("prefixes") or [])):
        return True
    if so.get("amzPayroll") and i.get("kind") == "adj" and re.match(r"^Payroll - Amazon", i.get("label") or ""):
        return True
    return False


def hHid(i, mode, harv, up):
    h = i.get("hscen")
    if not h:
        return False
    if h == "nodown":
        return mode == "nosale" and not harv
    if h == "down":
        return not (mode == "nosale" and not harv)
    if h == "bleed":
        return not (mode == "nosale" and harv)
    if h == "up":
        return not (mode == "sale" and up)
    if h == "base":
        return not (mode == "sale" and not up)
    H = mode == "nosale" and harv
    return (not H) if h == "harvest" else (H if h == "hold" else False)


def lvHid(i, lv):
    return bool((i.get("lever") and lv.get(i["lever"]) is not True) or (i.get("leverOff") and lv.get(i["leverOff"]) is True))


def gHid(i, g):
    return (i.get("gscen") == "flat" and g != "flat") or (i.get("gscen") == "budget" and g == "flat")


NX = {"ONC", "KGP", "BOB"}


def nxSide(i):
    if i.get("e") in NX or (i.get("kind") == "ic" and (i.get("from") in NX or i.get("to") in NX)):
        return True
    if i.get("e") != "HTL" or i.get("kind") == "ic" or i.get("lever") or re.match(r"^w50-exc-slt-bonus", i.get("id") or ""):
        return False
    return True


def itVis(i, c):
    if gHid(i, c["g"]) or lvHid(i, c["lv"]):
        return False
    if i.get("nxf"):
        keep = c["mode"] == "sale" and c["nx"] and not c["lv"].get("flexport") is True
        if (not keep) if i["nxf"] == "keep" else keep:
            return False
    if c["nx"] and nxSide(i):
        return (i.get("scen") == "nosale" or not saleOnly(i)) and not hHid(i, "nosale", False, False)
    if c["mode"] == "nosale":
        return (i.get("scen") == "nosale" or not saleOnly(i)) and not hHid(i, "nosale", c["harv"], c["up"])
    return i.get("scen") != "nosale" and not hHid(i, "sale", c["harv"], c["up"])


def case(mode, up, nexxus, lv=None, g="budget", harv=False):
    L = {"refi": False, "shopify": False, "goglobal": False, "flexport": False, "nexxus": nexxus, "hsbc": False}
    L.update(lv or {})
    return {"mode": mode, "up": up, "harv": harv, "lv": L, "g": g, "nx": mode == "sale" and L["nexxus"] is not True}


CASES = {
    "BaseOff": case("sale", False, False), "UpOff": case("sale", True, False),
    "BaseOn": case("sale", False, True), "UpOn": case("sale", True, True), "Down": case("nosale", False, False),
}
# lever / growth variants used only for duplicate detection
VAR = dict(CASES)
for nm, c in list(CASES.items()):
    for lv in ["flexport", "refi", "hsbc", "goglobal", "shopify"]:
        VAR[nm + "+" + lv] = case(c["mode"], c["up"], c["lv"]["nexxus"], {lv: True})
    VAR[nm + "+flat"] = case(c["mode"], c["up"], c["lv"]["nexxus"], g="flat")
VAR["Bleed(removed)"] = case("nosale", False, False, harv=True)


def vis_set(i, cases=CASES):
    return [k for k, c in cases.items() if itVis(i, c)]


# ---------------------------------------------------------------- effective pay (eline 'man'/'set' items: pay = typed value - model line value)
def el_model(e, cat, idx):
    d = ent.get(CUR, {}).get("entities", {}).get(e, {})
    ls = (d.get("lines") or {}).get(cat) or []
    return ls[idx]["v"] if 0 <= idx < len(ls) else None


def _man_weeks(e, cat, idx):
    return {x.get("w") for x in items if x["week"] == CUR and x.get("kind") == "adj" and x.get("mode") == "man" and x.get("eline")
            and x["e"] == e and x["eline"].get("cat") == cat and x["eline"].get("idx") == idx}


def eff_pay(i):
    if i.get("kind") == "adj" and i.get("eline") and i["week"] == CUR:
        el = i["eline"]
        mv = el_model(i["e"], el.get("cat"), el.get("idx", -1))
        fx = num(i.get("fx")) or 1
        if mv is None:
            return {}, "eline-unresolved"
        if i.get("mode") == "rule" and num((i.get("rule") or {}).get("amt")) == 0:
            r = i["rule"]
            mw = _man_weeks(i["e"], el.get("cat"), el.get("idx"))
            p = {}
            for w in W:
                if r.get("start") <= w <= r.get("end") and w not in mw:
                    d = round(0 - num(mv[WI[w]]), 3)
                    if d:
                        p[w] = d
            return p, "eline-rule amt=0 (recomputed on sale model)"
        if i.get("mode") == "man":
            w = i.get("w")
            if w in WI:
                d = round(num(i.get("val")) - num(mv[WI[w]]), 3)
                return ({w: d} if d else {}), "eline-man"
            return {}, "eline-man-outside"
        if i.get("mode") == "set":
            p = {}
            src = i.get("set") or {}
            for w, v in src.items():
                if w in WI:
                    d = round(num(v) - num(mv[WI[w]]), 3)
                    if d:
                        p[w] = d
            return p, "eline-set(approx: ignores man/rule precedence)"
        return dict(i.get("pay") or {}), "eline-rule(not recomputed)"
    if i.get("mode") == "idf":
        return dict(i.get("pay") or {}), "idf(not recomputed)"
    return dict(i.get("pay") or {}), "stored"


# ---------------------------------------------------------------- 1. inventory
inv = {}
inv["collections"] = {k: len(v) for k, v in COLS.items()}
C = collections.Counter
inv["items_by_kind"] = C(i["kind"] for i in items)
inv["items_by_entity"] = C(i.get("e") for i in items)
inv["items_by_week_tab"] = C(i["week"] for i in items)
inv["items_by_kind_week"] = C(f"{i['week']}|{i['kind']}" for i in items)
inv["scen_combo"] = C("|".join(str(i.get(k, "-")) for k in ("scen", "hscen", "gscen", "lever", "leverOff", "nxf")) for i in items if i["week"] == CUR)
cur = [i for i in items if i["week"] == CUR]
inv["cur_items"] = len(cur)
tot = collections.defaultdict(float)
for i in cur:
    if i["kind"] == "memo":
        continue
    for w, v in (i.get("pay") or {}).items():
        tot[(i.get("e"), i["kind"], yr(w))] += num(v)
inv["cur_pay_entity_kind_year_rawsum"] = {"|".join(k): round(v, 1) for k, v in sorted(tot.items())}
# same but per case (what is actually counted)
pc = {}
for cn, c in CASES.items():
    t = collections.defaultdict(float)
    for i in cur:
        if i["kind"] == "memo" or (i["kind"] == "upl" and (not i.get("inc") or i.get("removed"))):
            continue
        if not itVis(i, c):
            continue
        p, _ = eff_pay(i)
        for w, v in p.items():
            if w in WI:
                if i["kind"] == "ic":
                    t[(i.get("from"), "ic-out", yr(w))] -= num(v)
                    t[(i.get("to"), "ic-in", yr(w))] += num(v)
                else:
                    t[(i.get("e"), i["kind"], yr(w))] += num(v)
    pc[cn] = {"|".join(k): round(v, 1) for k, v in sorted(t.items()) if abs(v) >= 0.05}
inv["cur_pay_entity_kind_year_by_case"] = pc
inv["visible_count_by_case"] = {cn: sum(1 for i in cur if itVis(i, c)) for cn, c in CASES.items()}
inv["never_visible_in_5_cases"] = [i["id"] for i in cur if i["kind"] != "memo" and not vis_set(i)]
R["inventory"] = inv

# ---------------------------------------------------------------- 2. item checks
F = collections.defaultdict(list)   # check -> list of evidence rows


def monday(w):
    try:
        return dt.date.fromisoformat(w).weekday() == 0
    except Exception:
        return False


ids = C(i.get("id") for i in items)
F["dup_id"] = [k for k, n in ids.items() if n > 1]
for i in items:
    iid = i["id"]
    vs = vis_set(i) if i["week"] == CUR else []
    pay = i.get("pay") or {}
    if i.get("e") not in ENTS:
        F["bad_entity"].append(iid)
    if i["kind"] == "ic" and (i.get("from") not in ENTS or i.get("to") not in ENTS):
        F["ic_bad_from_to"].append(iid)
    for w in list(pay) + list((i.get("lcpay") or {})):
        if not monday(w):
            F["non_monday"].append((iid, w))
    if i["week"] == CUR and i["kind"] != "memo":
        out = {w: v for w, v in pay.items() if (w < H0 or w > H1) and abs(num(v)) > 0}
        if out:
            F["outside_horizon"].append((iid, out, vs))
    # split
    sp = i.get("split") or []
    if sp:
        if not pay or not any(abs(num(v)) > 0 for v in pay.values()):
            # empty pay but split has amounts?
            s = sum(num(x) for p in sp for x in (p.get("v") or {}).values() if isinstance(p.get("v"), dict))
            if abs(s) > TOL:
                F["split_without_pay"].append((iid, round(s, 1), vs))
        wks = set(pay) | {w for p in sp if isinstance(p.get("v"), dict) for w in p["v"]}
        diff = {}
        for w in wks:
            a = num(pay.get(w))
            parts = 0.0
            for p in sp:
                if isinstance(p.get("v"), dict):
                    parts += num(p["v"].get(w))
                else:
                    parts += a * num(p.get("sh"))
            if abs(parts - a) > 0.001:
                diff[w] = round(parts - a, 3)
        tot_d = sum(diff.values())
        if diff and (abs(tot_d) > TOL or max(abs(x) for x in diff.values()) > TOL):
            F["split_ne_pay"].append((iid, i["e"], round(tot_d, 2), len(diff), round(sum(num(v) for v in pay.values()), 1), vs))
        shs = [num(p.get("sh")) for p in sp if not isinstance(p.get("v"), dict)]
        if shs and abs(sum(shs) - 1) > 0.001 and not any(isinstance(p.get("v"), dict) for p in sp):
            F["split_share_ne_1"].append((iid, round(sum(shs), 4)))
        # split weeks where entity cash (pay) is zero but a line gets money
        orphan = {w: d for w, d in diff.items() if abs(num(pay.get(w))) < 1e-9}
        if orphan and abs(sum(orphan.values())) > TOL:
            F["split_weeks_not_in_pay"].append((iid, round(sum(orphan.values()), 1), vs))
    elif i["kind"] == "adj" and not pay and not i.get("eline") and i.get("mode") != "idf" and not i.get("disabled"):
        F["adj_empty_no_reason"].append(iid)
    # lcpay * fx
    lc = i.get("lcpay")
    if lc:
        fx = num(i.get("fx"))
        if not fx:
            F["lcpay_without_fx"].append(iid)
        else:
            d = {w: round(num(lc.get(w)) * fx - num(pay.get(w)), 3) for w in set(lc) | set(pay)}
            d = {w: v for w, v in d.items() if abs(v) > TOL}
            if d:
                F["lcpay_fx_ne_pay"].append((iid, round(sum(d.values()), 1), len(d), vs))
    # currency
    ccy = i.get("ccy")
    if i["week"] == CUR:
        dfx = doc.get("fx", {})
        if ccy and ccy != "USD" and i.get("fx") is not None and ccy in dfx and abs(num(i["fx"]) - dfx[ccy]) > 1e-6:
            F["fx_differs_from_week_doc"].append((iid, ccy, i["fx"], dfx[ccy], round(sum(num(v) for v in pay.values()), 1), vs))
        ed_ccy = ent.get(CUR, {}).get("entities", {}).get(i.get("e"), {}).get("ccy")
        if ccy and ed_ccy and ccy != ed_ccy and ccy != "USD":
            F["ccy_ne_entity_ccy"].append((iid, i["e"], ccy, ed_ccy))
        if ccy == "USD" and i.get("fx") not in (None, 1, 1.0):
            F["usd_with_fx_ne_1"].append((iid, i.get("fx")))
    # zero / empty items
    if i["week"] == CUR and i["kind"] not in ("memo",):
        p, how = eff_pay(i)
        z = not p or all(abs(num(v)) < 1e-9 for v in p.values())
        if z and not i.get("disabled") and not i.get("removed") and not re.search(r"replac|remov|superseded|not needed|no longer|zero", (i.get("label", "") + i.get("note", "")), re.I):
            F["unexplained_zero"].append((iid, i["kind"], how, vs))
    # disabled / replaced still paying
    txt = (i.get("label") or "") + " || " + (i.get("note") or "")
    if i["week"] == CUR and pay and any(abs(num(v)) > TOL for v in pay.values()):
        if i.get("disabled") or re.search(r"\b(replaced|removed|superseded|disabled)\b", i.get("label") or "", re.I):
            F["disabled_or_replaced_but_paying"].append((iid, i["kind"], i["e"], round(sum(num(v) for v in pay.values()), 1), vs, (i.get("label") or "")[:140]))
    # 2026 receivables paid in 2027
    if i["week"] == CUR and i["kind"] != "memo":
        if re.search(r"(2026\s*(AR|receivable|invoice)|open AR|overdue|Q4 2026|December 2026|Dec 26)", txt, re.I):
            p27 = {w: v for w, v in pay.items() if w >= "2027-01-01" and num(v) > 0}
            if p27:
                F["ar2026_in_2027_candidates"].append((iid, i["e"], round(sum(num(v) for v in p27.values()), 1), vs, (i.get("label") or "")[:120]))
    # forecast purchases in first 13 weeks
    if i["week"] == CUR and i["kind"] == "adj" and i.get("sec") == "pos":
        p, _ = eff_pay(i)
        w13 = {w: v for w, v in p.items() if H0 <= w <= W13_END and abs(num(v)) > 0}
        lines = {x.get("cl") for x in sp} | {i.get("line")}
        newpo = any(l and ("new-pos" in l or "newpos" in l) for l in lines) or re.search(r"new PO|forecast purchase|stock[- ]need|cover", txt, re.I)
        placed = i.get("line") == "13w-placed" or re.search(r"placed|NetSuite PO|Live POs", i.get("label") or "", re.I)
        if w13 and newpo and not placed:
            neg = sum(num(v) for v in w13.values() if num(v) < 0)
            pos_ = sum(num(v) for v in w13.values() if num(v) > 0)
            F["forecast_purchases_in_first13w"].append((iid, i["e"], round(neg, 1), round(pos_, 1), sorted(w13)[:3], vs, (i.get("label") or "")[:120]))
    # intercompany-looking non-ic items
    if i["week"] == CUR and i["kind"] != "ic" and re.search(r"\b(IC|intercompany|inter-company|transfer|sweep)\b", (i.get("label") or ""), re.I):
        if not re.search(r"Nexxus", i.get("label") or "") and any(abs(num(v)) > TOL for v in pay.values()):
            F["ic_looking_non_ic"].append((iid, i["kind"], i["e"], round(sum(num(v) for v in pay.values()), 1), vs, (i.get("label") or "")[:120]))
    if i["week"] == CUR and i["kind"] == "ic":
        if i.get("to") != "HTL" and not i.get("ovr"):
            F["ic_not_to_htl"].append((iid, i.get("from"), i.get("to"), round(sum(num(v) for v in pay.values()), 1), vs, (i.get("label") or "")[:120]))
        if i.get("from") == "TUT" and any(abs(num(v)) > 0 for v in pay.values()):
            F["ic_from_tut"].append((iid, round(sum(num(v) for v in pay.values()), 1), vs))
        if i.get("e") and i.get("e") != i.get("from") and not i.get("ovr"):
            F["ic_e_ne_from"].append((iid, i.get("e"), i.get("from"), i.get("to")))
        neg = {w: v for w, v in pay.items() if num(v) < 0}
        if neg:
            F["ic_negative_pay"].append((iid, i.get("from"), i.get("to"), round(sum(num(v) for v in neg.values()), 1), vs))
        small = {w: v for w, v in pay.items() if 0 < abs(num(v)) < 50 - 1e-6}
        if small and i.get("src") != "close" and not i.get("ovr"):
            F["ic_sweep_below_50k"].append((iid, small, vs))
    # 2027 changes before 8 Mar 2027
    if i["week"] == CUR and i["kind"] == "adj" and not re.search(r"13w|placed|missingpo|13 weeks", iid + txt, re.I):
        early = {w: v for w, v in (eff_pay(i)[0]).items() if "2027-01-01" <= w < "2027-03-08" and abs(num(v)) > TOL}
        if early and re.search(r"2027|bud27|dn27|up27|h2|q2|top20", iid, re.I):
            F["adj_2027_before_8mar"].append((iid, i["e"], round(sum(num(v) for v in early.values()), 1), vs, (i.get("label") or "")[:110]))

# unrecognised scen values
known = {"scen": {"sale", "nosale", "both", None}, "hscen": {"down", "nodown", "bleed", "up", "base", "harvest", "hold", None},
         "gscen": {"flat", "budget", None}, "nxf": {"keep", "sale", None}}
for k, ok in known.items():
    vals = C(i.get(k) for i in items)
    F["unrecognised_" + k] = [(v, n) for v, n in vals.items() if v not in ok]
levers_in_code = set(re.findall(r'lev(?:er)?\s*===?\s*"(\w+)"', open(os.path.join(FZ, "index.html")).read())) | {"refi", "shopify", "goglobal", "flexport", "nexxus", "hsbc"}
F["unrecognised_lever"] = [(v, n) for v, n in C(i.get("lever") for i in items).items() if v and v not in levers_in_code]
F["dead_hscen_in_current_cases"] = [(i["id"], i.get("hscen"), round(sum(num(v) for v in (i.get("pay") or {}).values()), 1))
                                     for i in cur if i.get("hscen") in ("bleed", "harvest") and (i.get("pay") or {})]
F["hold_items_visible_in_sale"] = [(i["id"], i.get("scen"), vis_set(i)) for i in cur if i.get("hscen") == "hold" and any(c.startswith(("Base", "Up")) for c in vis_set(i))]

# old week tabs: items still carrying pay (only affect their own tab, never the current one)
F["old_tab_items_with_pay"] = C(i["week"] for i in items if i["week"] != CUR and any(abs(num(v)) > 0 for v in (i.get("pay") or {}).values()))
# items of old tab not carried forward although with pay in current horizon
cf = {i.get("carriedFrom") for i in cur}
prev = [i for i in items if i["week"] == "2026-12-07"]
F["w50_not_carried"] = [(i["id"], i["kind"], i["e"], round(sum(num(v) for w, v in (i.get("pay") or {}).items() if w >= H0), 1), (i.get("label") or "")[:100])
                        for i in prev if i["id"] not in cf and i["kind"] not in ("memo",) and abs(sum(num(v) for w, v in (i.get("pay") or {}).items() if w >= H0)) > TOL]
# base exc/tax vs items
base_ids = {b["id"]: b for k in ("exc", "tax") for b in (doc.get("base") or {}).get(k, [])}
cur_ids = {i["id"]: i for i in cur}
F["base_without_item"] = [(k, b.get("label"), b.get("e"), round(sum(num(v) for v in b.get("pay", {}).values()), 1)) for k, b in base_ids.items() if k not in cur_ids]

# ---------------------------------------------------------------- duplicate economic content (same case)
def sig(p, r=1):
    return tuple(sorted((w, round(num(v), r)) for w, v in p.items() if abs(num(v)) >= 0.05))


dups = []
groups = collections.defaultdict(list)
for i in cur:
    if i["kind"] in ("memo",) or (i["kind"] == "upl" and (not i.get("inc") or i.get("removed"))):
        continue
    p, _ = eff_pay(i)
    s = sig(p)
    if not s:
        continue
    key = (i.get("from"), i.get("to")) if i["kind"] == "ic" else i.get("e")
    groups[(str(key), s)].append(i)
for (key, s), L in groups.items():
    if len(L) < 2:
        continue
    for a, b in itertools.combinations(L, 2):
        both = [c for c in VAR if itVis(a, VAR[c]) and itVis(b, VAR[c])]
        dups.append({"a": a["id"], "b": b["id"], "entity": key, "total": round(sum(v for _, v in s), 1), "n_weeks": len(s),
                     "both_visible_in": both, "la": (a.get("label") or "")[:90], "lb": (b.get("label") or "")[:90]})
F["exact_duplicates"] = dups
# near duplicates: same entity, same week set, each amount within 0.5, different signature, both visible in a main case
near = []
bykey = collections.defaultdict(list)
for i in cur:
    if i["kind"] in ("memo", "ic") or (i["kind"] == "upl" and (not i.get("inc") or i.get("removed"))):
        continue
    p, _ = eff_pay(i)
    p = {w: num(v) for w, v in p.items() if abs(num(v)) >= 0.5}
    if p:
        bykey[(i.get("e"), tuple(sorted(p)))].append((i, p))
for k, L in bykey.items():
    for (a, pa), (b, pb) in itertools.combinations(L, 2):
        if sig(pa) == sig(pb):
            continue
        if all(abs(pa[w] - pb[w]) <= TOL for w in pa):
            both = [c for c in VAR if itVis(a, VAR[c]) and itVis(b, VAR[c])]
            near.append({"a": a["id"], "b": b["id"], "e": k[0], "total_a": round(sum(pa.values()), 1), "both_visible_in": both})
F["near_duplicates"] = near
# same-sign opposite: one item exactly cancels another in same case (reversal pair) - informational
canc = []
for (key, s), L in groups.items():
    neg = tuple((w, -v) for w, v in s)
    for i in L:
        for j in groups.get((key, neg), []):
            if i["id"] < j["id"]:
                both = [c for c in CASES if itVis(i, CASES[c]) and itVis(j, CASES[c])]
                if both:
                    canc.append((i["id"], j["id"], round(sum(v for _, v in s), 1), both))
F["exact_reversal_pairs"] = canc

# ---------------------------------------------------------------- Nexxus proceeds per case
nxp = {}
for cn, c in CASES.items():
    t = collections.defaultdict(float)
    for i in cur:
        if (i.get("cat") == "Nexxus proceeds" or re.search(r"Nexxus proceeds", i.get("label") or "", re.I)) and itVis(i, c):
            for w, v in (i.get("pay") or {}).items():
                if i["kind"] == "ic":
                    continue
                t[i["e"] + "|" + w] += num(v)
    nxp[cn] = {k: round(v, 1) for k, v in sorted(t.items()) if abs(v) > 0.05}
    nxp[cn]["_total"] = round(sum(v for k, v in t.items()), 1)
R["nexxus_proceeds_by_case"] = nxp
R["nexxus_weekdoc_consideration"] = doc.get("nexxus", {}).get("consideration")

# funding items (rule: only Joanna enters funding)
R["fund_items"] = [(i["id"], i["e"], i.get("by"), i.get("lever"), i.get("scen"), round(sum(num(v) for v in (i.get("pay") or {}).values()), 1), vis_set(i), (i.get("label") or "")[:80])
                   for i in cur if i["kind"] == "fund" or i.get("cat") in ("Funding", "Capital injection", "Refinancing")]

# ---------------------------------------------------------------- 3. week docs
wk = {}
for wid, d in sorted(weeks.items()):
    r = {}
    fc = d["forecast"]
    n = len(d["weeks"])
    r["n_weeks"] = n
    r["first_last"] = (d["weeks"][0], d["weeks"][-1])
    r["non_monday"] = [w for w in d["weeks"] if not monday(w)]
    r["gaps"] = [(a, b) for a, b in zip(d["weeks"], d["weeks"][1:]) if (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days != 7]
    g_b, g_e, net = fc["bop"], fc["eop"], fc["net"]
    r["grp_bop_ne_prev_eop"] = [(d["weeks"][t], round(g_b[t] - g_e[t - 1], 3)) for t in range(1, n) if abs(g_b[t] - g_e[t - 1]) > TOLW]
    r["grp_eop_bop_ne_net"] = [(d["weeks"][t], round(g_e[t] - g_b[t] - net[t], 3)) for t in range(n) if abs(g_e[t] - g_b[t] - net[t]) > TOLW]
    sec_sum = [sum(s["total"][t] for s in fc["sections"]) for t in range(n)]
    r["net_ne_sum_sections"] = [(d["weeks"][t], round(net[t] - sec_sum[t], 3)) for t in range(n) if abs(net[t] - sec_sum[t]) > TOLW]
    ln = []
    for s in fc["sections"]:
        for t in range(n):
            x = sum(l["v"][t] for l in s["lines"])
            if abs(x - s["total"][t]) > TOLW:
                ln.append((s["id"], d["weeks"][t], round(s["total"][t] - x, 3)))
        for l in s["lines"]:
            if l.get("by"):
                for t in range(n):
                    x = sum(b["v"][t] for b in l["by"])
                    if abs(x - l["v"][t]) > TOLW:
                        ln.append((s["id"] + "/" + l["id"] + "/by", d["weeks"][t], round(l["v"][t] - x, 3)))
    r["section_total_ne_lines"] = ln
    nonop = {"one", "fund"}
    op = [sum(s["total"][t] for s in fc["sections"] if s["id"] not in nonop) for t in range(n)]
    if fc.get("opfcf"):
        r["opfcf_ne_ops_sections"] = [(d["weeks"][t], round(fc["opfcf"][t] - op[t], 3)) for t in range(n) if abs(fc["opfcf"][t] - op[t]) > TOLW]
    E = fc.get("entities") or {}
    eb, ee, ef = [], [], []
    for e, x in E.items():
        for t in range(n):
            if t and abs(x["bop"][t] - x["eop"][t - 1]) > TOLW:
                eb.append((e, d["weeks"][t], round(x["bop"][t] - x["eop"][t - 1], 3)))
            if abs(x["eop"][t] - x["bop"][t] - x["flow"][t]) > TOLW:
                ef.append((e, d["weeks"][t], round(x["eop"][t] - x["bop"][t] - x["flow"][t], 3)))
    r["ent_bop_ne_prev_eop"] = eb
    r["ent_eop_bop_ne_flow"] = ef
    if E:
        r["grp_eop_ne_sum_ent"] = [(d["weeks"][t], round(g_e[t] - sum(x["eop"][t] for x in E.values()), 3)) for t in range(n) if abs(g_e[t] - sum(x["eop"][t] for x in E.values())) > TOLW]
        r["grp_net_ne_sum_flow"] = [(d["weeks"][t], round(net[t] - sum(x["flow"][t] for x in E.values()), 3)) for t in range(n) if abs(net[t] - sum(x["flow"][t] for x in E.values())) > TOLW]
        ob = d.get("openingBank") or {}
        r["openingBank_vs_bop0"] = {e: (ob.get(e), round(E[e]["bop"][0], 3)) for e in E if ob.get(e) is None or abs(ob.get(e, 0) - E[e]["bop"][0]) > TOLW}
        r["openingBank_sum_vs_grp_bop0"] = (round(sum(ob.values()), 3), round(g_b[0], 3))
    # entdetail
    ed = ent.get(wid)
    if ed:
        ce, cl = [], []
        for e, x in ed["entities"].items():
            for t in range(n):
                s = sum(v[t] for v in x["cats"].values() if t < len(v))
                if e in E and abs(s - E[e]["flow"][t]) > TOLW:
                    ce.append((e, d["weeks"][t], round(E[e]["flow"][t] - s, 3)))
            for cat, ls in (x.get("lines") or {}).items():
                cv = x["cats"].get(cat)
                if cv is None:
                    cl.append((e, cat, "lines without cat"))
                    continue
                for t in range(n):
                    s = sum(l["v"][t] for l in ls if t < len(l["v"]))
                    if abs(s - cv[t]) > TOLW:
                        cl.append((e, cat, d["weeks"][t], round(cv[t] - s, 3)))
        r["entdetail_cats_ne_entity_flow"] = ce
        r["entdetail_lines_ne_cat"] = cl
        # entity ic net to zero (group level)
        icn = [(d["weeks"][t], round(sum(x["cats"].get("ic", [0] * n)[t] for x in ed["entities"].values()), 3)) for t in range(n)]
        r["entdetail_ic_not_zero_at_group"] = [z for z in icn if abs(z[1]) > TOLW]
    # Other / rounding lines
    oth = []
    for s in fc["sections"]:
        for l in s["lines"]:
            if re.search(r"other|round|unreconc|balancing|plug|misc", (l.get("label", "") + " " + l["id"]), re.I):
                oth.append((s["id"], l["id"], l.get("label"), round(sum(l["v"]), 1), round(max((abs(v) for v in l["v"]), default=0), 1)))
    if ed:
        for e, x in ed["entities"].items():
            for cat, ls in (x.get("lines") or {}).items():
                for l in ls:
                    if re.search(r"^other|round|unreconc|balancing|plug|misc", l.get("label", ""), re.I):
                        oth.append((e, cat, l.get("label"), round(sum(l["v"]), 1), round(max((abs(v) for v in l["v"]), default=0), 1)))
            cats_with_lines = set((x.get("lines") or {}).keys())
            for cat, v in x["cats"].items():
                if cat not in cats_with_lines and abs(sum(v)) > 0.5:
                    oth.append((e, cat, "<category without line detail>", round(sum(v), 1), round(max(abs(a) for a in v), 1)))
    r["other_rounding_lines"] = oth
    r["cfix"] = [(c.get("sec"), c.get("line"), round(sum(num(v) for v in (c.get("v") or {}).values()), 1), c.get("cashFrom"), (c.get("why") or "")[:160]) for c in d.get("cfix") or []]
    # base items: in forecast 'one'/'tax' sections?
    wk[wid] = r
R["weeks"] = wk

# continuity between consecutive week docs (opening of new doc vs previous doc closing at that week)
cont = []
ws = sorted(weeks)
for a, b in zip(ws, ws[1:]):
    A, B = weeks[a], weeks[b]
    if B["weeks"][0] in A["weeks"]:
        t = A["weeks"].index(B["weeks"][0])
        for e in ENTS:
            ea = A["forecast"].get("entities", {}).get(e)
            eb_ = B["forecast"].get("entities", {}).get(e)
            if ea and eb_:
                cont.append((a, b, e, round(ea["bop"][t], 1), round(eb_["bop"][0], 1), round(eb_["bop"][0] - ea["bop"][t], 1)))
R["version_opening_vs_prev_forecast"] = cont

# scen doc integrity
sc = {}
for sid, s in scen.items():
    d = weeks.get(sid)
    n = len(d["weeks"]) if d else 0
    fcn = (s.get("fc") or {}).get("net") or []
    ent_sum = [sum((x.get("flow") or [0] * n)[t] for x in (s.get("ent") or {}).values()) for t in range(n)]
    secs = (s.get("fc") or {}).get("sections") or {}
    sec_sum = [sum((v.get("total") or [0] * n)[t] for v in secs.values()) for t in range(n)]
    r = {"ents": sorted((s.get("ent") or {}).keys()), "net_total": round(sum(fcn), 1),
         "net_ne_sum_ent_flow": [(d["weeks"][t], round(fcn[t] - ent_sum[t], 3)) for t in range(min(n, len(fcn))) if abs(fcn[t] - ent_sum[t]) > TOLW],
         "net_ne_sum_sections": [(d["weeks"][t], round(fcn[t] - sec_sum[t], 3)) for t in range(min(n, len(fcn))) if abs(fcn[t] - sec_sum[t]) > TOLW],
         "ent_flow_totals": {e: round(sum(x.get("flow") or []), 1) for e, x in (s.get("ent") or {}).items()},
         "ent_cats_ne_flow": []}
    for e, x in (s.get("ent") or {}).items():
        cs = x.get("cats") or {}
        for t in range(n):
            v = sum(c[t] for c in cs.values() if t < len(c))
            if cs and abs(v - (x.get("flow") or [0] * n)[t]) > TOLW:
                r["ent_cats_ne_flow"].append((e, d["weeks"][t], round((x.get("flow") or [0] * n)[t] - v, 3)))
    r["saleOnly"] = s.get("saleOnly")
    sc[sid] = r
R["scen"] = sc
R["settings"] = settings

# ---------------------------------------------------------------- 4. pack history
packs = sorted(glob.glob(os.path.join(ROOT, "packs/load_w51*.json")), key=lambda p: (len(os.path.basename(p)), p))
state, writer, hist = {}, {}, []
first_seen = {}
for p in packs:
    nm = os.path.basename(p)[:-5].replace("load_", "")
    data = rd(p)
    rec = {"pack": nm, "n": len(data), "paths": C(x["path"].split("/")[0] for x in data), "new": [], "overwrite": [], "delta": collections.defaultdict(float),
           "delta_by_case": {c: collections.defaultdict(float) for c in CASES}, "non_item_docs": [x["path"] for x in data if not x["path"].startswith("items/")]}
    for x in data:
        path, dd = x["path"], x["data"]
        if not path.startswith("items/"):
            state[path] = dd
            continue
        iid = path.split("/", 1)[1]
        old = state.get(path)
        if old is None:
            rec["new"].append(iid)
            first_seen[iid] = nm
        else:
            rec["overwrite"].append((iid, writer[path]))
        writer[path] = nm
        op = (old or {}).get("pay") or {}
        npy = (dd or {}).get("pay") or {}
        if dd and dd.get("week") != CUR:
            continue
        for w in set(op) | set(npy):
            dv = num(npy.get(w)) - num(op.get(w))
            if abs(dv) > 1e-9:
                if (dd or old).get("kind") == "ic":
                    continue
                rec["delta"][(dd or old).get("e") + "|" + yr(w)] += dv
        for cn, c in CASES.items():
            vo = old is not None and itVis(old, c)
            vn = dd is not None and itVis(dd, c)
            if dd and dd.get("kind") in ("memo",):
                continue
            for w in set(op) | set(npy):
                dv = (num(npy.get(w)) if vn else 0) - (num(op.get(w)) if vo else 0)
                if abs(dv) > 1e-9:
                    i0 = dd or old
                    if i0.get("kind") == "ic":
                        rec["delta_by_case"][cn][i0.get("from") + "|" + yr(w)] -= dv
                        rec["delta_by_case"][cn][i0.get("to") + "|" + yr(w)] += dv
                    elif i0.get("kind") == "upl" and (not i0.get("inc") or i0.get("removed")):
                        pass
                    else:
                        rec["delta_by_case"][cn][i0.get("e") + "|" + yr(w)] += dv
        state[path] = dd
    rec["delta"] = {k: round(v, 1) for k, v in sorted(rec["delta"].items()) if abs(v) >= 0.5}
    rec["delta_by_case"] = {c: {k: round(v, 1) for k, v in sorted(d.items()) if abs(v) >= 0.5} for c, d in rec["delta_by_case"].items()}
    rec["n_new"], rec["n_overwrite"] = len(rec["new"]), len(rec["overwrite"])
    hist.append(rec)
R["packs"] = [{k: (v if k not in ("new", "overwrite") else v[:400]) for k, v in r.items()} for r in hist]
multi = C()
for r in hist:
    for iid, _ in r["overwrite"]:
        multi[iid] += 1
R["ids_written_by_several_packs"] = {k: v + 1 for k, v in multi.most_common()}
# final pack state vs frozen db
diffs, notinpack = [], []
for path, dd in state.items():
    col, key = path.split("/", 1)
    fz = COLS.get(col, {}).get(key)
    if fz is None:
        diffs.append((path, "in packs, missing in frozen db"))
    elif fz != dd:
        if col == "items":
            a, b = (dd or {}).get("pay") or {}, fz.get("pay") or {}
            dp = round(sum(num(b.get(w)) - num(a.get(w)) for w in set(a) | set(b)), 1)
            ch = sorted(k for k in set(dd) | set(fz) if dd.get(k) != fz.get(k))
            diffs.append((path, "frozen differs from last pack", dp, ch))
        else:
            diffs.append((path, "frozen differs from last pack (non-item doc)"))
R["pack_final_vs_frozen"] = diffs
R["cur_items_not_in_any_pack"] = [(i["id"], i["kind"], i["e"], i.get("by"), round(sum(num(v) for v in (i.get("pay") or {}).values()), 1)) for i in cur if "items/" + i["id"] not in state]
# stacking: active items (same case), same entity + same specific line, first written by different packs, overlapping weeks
stack = []
GEN = {None, "eadj", "13w-placed", "interest", "payroll", "other-opex", "marketing-amz"}
grp = collections.defaultdict(list)
for i in cur:
    if i["kind"] != "adj":
        continue
    p, _ = eff_pay(i)
    if not p or i["id"] not in first_seen:
        continue
    for cl in ({x.get("cl") for x in (i.get("split") or [])} or {i.get("line")}):
        grp[(i["e"], i.get("sec"), cl)].append((i, p))
for (e, sec, cl), L in grp.items():
    for (a, pa), (b, pb) in itertools.combinations(L, 2):
        if first_seen[a["id"]] == first_seen[b["id"]]:
            continue
        ov = set(w for w in pa if abs(num(pa[w])) > TOL) & set(w for w in pb if abs(num(pb[w])) > TOL)
        if not ov:
            continue
        both = [c for c in CASES if itVis(a, CASES[c]) and itVis(b, CASES[c])]
        if not both:
            continue
        sa = sum(num(pa[w]) for w in ov)
        sb = sum(num(pb[w]) for w in ov)
        stack.append({"e": e, "sec": sec, "cl": cl, "a": a["id"], "pa": first_seen[a["id"]], "b": b["id"], "pb": first_seen[b["id"]],
                      "overlap_weeks": len(ov), "sum_a": round(sa, 1), "sum_b": round(sb, 1), "same_sign": (sa > 0) == (sb > 0), "cases": both,
                      "la": (a.get("label") or "")[:100], "lb": (b.get("label") or "")[:100]})
R["stacking_candidates"] = sorted(stack, key=lambda x: -min(abs(x["sum_a"]), abs(x["sum_b"])))

# ---------------------------------------------------------------- extra targeted checks
X = {}
ED = ent[CUR]["entities"]
SD = scen[CUR]["ent"]
# (a) model sweeps (entdetail ic) vs the ic 'ovr' items that are meant to cancel them, per case
sw = {}
for cn, c in CASES.items():
    ns = c["mode"] == "nosale" or c["nx"]
    res = collections.defaultdict(float)
    for e, x in ED.items():
        if e == "HTL":
            continue
        ic = list(x["cats"]["ic"])
        if ns and e in SD and "ic" in (SD[e].get("cats") or {}):
            ic = [a + b for a, b in zip(ic, SD[e]["cats"]["ic"])]
        for t, v in enumerate(ic):
            res[(e, W[t])] += v
    for i in cur:
        if i["kind"] == "ic" and i.get("ovr") and itVis(i, c):
            for w, v in i["pay"].items():
                if i["from"] != "HTL":
                    res[(i["from"], w)] -= v
                if i["to"] != "HTL":
                    res[(i["to"], w)] += v
    sw[cn] = {f"{e}|{w}": round(v, 1) for (e, w), v in sorted(res.items()) if abs(v) > TOL}
X["model_sweep_residual_after_ovr"] = sw
# (b) Joanna's Amazon-brands file (inputs/up22/her.json) vs Downside lines after items (ONC/KGP/BOB), and first-13-week POs
try:
    HER = rd(os.path.join(ROOT, "inputs/up22/her.json"))
except Exception:
    HER = None
MAPK = {"cobros": ["Amazon receipts (net of Amazon fees)", "Opening receivables collected", "DTC receipts", "B2B receipts"],
        "mkt": ["Amazon PPC", "DTC marketing", "B2B marketing"],
        "pos": ["Live POs - Balance", "Live POs - Freight & Duty", "New POs - Deposit", "New POs - Balance", "New POs - Freight & Duty"]}
TUTL = ("onc-tutti-amz-eu", "bob-tutti-amz-us", "onc-tutti-ppc-eu", "bob-tutti-ppc-us", "onc-ic-tut-stock-eu", "bob-ic-tut-stock-us")


def sec_lines_after_items(e, sec, c, ns, w0, w1):
    """own lines of entity/section (excl. FXPC and Tutti items) summed over weeks w0..w1, model + visible items"""
    L = ED[e]["lines"].get(sec, [])
    vals = [l["v"][:] for l in L]
    labs = [l["label"] for l in L]
    if ns:
        for d in (SD.get(e, {}).get("lines", {}) or {}).get(sec, []):
            if d.get("i") is not None and d["i"] < len(vals):
                vals[d["i"]] = [a + b for a, b in zip(vals[d["i"]], d["d"])]
            else:
                vals.append(d["d"][:])
                labs.append(d["label"])
    tot = 0.0
    for v, l in zip(vals, labs):
        if l.startswith("FXPC"):
            continue
        tot += sum(v[t] for t, w in enumerate(W) if w0 <= w <= w1)
    for i in cur:
        if i.get("e") != e or i["kind"] != "adj" or i.get("sec") != sec or not itVis(i, c) or i.get("line") in TUTL:
            continue
        p, _ = eff_pay(i)
        parts = i.get("split") or [{"el": (i.get("eline") or {}).get("label", ""), "sh": 1}]
        for P in parts:
            if (P.get("el") or "").startswith("FXPC"):
                continue
            srcp = P["v"] if isinstance(P.get("v"), dict) else {w: v * num(P.get("sh")) for w, v in p.items()}
            tot += sum(v for w, v in srcp.items() if w0 <= w <= w1)
    return tot


if HER:
    hr = {}
    for e in ("ONC", "KGP", "BOB"):
        for sec in ("cobros", "mkt", "pos"):
            f_all = sum(v for k in MAPK[sec] for w, v in HER[e].get(k, {}).items() if "2026-12-28" <= w <= H1)
            f13 = sum(v for k in MAPK[sec] for w, v in HER[e].get(k, {}).items() if "2026-12-28" <= w <= W13_END)
            m_all = sec_lines_after_items(e, sec, CASES["Down"], True, "2026-12-28", H1)
            m13 = sec_lines_after_items(e, sec, CASES["Down"], True, "2026-12-28", W13_END)
            b13 = sec_lines_after_items(e, sec, CASES["BaseOn"], False, "2026-12-28", W13_END)
            hr[f"{e}|{sec}"] = {"file_28Dec_27Dec": round(f_all, 1), "down_lines_28Dec_27Dec": round(m_all, 1), "diff": round(m_all - f_all, 1),
                                "file_first13w": round(f13, 1), "down_first13w": round(m13, 1), "baseOn_first13w": round(b13, 1),
                                "down_minus_baseOn_first13w": round(m13 - b13, 1)}
    X["herdn_vs_file_v3"] = hr
# (c) 2027 assumption items paying before 8 Mar 2027, net per case and entity
pre = {}
for cn, c in CASES.items():
    t = collections.defaultdict(float)
    for i in cur:
        if i["kind"] != "adj" or not itVis(i, c):
            continue
        if re.search(r"13w|missingpo|nspo|herdn|fxfrt|fxpc|fxclean|eln-eom|ydup|uplift-clean", i["id"]):
            continue
        if not re.search(r"bud27|dn27|up27|nos27|flat27|q2amz|h2|top20|growth|ppc16|pc3cal|stockneed|cover|mkt-bud27|ilt-bud27|act26|amz25|amz35|pace26", i["id"]):
            continue
        p, _ = eff_pay(i)
        for w, v in p.items():
            if "2027-01-01" <= w < "2027-03-08":
                t[i["e"]] += num(v)
    pre[cn] = {k: round(v, 1) for k, v in sorted(t.items()) if abs(v) > 0.5}
    pre[cn]["_total"] = round(sum(t.values()), 1)
X["assumption_items_2027_before_8Mar_net_by_case"] = pre
# (d) timing items: decision or forecast week outside the tab horizon (one leg silently dropped)
X["tim_leg_outside_horizon"] = [(i["id"], i.get("amt"), i.get("fcw"), i.get("w"), i.get("pay"), vis_set(i)) for i in cur if i["kind"] == "tim"
                                and ((i.get("w") and i["w"] not in ("x",) and i["w"] not in WI) or (i.get("fcw") and i["fcw"] not in WI))]
# (e) base exc/tax amounts vs the carried items with the same id
bd = []
for k, b in base_ids.items():
    it = cur_ids.get(k)
    if it is None:
        continue
    a = sum(num(v) for v in (b.get("pay") or {}).values())
    c_ = sum(num(v) for v in (it.get("pay") or {}).values())
    if abs(a - c_) > TOL:
        bd.append((k, b.get("label"), b.get("e"), round(a, 1), round(c_, 1), round(c_ - a, 1), (it.get("note") or "")[:120]))
X["base_vs_item_amount_changes"] = bd
# (f) group consolidated sections vs sum of entity categories (current tab)
gs = {}
for s in doc["forecast"]["sections"]:
    es = [sum(ED[e]["cats"].get(s["id"], [0] * len(W))[t] for e in ED) for t in range(len(W))]
    d = [s["total"][t] - es[t] for t in range(len(W))]
    gs[s["id"]] = {"sum_diff": round(sum(d), 1), "weeks_off": sum(1 for x in d if abs(x) > TOL)}
X["group_section_minus_sum_entity_cats"] = gs
X["entity_eop_bop_minus_entdetail_cats"] = [(e, W[t], round(doc["forecast"]["entities"][e]["eop"][t] - doc["forecast"]["entities"][e]["bop"][t] - sum(v[t] for v in ED[e]["cats"].values()), 3))
                                            for e in ED for t in range(len(W)) if abs(doc["forecast"]["entities"][e]["eop"][t] - doc["forecast"]["entities"][e]["bop"][t] - sum(v[t] for v in ED[e]["cats"].values())) > TOLW]
# (g) cross-check of the visibility re-implementation against the dashboard engine output (baseline/wk51_v189 items_visible)
BL = {"BaseOff": "case_Base_NexxusOff", "UpOff": "case_Upside_NexxusOff", "BaseOn": "case_Base_NexxusOn", "UpOn": "case_Upside_NexxusOn", "Down": "case_Downside"}
xc, mins = {}, {}
for cn, f in BL.items():
    p = os.path.join(ROOT, "baseline/wk51_v189", f + ".json")
    if not os.path.exists(p):
        continue
    bl = rd(p)["weekly"]
    iv = {x["id"] for x in bl["items_visible"]}
    mine = {i["id"] for i in cur if itVis(i, CASES[cn])}
    xc[cn] = {"engine_visible_nonzero": len(iv), "engine_not_in_mine": sorted(iv - mine),
              "mine_not_engine_with_nonzero_net_pay": sorted(i["id"] for i in cur if i["id"] in mine - iv and i["kind"] != "memo" and abs(sum(num(v) for v in (eff_pay(i)[0]).values())) > TOL)}
    bw = bl["weeks"]
    m = {}
    for e, x in bl["entities"].items():
        mn = 250 if e == "SMO" else num(settings.get("entityMin"))
        below = [(bw[k], round(v, 1)) for k, v in enumerate(x["closing"]) if v < mn - 0.5]
        if below:
            m[e] = {"weeks_below_min": len(below), "first": below[0][0], "lowest": min(below, key=lambda z: z[1])}
    g = bl["group_closing"]
    m["_group"] = {"min": round(min(g), 1), "week": bw[g.index(min(g))], "weeks_below_4000": sum(1 for v in g if v < num(settings.get("minCash")))}
    mins[cn] = m
X["visibility_crosscheck_vs_engine"] = xc
X["engine_minimum_breaches"] = mins
R["targeted"] = X

R["findings_raw"] = {k: v for k, v in F.items()}
R["counts"] = {k: len(v) for k, v in F.items()}


def dflt(o):
    if isinstance(o, (set, tuple)):
        return list(o)
    if isinstance(o, collections.Counter):
        return dict(o)
    return str(o)


with open(OUT, "w") as f:
    json.dump(R, f, indent=1, default=dflt, sort_keys=False)
print("manifest failures:", len(bad))
print("check counts:")
for k, v in sorted(R["counts"].items()):
    print(f"  {k:40s} {v}")
for wid, r in wk.items():
    print(wid, {k: (len(v) if isinstance(v, (list, dict)) else v) for k, v in r.items()})
print("written", OUT)
