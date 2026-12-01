#!/usr/bin/env python3
"""
SafeSkin: reference matcher, unit tests and evaluation script.  (Python 3, standard library only)

Usage
  python test_safeskin.py                       run the built-in unit tests
  python test_safeskin.py --eval labels.csv     evaluate on your annotated label set
  python test_safeskin.py --rules path/to/rules_v2.json ...

The matcher follows "matching_policy" and "context_question" in rules_v2.3.json.

OCR CONFIRMATION CONTRACT (v2.3):
  norm() is a pure text helper used AFTER the user has confirmed the ingredient text.
  In the real app:
    1. Show raw OCR text to the user.
    2. Optionally suggest corrections (0/O, 1/l, etc.).
    3. User edits / confirms.
    4. Only then call check(confirmed_text, ...).
  Never call check() on unconfirmed raw OCR if you claim user-confirmed normalisation.

Your teammate can port check() to the app, or call this file's logic as a reference.
Educational prototype: not a medical device.
"""
import argparse
import csv
import difflib
import json
import re
import sys
from pathlib import Path

DEFAULT_RULES = Path(__file__).with_name("rules_v2.3.json")
SUFFIXES = {"bp", "usp", "ip", "ep", "nf"}
FUZZY_MIN_LEN = 8
FUZZY_THRESHOLD = 0.88


# ---------------------------------------------------------------- matcher
def load_rules(path=DEFAULT_RULES):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def norm(text):
    """Lowercase, split into list items, drop punctuation and pharmacopoeia suffixes."""
    t = (text or "").lower().replace("\u2019", "'")
    t = re.sub(r"[\n;|]", ",", t)
    t = re.sub(r"[^a-z0-9,]+", " ", t)
    items = []
    for it in t.split(","):
        toks = [w for w in it.split() if w not in SUFFIXES]
        if toks:
            items.append(" ".join(toks))
    return items


def _joined(items):
    return ", ".join(items)


def check(text, has_panel=True, prescribed="no", data=None):
    """Return {'flags': [...], 'top_category': str}. prescribed: 'yes' | 'no' | 'not_sure'."""
    data = data or load_rules()
    rules = {r["id"]: r for r in data["rules"]}
    order = data["matching_policy"]["priority_order"]
    ptext = data["context_question"]["prescribed_text"]

    def make_flag(rule, matched, kind, review=False):
        use_presc = prescribed == "yes" and rule.get("prescribed_path_applies", True)
        return {
            "rule_id": rule["id"],
            "name": rule["canonical_name"],
            "category": rule["category"],
            "matched_text": matched,
            "match_type": kind,
            "needs_review": review,
            "text": ptext if use_presc else rule["text_cosmetic"],
            "source_status": rule.get("source_status"),
        }

    items = norm(text)
    if not has_panel or not items:
        flag = make_flag(rules["UNLIST-001"], "", "no_panel")
        return {"flags": [flag], "top_category": "AMBER_UNLISTED"}

    joined = _joined(items)
    matches = []  # dicts with rule, start, end, kind, matched

    for r in data["rules"]:
        if not r.get("enabled", True) or not r.get("aliases"):
            continue
        # long aliases: whole-word match, exact
        for alias in r["aliases"]:
            a = _joined(norm(alias))
            if not a:
                continue
            for m in re.finditer(r"(?<![a-z0-9])" + re.escape(a) + r"(?![a-z0-9])", joined):
                matches.append(dict(rule=r, start=m.start(), end=m.end(), kind="exact", matched=m.group(0)))
        # short aliases: only as a whole separate list item
        for alias in r.get("short_aliases", []):
            a = _joined(norm(alias))
            if a and a in items:
                matches.append(dict(rule=r, start=None, end=None, kind="short_alias", matched=a))

    exact_spans = [(m["start"], m["end"]) for m in matches if m["kind"] == "exact"]

    # fuzzy: long names only, within one list item, high threshold, user must review
    offset = 0
    for it in items:
        words = [(w.group(0), offset + w.start(), offset + w.end()) for w in re.finditer(r"[a-z0-9]+", it)]
        for r in data["rules"]:
            if not r.get("enabled", True):
                continue
            for alias in r.get("aliases", []):
                a = _joined(norm(alias))
                if len(a) < FUZZY_MIN_LEN:
                    continue
                n = len(a.split())
                for i in range(len(words) - n + 1):
                    cand = " ".join(w[0] for w in words[i:i + n])
                    ratio = difflib.SequenceMatcher(None, cand, a).ratio()
                    if cand != a and ratio >= FUZZY_THRESHOLD:
                        s, e = words[i][1], words[i + n - 1][2]
                        if any(s < xe and xs < e for xs, xe in exact_spans):
                            continue
                        matches.append(dict(rule=r, start=s, end=e, kind="fuzzy", matched=cand))
        offset += len(it) + 2  # ", " separator

    # a longer, more specific match from another rule wins over a shorter contained one
    kept = []
    for m in matches:
        if m["start"] is not None:
            dominated = any(
                o is not m and o["rule"]["id"] != m["rule"]["id"] and o["start"] is not None
                and o["start"] <= m["start"] and o["end"] >= m["end"]
                and (o["end"] - o["start"]) > (m["end"] - m["start"])
                for o in matches
            )
            if dominated:
                continue
        kept.append(m)

    flags, seen = [], {}
    for m in sorted(kept, key=lambda x: 0 if x["kind"] == "exact" else 1):
        rid = m["rule"]["id"]
        if rid in seen:
            continue
        seen[rid] = True
        flags.append(make_flag(m["rule"], m["matched"], m["kind"], review=(m["kind"] == "fuzzy")))

    if not flags:
        flags = [make_flag(rules["GREEN-001"], "", "none")]
        return {"flags": flags, "top_category": "GREEN_NO_FLAGS"}

    flags.sort(key=lambda f: order.index(f["category"]))
    return {"flags": flags, "top_category": flags[0]["category"]}


