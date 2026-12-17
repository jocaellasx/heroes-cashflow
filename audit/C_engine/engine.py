#!/usr/bin/env python3
"""Workstream C - independent weekly direct-cash engine for Heroes Cash Flow (frozen v189 db).

Run with `python3 -I engine.py [db_dir] [out.json]`.  Standard library only.

Design (deliberately NOT a translation of the page's C()/scenDoc()/elPays()):
  * Everything is turned into a LEDGER: one row per (entity, week, category, line, source, ref, amount),
    + = cash into the entity, USD'000.
  * Sources:
      opening      bank opening per entity (weeks.openingBank, 11 Dec 2026) - a balance, not a flow
      model        her model, entity line by line (entdetail.lines), plus a 'model-unallocated' row where the
                   category total differs from the sum of its lines (categories without lines: one/ic/...)
      nosale-delta scen/<week>.ent deltas (category level, with line detail) - only in no-sale worlds
      base-reversal minus each entry of weeks.base.exc / base.tax (the model one-offs/tax that items replace)
      item         every visible item's pay (adj/exc/tax/fund/upl-included/tim); ic items as two legs
      eline        line assumptions (man/rule/set): target value minus the case's model line, recomputed here
      idf          HSBC ID facility: draws minus repayment from the financed collections, recomputed here
  * Closing(entity, w) = opening(entity) + sum of all ledger rows of that entity up to and including w.
    Group = sum of the entities.  Nothing is taken from the model's stored eop/bop/net (they are only checked).
The places where the JS had to be read to learn what a field MEANS are listed in SEMANTICS_FROM_JS.
"""
import json, math, os, sys, glob, copy, datetime as dt
from collections import defaultdict

ENTS = ["TUT", "ILT", "SMO", "ONC", "KGP", "BOB", "HTL"]
NX_ENTS = {"ONC", "KGP", "BOB"}
CUR = "2026-12-14"
CATS = ["cobros", "pos", "mkt", "log", "opex", "int", "tax", "oth", "one", "ic", "fund"]
KIND_CAT = {"exc": "one", "tax": "tax", "fund": "fund", "upl": "fund"}   # adj / tim use their own `sec`

SEMANTICS_FROM_JS = [
    "S1 item kinds: exc->one-off section, tax->tax, fund and included uplift (upl inc && !removed)->Funding, adj/tim->item.sec, ic->two legs (from -a, to +a), memo->never cash (C(), SEC_FOR, fundIts).",
    "S2 visibility fields scen/hscen/gscen/lever/leverOff/nxf/saleOnly and the Nexxus-off rule (ONC/KGP/BOB, ic touching them, and HTL non-ic non-lever items follow the Downside) (itVis, hHid, lvHid, gHidIn, nxSide, saleOnly).",
    "S3 a no-sale world = sale model + scen/<week> deltas (cats and lines by index l.i, unmatched lines appended); applied in Downside AND in Base/Upside with Nexxus off (scenSync: ns = nosale || nxOffNow).",
    "S4 weeks.base.exc/tax are model one-offs already inside her model and are reversed (sign -1) because items replace them (C()).",
    "S5 eline items carry no pay; the cash effect = assumption - model line: man = typed USD value in week w; rule = schedule between start/end (amt 0 => line set to 0), typed weeks win; set = weekly USD values, typed weeks and rule range win; line located by idx+label, else unique label, else no effect (elPays, elIdx, ruleSched).",
    "S6 HSBC ID facility (mode idf): balance bal*fx, weekly draw draws[w]*fx, repayment = min(balance, financed collections of that week) where financed collections = model lines listed in idf.lines + eline changes to them (not split-adj changes) (elPays idf block).",
    "S7 items only belong to their own tab (item.week == doc id); pay keys that are not horizon weeks are ignored by the page (C(): indexOf<0 -> continue).",
    "S8 timing items: stored pay is what counts; timPay(amt,fcw,w,type) explains how pay was built (used here only as a consistency test).",
    "S9 case definitions: Base = sale,!up; Upside = sale,up; Downside = nosale (harv false); levers default off; growth fixed 'budget' (CASES, __cfTest, GROW_FIXED).",
    "S10 minimums: settings.entityMin (200), SMO max(250,min), group minCash 4000; TUT never donates (entMin, NO_DONOR, RULES.md).",
]


