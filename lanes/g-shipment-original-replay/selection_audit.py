"""Separate manufacturer-rule audit; never emits original records or candidate names.

This tests the pinned CURRENT upstream policy against every accepted CSV row,
not the unknown historical policy per month or the validity of the seed FEIs.
Exact FEI precedes normalized whole-token manufacturer-name prefix.
Filer names, product relationships, ownership and commercial identity are excluded.
"""
import ast
import csv
from collections import Counter
from hashlib import sha1
import io
from pathlib import Path
import re
import zipfile
from replay import REQUIRED, CHUNK, git_json, require

REGISTRY_BLOB = "052586dcf01cafcd98b633f19fd85118e0169f7b"
RULE_BLOB = "b480209495e7d753e576d7f502dcdb35d58bdd4a"
EXPECTED_FEIS = frozenset(("2245451","3014240198","3004737529","3002806856",
                          "3001573851","3003943960","3009022753","3003565434",
                          "3008386529","3005261996"))

def normalize(value):
    return " ".join(re.findall(r"[A-Z0-9]+", str(value or "").upper()))

def policy_from_pins(registry_path, rule_path):
    registry=git_json(registry_path,REGISTRY_BLOB)
    feis=frozenset(str(x["fei"]) for x in registry["facilities"] if x.get("fei"))
    require(feis==EXPECTED_FEIS,"Current rule FEI inventory mismatch")
    source=rule_path.read_bytes()
    require(sha1(b"blob "+str(len(source)).encode()+b"\0"+source).hexdigest()==RULE_BLOB,
            "Current selection rule source pin mismatch")
    parsed=ast.parse(source)
    # Extract a literal list only; never execute upstream Python.
    aliases=next(ast.literal_eval(node.value) for node in parsed.body
                 if isinstance(node,ast.Assign) and isinstance(node.value,ast.List)
                 and any(isinstance(t,ast.Name) and t.id=="ALIASES" for t in node.targets))
    require(isinstance(aliases,list) and len(aliases)==28
            and all(isinstance(s,str) and normalize(s) for s in aliases),
            "Current rule alias inventory mismatch")
    return feis,tuple(normalize(s) for s in aliases)

def classifier(feis, aliases):
    # Separate implementation of anchored, whole-token prefix matching.
    prefix=re.compile(r"^(?:"+"|".join(re.escape(x) for x in aliases)+r")(?: |$)")
    def classify(record):
        fei=str(record.get("Manufacturer FEI Number") or "").strip()
        if fei in feis:
            return 0
        if prefix.match(normalize(record.get("Manufacturer Legal Name"))):
            return 1
        return None
    return classify

def scan_manufacturer_selection(path, selected, feis, aliases):
    classify=classifier(feis,aliases)
    total=Counter()
    csv.field_size_limit(4*CHUNK)
    with zipfile.ZipFile(path) as z:
        infos=[i for i in z.infolist() if not i.is_dir()]
        require(len(infos)==len(selected) and {i.filename for i in infos}==set(selected),
                "Selection audit member inventory mismatch")
        for info in infos:
            expected=selected[info.filename]
            if not info.filename.lower().endswith(".csv"):
                require(not expected,"Selection audit non-CSV observation")
                continue
            checked=set()
            with z.open(info) as source:
                with io.TextIOWrapper(io.BufferedReader(source),encoding="utf-8-sig",errors="replace",newline="") as stream:
                    rows=csv.DictReader(stream)
                    header=rows.fieldnames or []
                    require(len(set(header))==len(header) and set(REQUIRED)<=set(header),
                            "Selection audit schema mismatch")
                    for num,row in enumerate(rows,start=2):
                        total["rowsScanned"]+=1
                        if None in row or any(row.get(k) is None for k in REQUIRED):
                            total["rowsRejected"]+=1
                            continue
                        total["rowsAccepted"]+=1
                        actual=classify(row)
                        pinned=expected.get(num)
                        if pinned is not None:
                            checked.add(num)
                        if actual is not None:
                            total["currentFeiSelected" if actual==0 else "currentNameReview"]+=1
                        if pinned is None and actual is not None:
                            total["additionalCurrentRuleLocators"]+=1
                        elif pinned is not None and actual is None:
                            total["pinnedLocatorsNotSelectedByCurrentRule"]+=1
                        elif pinned is not None:
                            if actual==pinned[4]:
                                total["sameLocatorAndClass"]+=1
                            else:
                                total["classificationDrift"]+=1
            require(checked==set(expected),"Selection audit missing pinned locator")
    keys=("rowsScanned","rowsAccepted","rowsRejected","currentFeiSelected","currentNameReview",
          "additionalCurrentRuleLocators","pinnedLocatorsNotSelectedByCurrentRule","classificationDrift","sameLocatorAndClass")
    counts={k:total[k] for k in keys}
    require(counts["rowsScanned"]==counts["rowsAccepted"]+counts["rowsRejected"],
            "Selection audit row count mismatch")
    require(counts["sameLocatorAndClass"]+counts["classificationDrift"]+counts["pinnedLocatorsNotSelectedByCurrentRule"]
            ==sum(len(x) for x in selected.values()),"Selection audit pinned count mismatch")
    require(counts["sameLocatorAndClass"]+counts["classificationDrift"]+counts["additionalCurrentRuleLocators"]
            ==counts["currentFeiSelected"]+counts["currentNameReview"],"Selection audit rule count mismatch")
    drift=sum(counts[k] for k in ("additionalCurrentRuleLocators","pinnedLocatorsNotSelectedByCurrentRule","classificationDrift"))
    return {"status":"reconciled" if drift==0 else "selection-drift","counts":counts,
            "scope":"Current pinned manufacturer-only selection rule compared to historical projection; not proof of historical rule version, affiliate identity, importer role, complete entity recall, reuse or canonical admission."}