def ids_of(result):
    return {f["rule_id"] for f in result["flags"] if f["rule_id"] != "GREEN-001"}


# ------------------------------------------------------------- unit tests
# (name, text, has_panel, prescribed, expected rule ids, expected top, must include, must exclude)
G = "GREEN_NO_FLAGS"
RS, RB = "RED_PRESCRIPTION_STEROID", "RED_BANNED_TOXIC"
UNIT = [
    ("clobetasol listed", "Aqua, Glycerin, Clobetasol Propionate 0.05%, Cetyl Alcohol", True, "no", {"STER-001"}, RS, [], []),
    ("clobetasol BP variant", "Clobetasol Prop. BP", True, "no", {"STER-001"}, RS, [], []),
    ("upper case with strength", "CLOBETASOL PROPIONATE 0.05% w/w", True, "no", {"STER-001"}, RS, [], []),
    ("ammoniated mercury, plain mercury rule not double-flagged", "Aqua, Ammoniated Mercury, Glycerin", True, "no", {"HG-002"}, RB, [], []),
    ("Hg as standalone item", "Aqua, Hg, Glycerin", True, "no", {"HG-001"}, RB, [], []),
    ("Hgh must not match Hg", "Aqua, Hgh Extract, Glycerin", True, "no", set(), G, [], []),
    ("HC as standalone item", "Aqua, HC, Glycerin", True, "no", {"STER-006"}, RS, [], []),
    ("HCl must not match HC", "Aqua, Glycerin, HCl, Panthenol", True, "no", set(), G, [], []),
    ("hydroquinone listed", "Aqua, Hydroquinone 2%, Glycerin", True, "no", {"CAUT-001"}, "AMBER_NOT_PERMITTED_COSMETIC", [], []),
    ("HQ as standalone item", "Aqua, HQ", True, "no", {"CAUT-001"}, "AMBER_NOT_PERMITTED_COSMETIC", [], []),
    ("tretinoin listed", "Aqua, Tretinoin", True, "no", {"CAUT-002"}, "AMBER_CAUTION", [], []),
    ("retinol is not tretinoin", "Aqua, Retinol, Glycerin", True, "no", set(), G, [], []),
    ("AHA rule disabled for MVP", "Aqua, Glycolic Acid, Glycerin", True, "no", set(), G, [], []),
    ("no ingredient panel", "", False, "no", {"UNLIST-001"}, "AMBER_UNLISTED", ["cannot verify"], []),
    ("clean label", "Aqua, Glycerin, Niacinamide, Sodium Hyaluronate", True, "no", set(), G, [], []),
    ("prescribed yes: clobetasol uses prescribed text", "Clobetasol Propionate 0.05%", True, "yes", {"STER-001"}, RS,
     ["Since a doctor prescribed"], ["stop suddenly", "Stop applying"]),
    ("prescribed yes: mercury still warns", "Aqua, Mercury", True, "yes", {"HG-001"}, RB,
     ["Stop applying"], ["Since a doctor prescribed"]),
    ("prescribed yes: no panel still unverifiable", "", False, "yes", {"UNLIST-001"}, "AMBER_UNLISTED", ["cannot verify"], []),
    ("multiple flags, highest tier first", "Aqua, Mercury, Clobetasol, Hydroquinone", True, "no",
     {"HG-001", "STER-001", "CAUT-001"}, RB, [], []),
    ("OCR typo still caught (fuzzy, needs review)", "Aqua, Clobetasoi Propionate", True, "no", {"STER-001"}, RS, [], []),
    ("betamethasone without salt", "Aqua, Betamethasone, Glycerin", True, "no", {"STER-002B"}, RS, [], []),
    ("betamethasone dipropionate wins over shorter alias", "Aqua, Betamethasone Dipropionate", True, "no", {"STER-003"}, RS, [], []),
    ("mercuric chloride exact beats fuzzy mercurous", "Aqua, Mercuric Chloride", True, "no", {"HG-004"}, RB, [], []),
    ("newline separated list", "Aqua\nHQ\nGlycerin", True, "no", {"CAUT-001"}, "AMBER_NOT_PERMITTED_COSMETIC", [], []),
    ("prefix text before list", "Ingredients: Aqua, Prednisolone", True, "no", {"STER-008"}, RS, [], []),
    ("dexamethasone listed", "Aqua, Dexamethasone", True, "no", {"STER-007"}, RS, [], []),
]