# ----------------------------------------------------------------------------------------------- loading
def _rd(p):
    with open(p) as f:
        return json.load(f)


def load_db(db):
    D = {}
    D["week"] = _rd(os.path.join(db, "weeks", CUR + ".json"))
    D["ed"] = _rd(os.path.join(db, "entdetail", CUR + ".json"))
    sp = os.path.join(db, "scen", CUR + ".json")
    D["scen"] = _rd(sp) if os.path.exists(sp) else None
    D["settings"] = _rd(os.path.join(db, "settings", "main.json"))
    items = []
    for f in sorted(glob.glob(os.path.join(db, "items", "*.json"))):
        it = _rd(f)
        if not it.get("id"):
            it["id"] = os.path.basename(f)[:-5]
        items.append(it)
    D["items_all"] = items
    D["items"] = [i for i in items if i.get("week") == CUR]
    D["weeks"] = list(D["week"]["weeks"])
    return D


# ----------------------------------------------------------------------------------------------- cases
def make_case(name, view, nexxus=False, levers=None):
    """view: 'base' | 'up' | 'down'.  nexxus only meaningful for base/up."""
    lv = {"refi": False, "shopify": False, "goglobal": False, "flexport": False, "hsbc": False}
    lv.update(levers or {})
    return {"name": name, "view": view, "nexxus": bool(nexxus) and view != "down", "lev": lv}


CASES = [make_case("Base_NexxusOff", "base"), make_case("Upside_NexxusOff", "up"),
         make_case("Base_NexxusOn", "base", True), make_case("Upside_NexxusOn", "up", True),
         make_case("Downside", "down")]


def _nexxus_side(it):
    if it.get("kind") == "ic":
        return it.get("from") in NX_ENTS or it.get("to") in NX_ENTS
    if it.get("e") in NX_ENTS:
        return True
    return it.get("e") == "HTL" and not it.get("lever") and not str(it.get("id", "")).startswith("w50-exc-slt-bonus")


def _sale_only(it, scen):
    s = it.get("scen")
    if s == "sale":
        return True
    if not scen or s == "both":
        return False
    so = scen.get("saleOnly") or {}
    if (it.get("cat") or "") in (so.get("cats") or []):
        return True
    lab = it.get("label") or ""
    if any(lab.startswith(x) for x in (so.get("labels") or [])):
        return True
    if any(str(it.get("id", "")).startswith(x) for x in (so.get("prefixes") or [])):
        return True
    return bool(so.get("amzPayroll")) and it.get("kind") == "adj" and lab.startswith("Payroll - Amazon")


# which hscen tags each world accepts (None/'' and unknown tags are accepted everywhere)
_HSCEN_OK = {"down": {"down", "hold"}, "base": {"nodown", "base", "hold"}, "up": {"nodown", "up", "hold"}}
_HSCEN_KNOWN = {"down", "nodown", "base", "up", "hold", "bleed", "harvest"}


def world_of(it, case):
    if case["view"] == "down":
        return "down"
    if not case["nexxus"] and _nexxus_side(it):
        return "down"
    return case["view"]


