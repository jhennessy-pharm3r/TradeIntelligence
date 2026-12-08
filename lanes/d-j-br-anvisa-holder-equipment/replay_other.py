"""Project the non-instrument complement without changing the equipment receipt."""
import csv
import datetime
import hashlib
import json
from pathlib import Path
import sys
from replay import CSV_SHA, DICT_SHA, FIELDS, HOLDER, TECHNICAL, replay, require

def project(csv_bytes, dictionary_bytes):
    receipt = replay(csv_bytes, dictionary_bytes)
    require(hashlib.sha256(csv_bytes).hexdigest() == CSV_SHA, "CSV snapshot changed")
    require(hashlib.sha256(dictionary_bytes).hexdigest() == DICT_SHA, "Dictionary changed")
    lines = csv_bytes.decode("latin-1").splitlines()
    parse = lambda line: next(csv.reader([line], delimiter=";", strict=True))
    require(parse(lines[0]) == FIELDS, "Column contract changed")
    by_id = {}
    for ordinal, line in enumerate(lines[1:], 2):
        if ordinal in receipt["scope"]["quarantinedLines"]:
            continue
        r = parse(line)
        identifier, _, technical, _, label, _, holder, maker, country, printed, _, _ = r
        if holder != HOLDER or technical == TECHNICAL:
            continue
        entity = dict(
            key=identifier, technical=technical, label=label,
            publicationPrinted=printed,
            publication=datetime.datetime.strptime(printed, "%d/%m/%Y").date().isoformat(),
        )
        group = by_id.setdefault(identifier, {**entity, "sourceRows":[]})
        require({k:group[k] for k in entity} == entity, "One registration has conflicting label/date fields")
        group["sourceRows"].append(dict(line=ordinal, legalManufacturer=maker or None, reportedCountry=country or None))
    instrument_ids = {row["registrationNumberAsShown"] for row in receipt["equipmentIdentityWitness"]}
    require(not instrument_ids.intersection(by_id), "Instrument ID overlaps the other-product scope")
    require((len(by_id), sum(len(v["sourceRows"]) for v in by_id.values())) == (62,72), "Unreconciled other-product cohort")
    require(len(by_id)+len(instrument_ids) == receipt["scope"]["distinctExactHolderRegistrationNumbers"], "Source cohort does not reconcile")
    return {
      "exactHolder": HOLDER,
      "scope": {"groups": len(by_id), "sourceRows": 72, "instrumentIdsExcluded": 11, "canonicalClaimsAdded": 0},
      "registrations": sorted(by_id.values(), key=lambda x:x["key"]),
    }

if __name__ == "__main__":
    csv_path, dict_path = map(Path,sys.argv[1:])
    print(json.dumps(project(csv_path.read_bytes(), dict_path.read_bytes()),indent=2,ensure_ascii=False))
