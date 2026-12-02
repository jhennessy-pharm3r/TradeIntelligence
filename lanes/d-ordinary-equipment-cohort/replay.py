"""Replay one bounded FDA weekly equipment cohort and the frozen UDI overlap.

This is an offline, fail-closed audit of exact original captures, not an
FDA, AccessGUDID or ImportDemo scraper. Only reviewed administrative facts
are emitted. Raw sources remain outside the repository.
"""
import argparse
import collections
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess

COMPARATOR_COMMIT = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
COMPARATOR_PATH = "data/stago/udi/catalogue.json"
COMPARATOR_SHA256 = "b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c"
FDA_LAYOUT = (
    "https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/"
    "establishment-registration-and-medical-device-listing-files-download"
)
RIGHTS = "https://www.fda.gov/about-fda/about-website/website-policies"
FDA_JPA = "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPCD/classification.cfm?ID=JPA"
EXPECTED_FEI_KEYS = {
    "2245451": "12815", "3001573851": "79431", "3003565434": "79594",
    "3003943960": "117876", "3004737529": "76857", "3008386529": "117413",
    "3014240198": "219665",
}
# Discovery review was explicit at (REG_KEY, LISTING_ID, FILE ID, exact filed string).
# Not all aliases from an otherwise eligible listing are admitted.
REVIEWED = {
    ("79431", "882053", "1626399463"): {"STA R Max"},
    ("79431", "882055", "1030805939"): {"STA-R Evolution"},
    ("79431", "882056", "2072652490"): {"STA-R Evolution"},
    ("79431", "882057", "1339043652"): {"STA Satellite"},
    ("79431", "882058", "1530208348"): {"STA-R Evolution"},
    ("79431", "882059", "1905576860"): {"STA Compact Max"},
    ("79431", "882060", "1475389071"): {"STA Compact Max"},
    ("117876", "254064", "1773037061"): {"KC1 Delta"},
    ("117876", "254065", "1653080037"): {"Destiny Plus"},
    ("117876", "254066", "1443549524"): {"Destiny MAX Analyzer"},
    ("117876", "254070", "1001867870"): {"KC4 Delta"},
}
# Unsupported administrative scope is not an exclusion based on current FDA status.
HELD_WEEKLY = {("12815", "722158", "1593194049"), ("117413", "253322", "1611364839")}
# Only selected discovery ordinals are identified; no other index labels are exported.
HELD_UDI = {16, 35}
EXCLUDED_UDI = {36, 110, 117}
SAFE_NAME = re.compile(r"[A-Za-z0-9 .-]{1,70}\Z")
ID = re.compile(r"[1-9][0-9]*\Z")
DI = re.compile(r"[0-9]{14}\Z")
KEY = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\Z")


def check(condition, error):
    if not condition:
        raise ValueError(error)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def read_json(path):
    return json.loads(path.read_bytes())