def visible(it, case, scen):
    if it.get("kind") == "memo":
        return False
    if it.get("gscen") == "flat":                       # growth fixed at budget
        return False
    lv = case["lev"]
    if it.get("lever") and not lv.get(it["lever"]):
        return False
    if it.get("leverOff") and lv.get(it["leverOff"]):
        return False
    if it.get("nxa"):  # 17 Dec: "off" = only Base/Upside with Nexxus off; "notoff" = hidden there
        off = case["view"] != "down" and not case["nexxus"]
        if it["nxa"] == "off":
            return off
        if off:
            return False
    if it.get("nxf"):
        keep_fx = case["view"] != "down" and not case["nexxus"] and not lv.get("flexport")
        if (it["nxf"] == "keep") != keep_fx:
            return False
    w = world_of(it, case)
    h = it.get("hscen")
    if h and h in _HSCEN_KNOWN and h not in _HSCEN_OK[w]:
        return False
    if w == "down":
        return it.get("scen") == "nosale" or not _sale_only(it, scen)
    return it.get("scen") != "nosale"


def nosale_world(case):
    return case["view"] == "down" or not case["nexxus"]


# ----------------------------------------------------------------------------------------------- ledger
class Ledger:
    def __init__(self, weeks):
        self.W = weeks
        self.ix = {w: i for i, w in enumerate(weeks)}
        self.rows = []          # (entity, week_idx, cat, line, source, ref, amount)
        self.dropped = []       # (source, ref, entity, week, amount) for pay keys outside the horizon
        self.opening = {e: 0.0 for e in ENTS}

    def add(self, e, week, cat, line, src, ref, amt):
        if not amt:
            return
        i = self.ix.get(week) if isinstance(week, str) else week
        if i is None:
            self.dropped.append((src, ref, e, week, amt))
            return
        self.rows.append((e, i, cat, line, src, ref, float(amt)))


def case_lines(D, case):
    """entity -> cat -> list of {'label','v'} model lines and cat totals for this case (no-sale deltas applied)."""
    E = copy.deepcopy(D["ed"]["entities"])
    if nosale_world(case) and D["scen"]:
        for e, d in (D["scen"].get("ent") or {}).items():
            if e not in E:
                continue
            for c, v in (d.get("cats") or {}).items():
                base = E[e]["cats"].get(c) or [0.0] * len(v)
                E[e]["cats"][c] = [a + b for a, b in zip(base, v)]
            for c, arr in (d.get("lines") or {}).items():
                L = E[e].setdefault("lines", {}).setdefault(c, [])
                for l in arr:
                    if l.get("i") is not None and l["i"] < len(L):
                        L[l["i"]]["v"] = [a + b for a, b in zip(L[l["i"]]["v"], l["d"])]
                    else:
                        L.append({"label": l.get("label"), "v": list(l["d"]), "scen": 1})
    return E


def _find_line(E, e, cat, ref):
    L = ((E.get(e) or {}).get("lines") or {}).get(cat) or []
    k = ref.get("idx")
    if isinstance(k, int) and 0 <= k < len(L) and L[k].get("label") == ref.get("label"):
        return k
    hits = [i for i, l in enumerate(L) if l.get("label") == ref.get("label")]
    return hits[0] if len(hits) == 1 else -1


def eline_effects(D, case, E, items, W):
    """Recompute line assumptions: returns {item_id: {week: delta}} and per-line delta arrays (for the idf)."""
    n = len(W)
    groups = defaultdict(list)
    for it in items:
        if it.get("kind") == "adj" and it.get("eline"):
            k = _find_line(E, it["e"], it["eline"]["cat"], it["eline"])
            groups[(it["e"], it["eline"]["cat"], k)].append(it)
    eff, line_delta, unmatched = {}, {}, []
    for (e, cat, k), its in groups.items():
        if k < 0:
            for it in its:
                eff[it["id"]] = {}
                unmatched.append(it["id"])
            continue
        model = E[e]["lines"][cat][k]["v"]
        target = [None] * n                     # assumption value by week, None = leave the model
        typed = {}
        for it in its:
            if it.get("mode") == "man" and it.get("w") in W:
                typed[W.index(it["w"])] = (it["id"], float(it.get("val") or 0))
        rule = next((it for it in its if it.get("mode") == "rule"), None)
        sett = next((it for it in its if it.get("mode") == "set"), None)
        owner = [None] * n
        if sett:
            for w, v in (sett.get("set") or {}).items():
                if w in W:
                    target[W.index(w)] = float(v or 0); owner[W.index(w)] = sett["id"]
        if rule:
            r = rule["rule"]
            if r.get("start") in W and r.get("end") in W and W.index(r["end"]) >= W.index(r["start"]):
                sched = rule_schedule(r, W)
                for i in range(W.index(r["start"]), W.index(r["end"]) + 1):
                    target[i] = sched.get(W[i], 0.0); owner[i] = rule["id"]
        for i, (iid, v) in typed.items():
            target[i] = v; owner[i] = iid
        ld = [0.0] * n
        for it in its:
            eff.setdefault(it["id"], {})
        for i in range(n):
            if target[i] is None:
                continue
            d = round(target[i] - float(model[i] or 0), 3)
            if d:
                eff[owner[i]][W[i]] = d
                ld[i] += d
        line_delta[(e, cat, k)] = ld
    return eff, line_delta, unmatched