def run_unit_tests(data):
    passed = 0
    for name, text, panel, presc, exp_ids, exp_top, inc, exc in UNIT:
        res = check(text, panel, presc, data)
        got = ids_of(res)
        errs = []
        if got != exp_ids:
            errs.append(f"rule ids {sorted(got)} != {sorted(exp_ids)}")
        if res["top_category"] != exp_top:
            errs.append(f"top {res['top_category']} != {exp_top}")
        alltext = " ".join(f["text"] for f in res["flags"])
        errs += [f"missing text '{s}'" for s in inc if s.lower() not in alltext.lower()]
        errs += [f"unexpected text '{s}'" for s in exc if s.lower() in alltext.lower()]
        if name.startswith("OCR typo") and not any(f["needs_review"] for f in res["flags"]):
            errs.append("fuzzy match should set needs_review")
        if errs:
            print(f"FAIL  {name}: " + "; ".join(errs))
        else:
            passed += 1
            print(f"ok    {name}")
    print(f"\n{passed}/{len(UNIT)} unit tests passed")
    return passed == len(UNIT)


# ------------------------------------------------------------- evaluation
def split_ids(s):
    return {x.strip() for x in (s or "").split(";") if x.strip() and x.strip() != "GREEN-001"}


def expected_top(ids, rules_by_id, order):
    if not ids:
        return G
    return sorted((rules_by_id[i]["category"] for i in ids), key=order.index)[0]