def load_weekly_reader(repo):
    spec = importlib.util.spec_from_file_location("ordinary_cohort_weekly_parent", repo / "lanes/d-fda-listings/replay.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def registration_anchor(receipt, digest):
    check(receipt["primary"]["sha256"] == digest, "Registration archive differs from reviewed FEI receipt")
    rows = receipt["projection"]["rows"]
    observed = {x["fei"]: x for x in rows}
    check(
        len(rows) == len(observed) == len(EXPECTED_FEI_KEYS)
        and {r["fei"]: r["registration_key"] for r in rows} == EXPECTED_FEI_KEYS
        and all(r["address_type_as_filed"] == "F" for r in rows),
        "Verified FEI anchor changed",
    )
    return {a["registration_key"]: a for a in rows}


def status_for(key, codes, prior):
    if not codes:
        return "unresolved_classification"
    if codes != {"JPA"}:
        return "mixed_jpa_outside_scope" if "JPA" in codes else "other_classification_not_assessed"
    if key in prior:
        return "previously_admitted"
    if key in REVIEWED:
        return "admitted_new"
    if key in HELD_WEEKLY:
        return "sole_jpa_scope_unresolved"
    raise ValueError("Unreviewed sole-JPA listing cannot be silently admitted or rejected")


def weekly(repo, folder, suffix):
    reader = load_weekly_reader(repo)
    anchor = registration_anchor(read_json(repo / "lanes/c-fda-identity/registration-identity-receipt.json"),
                                 reader.ARCHIVES["registration"][1])
    by_fei = {a["fei"]: key for key, a in anchor.items()}
    seen_registration = {}
    rows_by_id, by_file, codes = {}, collections.defaultdict(set), collections.defaultdict(dict)

    def visit_registration(row, n):
        if row["ADDRESS_TYPE_ID"] != "F":
            return
        reg, fei = row["REG_KEY"], row["FEI_NUMBER"]
        if reg not in anchor and fei not in by_fei:
            return
        check(reg in anchor and by_fei.get(fei) == reg and reg not in seen_registration
              and n == anchor[reg]["logical_record_including_header"],
              "Conflicting or duplicated filed FEI/registration/locator")
        seen_registration[reg] = n

    def visit_listing(row, n):
        reg, lid, f = row["REG_KEY"], row["REGISTRATION_LISTING_ID"], row["KEY_VAL"]
        if reg not in anchor:
            return
        check(ID.fullmatch(lid) and ID.fullmatch(f) and lid not in rows_by_id,
              "Invalid or duplicate scoped FDA registration-listing ID")
        triple = (reg, lid, f)
        rows_by_id[lid] = (triple, n)
        by_file[f].add(triple)

    def visit_code(row, n):
        f, code = row["key_val"], row["PRODUCT_CODE"]
        if f not in by_file:
            return
        check(re.fullmatch(r"[A-Z]{3}", code) and code not in codes[f], "Invalid or duplicate scoped classification key")
        codes[f][code] = n

    sources = [reader.consume(folder, suffix, k, fn) for k,fn in
               [("registration", visit_registration), ("listing", visit_listing), ("code", visit_code)]]
    check(set(seen_registration) == set(anchor), "Missing checked registration anchor")
    baseline = read_json(repo / "lanes/d-fda-listings/receipt.json")
    prior = {(baseline["scope"]["registration_key"], r["listing_id"], r["file_id"]): r for r in baseline["listings"]}
    check(len(prior) == 12, "Baseline listing scope changed")
    selected = {f: triple for triple, _ in rows_by_id.values()
                for f in [triple[2]] if triple in REVIEWED}
    check(len(selected) == len(REVIEWED), "Missing or colliding reviewed FILE ID")
    check(all(len(by_file[f]) == 1 and set(codes[f]) == {"JPA"} for f in selected),
          "New selection has ambiguous parent or classification in exact archive")
    check(all(t in by_file[t[2]] and set(codes[t[2]]) == {"JPA"} for t in set(prior) | HELD_WEEKLY),
          "Prior or held scope differs")
    check(all(rows_by_id[t[1]][1] == r["listing_record"] and codes[t[2]]["JPA"] == r["code_record"]
              for t, r in prior.items()), "Existing US locators differ")
    names, label_ids, unprojected = collections.defaultdict(list), set(), collections.Counter()

    def visit_name(row, n):
        f = reader.file_id(row["key_val"], proprietary=True)
        if f not in selected:
            return
        name_id, label = row["LISTING_PROP_NAME_ID"], row["PROPRIETARY_NAME"]
        check(ID.fullmatch(name_id) and name_id not in label_ids, "Invalid or duplicate selected label row ID")
        label_ids.add(name_id)
        if label not in REVIEWED[selected[f]]:
            unprojected[f] += 1
            return
        check(SAFE_NAME.fullmatch(label), "Selected label is not approved administrative text shape")
        names[f].append({"proprietary_name_id": name_id, "raw_file_id": row["key_val"], "name_as_filed": label,
                         "logical_record_including_header": n})

    sources.append(reader.consume(folder, suffix, "name", visit_name))
    check(len({tuple(v["member_packaging_timestamp_unzoned"][:3]) for v in sources}) == 1, "Mixed FDA archive vintages")
    check(all({n["name_as_filed"] for n in names[f]} == REVIEWED[t] for f,t in selected.items()), "Chosen label changed")
    counts = collections.Counter()
    local = collections.defaultdict(collections.Counter)
    for triple, _ in rows_by_id.values():
        disposition = status_for(triple, set(codes[triple[2]]), prior)
        counts[disposition] += 1
        local[triple[0]][disposition] += 1
    check(sum(counts.values()) == len(rows_by_id) and counts["admitted_new"] == len(REVIEWED),
          "Coverage does not reconcile")
    facilities = []
    for reg, a in sorted(anchor.items(), key=lambda p: int(p[1]["fei"])):
        facilities.append(dict(fei=a["fei"], registration_key=reg, filed_address_country=a["country"],
                               filed_establishment_name=a["establishment_name_as_filed"],
                               registration_logical_record_including_header=seen_registration[reg],
                               coverage=dict(sorted(local[reg].items())),
                               total_links=sum(local[reg].values())))
    listings = []
    for f, (reg, lid, _) in sorted(selected.items(), key=lambda p: int(p[1][1])):
        listings.append(dict(fei=anchor[reg]["fei"], registration_key=reg, listing_id=lid, file_id=f,
                             product_code="JPA", listing_logical_record_including_header=rows_by_id[lid][1],
                             code_logical_record_including_header=codes[f]["JPA"],
                             labels=names[f], other_label_rows_not_projected=unprojected[f]))
    return dict(
        publisher="U.S. Food and Drug Administration",
        projection_grain="One archived FDA registration-listing relationship keyed by REG_KEY, REGISTRATION_LISTING_ID and FILE ID",
        original_capture_date=baseline["retrieved_on"], layout_url=FDA_LAYOUT, rights_url=RIGHTS,
        classification_reference_url=FDA_JPA, archive_sources=sources, facilities=facilities,
        total_listing_links=len(rows_by_id), distinct_file_ids=len(by_file),
        distinct_file_ids_shared_across_links=sum(len(k)>1 for k in by_file.values()),
        classification_pairs=sum(map(len,codes.values())),
        coverage=dict(sorted(counts.items())), new_listings=listings,
        new_label_rows=sum(map(len,names.values())), new_distinct_label_strings=len({n["name_as_filed"] for vs in names.values() for n in vs}),
        other_label_rows_on_new_listings_not_projected=sum(unprojected.values()))


def udi_overlap(repo, comparator):
    raw = subprocess.check_output(["git", "-C", str(comparator), "show", f"{COMPARATOR_COMMIT}:{COMPARATOR_PATH}"])
    check(sha(raw) == COMPARATOR_SHA256, "Comparator bytes changed")
    rows = json.loads(raw)["records"]
    pairs = [(r["device_identifier"], r["public_device_record_key"]) for r in rows]
    check(len(pairs) == len(set(pairs)) == len({a for a,_ in pairs}) == len({b for _,b in pairs}) == 162
          and all(DI.fullmatch(a) and KEY.fullmatch(b) for a,b in pairs), "Invalid or duplicate comparison pair")
    release = read_json(repo / "public/data/release.json")
    canonical = {(r["originalId"], r["udiScope"]["publicRecordKey"]) for r in release["claims"] if "udiScope" in r}
    support = [read_json(repo / "lanes/d-i-accessgudid-destiny/receipt.json")]
    for name in ["accessgudid-tcoag-equipment.runtime.json", "accessgudid-analyzer-software.runtime.json"]:
        support.extend(read_json(repo / "src" / name))
    supplement = {(r["identity"]["primaryDi"], r["identity"]["publicDeviceRecordKey"]) for r in support}
    known = canonical | supplement
    check(len(canonical) == 11 and len(supplement) == 6 and len(known) == 17 and known <= set(pairs)
          and not canonical.intersection(supplement)
          and len({a for a,_ in known}) == len({b for _,b in known}) == 17, "Previously verified overlaps differ")
    seen = {i for i,p in enumerate(pairs,1) if p in known}
    check(not seen & (HELD_UDI | EXCLUDED_UDI) and not HELD_UDI & EXCLUDED_UDI, "Comparison dispositions overlap")
    return dict(
        commit=COMPARATOR_COMMIT, path=COMPARATOR_PATH, sha256=COMPARATOR_SHA256, bytes=len(raw),
        denominator="Distinct exact FDA DI and public record-key pairs in one frozen discovery artefact, not a company portfolio",
        discovery_pairs=len(pairs), exact_previous_canonical=len(canonical), exact_previous_supplementary=len(supplement),
        exact_previous_ordinals=sorted(seen), scope_unresolved_ordinals=sorted(HELD_UDI),
        deliberately_excluded_ordinals=sorted(EXCLUDED_UDI),
        not_assessed=len(pairs) - len(seen | HELD_UDI | EXCLUDED_UDI),
        admitted_by_this_batch=0, exact_key_conflicts_in_published_overlap=0,
    )


def build(repo, comparator, originals, suffix=""):
    return {
        "schema": "tradeintelligence.ordinary-equipment-cohort.v1",
        "weekly": weekly(repo, originals, suffix),
        "udi_comparator": udi_overlap(repo, comparator),
        "limits": [
            "Selected equipment listing observations are not new products, inferred commercial identities, current authorizations, approval, market availability, site activities or trade evidence.",
            "A filed establishment and registration link do not prove physical manufacture, regulatory role, or ownership.",
            "A product classification may include multiple kinds of items. Scope was separately reviewed against exact filed administrative labels, with configuration-only and unreviewed text excluded.",
            "Names are administrative observations, not equivalence or crosswalks among listings, variants, UDI, catalogue REF or 510(k).",
            "Packaging date is a snapshot of archived member bytes, not the effective or individual listing date.",
            "This source cohort is reviewed separately from the published app; it is not included in current released company metrics."
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--upstream", type=Path, required=True)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--suffix", default="")
    parser.add_argument("--check", type=Path)
    args = parser.parse_args()
    result = build(args.repo_root, args.upstream, args.archives, args.suffix)
    if args.check:
        check(result == read_json(args.check), "Pinned cohort replay differs")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