def rule_schedule(r, W):
    """Only weekly/2-weekly rules exist in WK51 (all amt 0).  Other frequencies are not reconstructed (flagged)."""
    fx = 1.0 if r.get("ccy") == "USD" else float(r.get("fx") or 0)
    amt = abs(float(r.get("amt") or 0)) * fx
    if not amt:
        return {}
    freq = r.get("freq")
    i0, i1 = W.index(r["start"]), W.index(r["end"])
    if freq in ("W", "2W"):
        st = 1 if freq == "W" else 2
        return {W[i]: round(r.get("sign", 1) * amt, 3) for i in range(i0, i1 + 1, st)}
    if freq == "1":
        return {r["start"]: round(r.get("sign", 1) * amt, 3)}
    raise NotImplementedError("rule freq %s not reconstructed independently" % freq)


def idf_cash(it, E, line_delta, W):
    f = it.get("idf") or {}
    fx = float(f.get("fx") or 1)
    owed = float(f.get("bal") or 0) * fx
    lines = []
    for ref in f.get("lines") or []:
        k = _find_line(E, it["e"], f.get("cat"), ref)
        if k >= 0:
            v = E[it["e"]]["lines"][f["cat"]][k]["v"]
            ld = line_delta.get((it["e"], f["cat"], k)) or [0.0] * len(W)
            lines.append([float(v[i] or 0) + ld[i] for i in range(len(W))])
    out, sched = {}, []
    for i, w in enumerate(W):
        draw = float((f.get("draws") or {}).get(w) or 0) * fx
        owed += draw
        financed = sum(l[i] for l in lines)
        rep = min(max(0.0, owed), max(0.0, financed))
        owed -= rep
        if round(draw - rep, 3):
            out[w] = round(draw - rep, 3)
        sched.append({"w": w, "draw": draw, "repay": rep, "owed": owed})
    return out, sched


