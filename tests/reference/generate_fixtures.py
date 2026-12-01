"""Generate deterministic conformance cases from the unmodified Python reference."""
import importlib.util
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("reference", Path(__file__).with_name("test_safeskin.py"))
reference = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reference)
data = reference.load_rules(ROOT / "data" / "rules_v2.3.json")
cases = []


def add(name, text, panel=True, prescribed="no"):
    cases.append({
        "name": name,
        "input": {"confirmed_text": text, "has_panel": panel, "prescribed": prescribed},
        "expected": reference.check(text, panel, prescribed, data),
    })


for name, text, panel, prescribed, *_ in reference.UNIT:
    add(name, text, panel, prescribed)

# All configured aliases, including disabled ones; every rule's three contexts.
for rule in data["rules"]:
    for alias in rule.get("aliases", []) + rule.get("short_aliases", []):
        add(f'{rule["id"]}: alias {alias}', f"Aqua, {alias}, Glycerin")
    if rule.get("aliases"):
        for answer in ("yes", "not_sure"):
            add(f'{rule["id"]}: {answer}', rule["aliases"][0], prescribed=answer)
        name = rule["aliases"][0]
        for index, char in enumerate(name):
            if len(name) >= 8 and char.isalpha():
                # One-character deletion across the name exercises threshold/tie handling.
                typo = name[:index] + name[index + 1:]
                add(f'{rule["id"]}: deletion at {index}', f"Aqua, {typo}, Glycerin")

for answer in ("yes", "no", "not_sure"):
    add(f"missing panel: {answer}", "Mercury", panel=False, prescribed=answer)
    add(f"empty panel: {answer}", "", prescribed=answer)
    add(f"multiple flagged: {answer}", "Calomel, Betamethasone valerate, HQ", prescribed=answer)

for text in ("Aqua, HCl, Hgh, HC extract, HQ cream", "Aqua; Hg; Glycerin", "Aqua\nHC\nGlycerin", "Clobetasol;Clobetasol propionate", "1,4-dihydroxybenzene", "Mercuric Chloride, Mercurous Chloride", "Ａｑｕａ", "Cl0betasol Propionate"):
    add(f"edge: {text}", text)

target = ROOT / "tests" / "fixtures" / "reference-cases.json"
target.write_bytes((json.dumps(cases, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
print(f"Generated {len(cases)} reference cases: {target}")