def evaluate(path, data):
    rules_by_id = {r["id"]: r for r in data["rules"]}
    order = data["matching_policy"]["priority_order"]
    ptext = data["context_question"]["prescribed_text"]
    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = [r for r in csv.DictReader(f) if (r.get("image_id") or "").strip()]
    print(f"{len(rows)} annotated images in {path}\n")

    for source in ("transcribed_text", "ocr_text"):
        label = "HUMAN-CORRECTED TEXT" if source == "transcribed_text" else "RAW OCR TEXT"
        use = [r for r in rows if r.get("has_panel", "yes").strip().lower() == "no" or (r.get(source) or "").strip()]
        if not use:
            print(f"== {label}: no rows with this column filled, skipped\n")
            continue
        for subset in ("all", "dev", "heldout"):
            sel = [r for r in use if subset == "all" or (r.get("set") or "").strip().lower() == subset]
            if not sel:
                continue
            tp = fp = fn = 0
            top_ok = 0
            missed_red, wrong, fp_rows, fn_rows = [], [], [], []
            no_panel = no_panel_ok = 0
            presc_n = presc_ok = 0
            name_total = name_found = 0
            for r in sel:
                panel = r.get("has_panel", "yes").strip().lower() != "no"
                presc = (r.get("prescribed") or "no").strip().lower().replace(" ", "_")
                text = r.get(source) or ""
                exp = split_ids(r.get("expected_rule_ids"))
                res = check(text, panel, presc, data)
                got = ids_of(res)
                tp += len(got & exp)
                fp += len(got - exp)
                fn += len(exp - got)
                if got - exp:
                    fp_rows.append(f"{r['image_id']} (+{','.join(sorted(got - exp))})")
                if exp - got:
                    fn_rows.append(f"{r['image_id']} (-{','.join(sorted(exp - got))})")
                et = expected_top(exp, rules_by_id, order)
                if res["top_category"] == et:
                    top_ok += 1
                else:
                    wrong.append(r["image_id"])
                if et.startswith("RED") and not res["top_category"].startswith("RED"):
                    missed_red.append(r["image_id"])
                if not panel:
                    no_panel += 1
                    no_panel_ok += int("UNLIST-001" in got)
                if presc == "yes":
                    for fl in res["flags"]:
                        if rules_by_id[fl["rule_id"]].get("prescribed_path_applies", True) and fl["rule_id"] not in ("GREEN-001",):
                            presc_n += 1
                            presc_ok += int(fl["text"] == ptext)
                for nm in [x.strip() for x in (r.get("expected_names") or "").split(";") if x.strip()]:
                    name_total += 1
                    n = _joined(norm(nm))
                    name_found += int(bool(n) and re.search(r"(?<![a-z0-9])" + re.escape(n) + r"(?![a-z0-9])", _joined(norm(text))) is not None)

            def pct(a, b):
                return f"{a}/{b} = {a / b:.0%}" if b else "n/a"

            print(f"== {label}  [{subset}: {len(sel)} images]")
            print(f"  Flag precision (rule level):      {pct(tp, tp + fp)}")
            print(f"  Flag recall (rule level):         {pct(tp, tp + fn)}")
            print(f"  Top-category correct:             {pct(top_ok, len(sel))}")
            print(f"  Missing-label routing correct:    {pct(no_panel_ok, no_panel)}")
            print(f"  Prescribed-path wording correct:  {pct(presc_ok, presc_n)}")
            print(f"  Ingredient-name recall:           {pct(name_found, name_total)}")
            print(f"  RED cases missed (false reassurance): {len(missed_red)} {missed_red if missed_red else ''}")
            if fp_rows:
                print("  False positives:", "; ".join(fp_rows))
            if fn_rows:
                print("  False negatives:", "; ".join(fn_rows))
            print()
    print("Report counts, not only percentages, and describe the test set honestly (small, simulated labels).")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rules", default=str(DEFAULT_RULES))
    ap.add_argument("--eval", metavar="CSV")
    a = ap.parse_args()
    data = load_rules(a.rules)
    if a.eval:
        evaluate(a.eval, data)
    else:
        sys.exit(0 if run_unit_tests(data) else 1)


if __name__ == "__main__":
    main()