def build(D, case, extra_items=None, drop_ids=None, patch=None, opening_override=None):
    W = D["weeks"]
    n = len(W)
    L = Ledger(W)
    wk = D["week"]
    for e in ENTS:
        L.opening[e] = float((wk.get("openingBank") or {}).get(e) or 0)
    if opening_override:
        L.opening.update(opening_override)
    E = case_lines(D, case)
    # model: line by line, plus unallocated remainder to the category total
    for e in ENTS:
        cats = E[e]["cats"]
        lines = E[e].get("lines") or {}
        for c, tot in cats.items():
            ls = lines.get(c) or []
            for i in range(n):
                s = 0.0
                for j, l in enumerate(ls):
                    v = float(l["v"][i] or 0)
                    if v:
                        L.add(e, i, c, l.get("label"), "model", "%s|%s|%d" % (e, c, j), v)
                        s += v
                rem = float(tot[i] or 0) - s
                if abs(rem) > 1e-9:
                    L.add(e, i, c, "(category total without line detail)", "model-unallocated", "%s|%s" % (e, c), rem)
    # base reversal
    for k in ("exc", "tax"):
        for b in (wk.get("base") or {}).get(k) or []:
            for w, v in (b.get("pay") or {}).items():
                L.add(b.get("e"), w, KIND_CAT[k], b.get("label"), "base-reversal", b.get("id"), -float(v or 0))
    # items
    items = [copy.deepcopy(i) for i in D["items"] if i["id"] not in set(drop_ids or [])]
    if patch:
        for it in items:
            if it["id"] in patch:
                it.update(patch[it["id"]])
    items += [copy.deepcopy(i) for i in (extra_items or [])]
    vis = [it for it in items if visible(it, case, D["scen"])]
    eff, line_delta, unmatched = eline_effects(D, case, E, vis, W)
    idf_sched = {}
    for it in vis:
        k = it.get("kind")
        if k == "upl" and (not it.get("inc") or it.get("removed")):
            continue
        if k == "ic":
            for w, v in (it.get("pay") or {}).items():
                a = float(v or 0)
                L.add(it.get("from"), w, "ic", "IC out to " + str(it.get("to")), "item-ic", it["id"], -a)
                L.add(it.get("to"), w, "ic", "IC in from " + str(it.get("from")), "item-ic", it["id"], a)
            continue
        cat = it.get("sec") if k in ("adj", "tim") else KIND_CAT.get(k)
        if k == "adj" and it.get("mode") == "idf":
            pay, idf_sched[it["id"]] = idf_cash(it, E, line_delta, W)
            src = "idf"
        elif k == "adj" and it.get("eline"):
            pay, src = eff.get(it["id"], {}), "eline"
        else:
            pay, src = it.get("pay") or {}, "item"
        for w, v in pay.items():
            L.add(it.get("e"), w, cat, it.get("label"), src, it["id"], float(v or 0))
    return {"ledger": L, "visible": [i["id"] for i in vis], "eline_unmatched": unmatched, "idf": idf_sched,
            "eline": eff, "lines": E}


# ----------------------------------------------------------------------------------------------- roll-up
def roll(res):
    L = res["ledger"]
    n = len(L.W)
    flow = {e: defaultdict(lambda: [0.0] * n) for e in ENTS}
    for e, i, c, line, src, ref, a in L.rows:
        flow.setdefault(e, defaultdict(lambda: [0.0] * n))[c][i] += a
    ent = {}
    for e in flow:
        tot = [sum(flow[e][c][i] for c in flow[e]) for i in range(n)]
        op, cl = [], []
        x = L.opening.get(e, 0.0)
        for i in range(n):
            op.append(x); x += tot[i]; cl.append(x)
        ent[e] = {"opening": op, "closing": cl, "net": tot, "cats": {c: v for c, v in flow[e].items()}}
    g_open = [sum(ent[e]["opening"][i] for e in ent) for i in range(n)]
    g_close = [sum(ent[e]["closing"][i] for e in ent) for i in range(n)]
    g_net = [sum(ent[e]["net"][i] for e in ent) for i in range(n)]
    return {"weeks": L.W, "entities": ent, "group": {"opening": g_open, "closing": g_close, "net": g_net}}


def periods(R, W):
    """Weekly -> monthly (by week-start month, the page convention) -> annual; with opening/closing per period."""
    out = {}
    keys = {"month": lambda w: w[:7], "year": lambda w: w[:4]}
    for kind, kf in keys.items():
        per = {}
        for scope, obj in [("group", R["group"])] + [(e, R["entities"][e]) for e in R["entities"]]:
            d = {}
            for i, w in enumerate(W):
                k = kf(w)
                if k not in d:
                    d[k] = {"opening": obj["opening"][i], "flows": 0.0}
                d[k]["flows"] += obj["net"][i]
                d[k]["closing"] = obj["closing"][i]
            per[scope] = d
        out[kind] = per
    return out


# ----------------------------------------------------------------------------------------------- auto sweeps (16 Dec)
# Dashboard v190+ computes the month-end sweeps itself (AUTO_SW_FROM = WK51). The frozen v189 page did not: tests.py sets AUTO_SW = False.
AUTO_SW = os.environ.get("C_AUTO_SW", "1") == "1"


def auto_sweeps(res, D):
    """Independent implementation of the month-end sweep rule (RULES.md, Joanna 8 Dec / questionnaire 2.1):
    1) her model's own intercompany lines (category 'ic' of the entity lines) are taken out;
    2) at every month-end week (from week 1), each entity except HTL and TUT sweeps to HTL
       floor((lowest later pre-sweep closing - sweeps already made - minimum) / fx / 10) * 10 in its currency,
       only if >= 50k USD; never after a 'close' sweep of that entity; minimum 200k (SMO 250k)."""
    L = res["ledger"]; W = L.W; n = len(W); E = res["lines"]
    for e in ENTS:
        ic = (E.get(e) or {}).get("cats", {}).get("ic")
        if ic:
            for i in range(n):
                v = float(ic[i] or 0)
                if abs(v) > 1e-9:
                    L.add(e, i, "ic", "her model IC taken out", "sys-icx", e, -v)
    R = roll(res)
    me = [i for i in range(1, n) if i == n - 1 or W[i + 1][:7] != W[i][:7]]
    emin = float((D["settings"] or {}).get("entityMin") or 200)
    fxs = {e: float(((D["ed"].get("entities") or {}).get(e) or {}).get("fx") or 1) for e in ENTS}
    out = {}
    for e in ENTS:
        if e in ("HTL", "TUT"):
            continue
        mn = max(250.0, emin) if e == "SMO" else emin
        fx = fxs[e] or 1.0
        p = R["entities"][e]["closing"]
        ci = n
        for it in D["items"]:
            if it.get("kind") == "ic" and it.get("src") == "close" and it.get("from") == e and it["id"] in res["visible"]:
                for w, v in (it.get("pay") or {}).items():
                    if w in W and float(v or 0) and W.index(w) < ci:
                        ci = W.index(w)
        end = min(n - 1, ci)
        suf = [float("inf")] * n
        for i in range(end, -1, -1):
            suf[i] = min(p[i], suf[i + 1] if i < end else float("inf"))
        done = 0.0
        for k in me:
            if k >= ci:
                continue
            room = suf[k] - done - mn
            lc = math.floor(room / fx / 10) * 10 if room > 0 else 0
            if lc * fx < 50:
                continue
            u = round(lc * fx * 1000) / 1000
            done += u
            L.add(e, k, "ic", "auto sweep to HTL", "sys-sw", e, -u)
            L.add("HTL", k, "ic", "auto sweep from " + e, "sys-sw", e, u)
            out.setdefault(e, {})[W[k]] = u
    return out


def run_case(D, case, **kw):
    res = build(D, case, **kw)
    sweeps = auto_sweeps(res, D) if AUTO_SW else {}
    R = roll(res)
    R["sweeps"] = sweeps
    R["periods"] = periods(R, D["weeks"])
    R["visible"] = res["visible"]
    R["eline_unmatched"] = res["eline_unmatched"]
    R["dropped"] = res["ledger"].dropped
    R["idf"] = res["idf"]
    R["_res"] = res
    return R


def main():
    db = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frozen_v189", "db")
    out = sys.argv[2] if len(sys.argv) > 2 else None
    D = load_db(db)
    res = {}
    for c in CASES:
        R = run_case(D, c)
        res[c["name"]] = {"weeks": R["weeks"], "group_closing": R["group"]["closing"],
                          "entities": {e: {"closing": v["closing"], "cats": v["cats"]} for e, v in R["entities"].items()},
                          "visible_items": len(R["visible"]), "dropped_outside_horizon": R["dropped"]}
        print(c["name"], "group closing", R["weeks"][-1], round(R["group"]["closing"][-1], 1),
              "low", round(min(R["group"]["closing"]), 1), "visible", len(R["visible"]))
    if out:
        with open(out, "w") as f:
            json.dump(res, f)


if __name__ == "__main__":
    main()
