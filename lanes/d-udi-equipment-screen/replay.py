"""Offline reconstruction of the previously approved AccessGUDID scope.

No new identity is emitted. Historical captures are operator observations only,
not independently verified bodies; this program makes no network calls.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

HERE=Path(__file__).resolve().parent
COMMIT="d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
COMPARATOR_PATH="data/stago/udi/catalogue.json"
COMPARATOR_SHA="b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c"
PRIOR_VERIFIED={12,13,26,27,28,29,30,31,32,33,34,99,100,108,109,111,112}
PRIOR_EXCLUDED={36,110,117}
DI=re.compile(r"[0-9]{14}")
KEY=re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
HASH=re.compile(r"[0-9a-f]{64}")


def require(test,message):
    if not test:
        raise ValueError(message)


def identity(row):
    di,key=row["device_identifier"],row["public_device_record_key"]
    require(DI.fullmatch(di) and KEY.fullmatch(key),"invalid discovery keys")
    return di,key


def audit(raw,receipt):
    require(hashlib.sha256(raw).hexdigest()==COMPARATOR_SHA,"pinned comparator bytes changed")
    require(receipt["discovery"]=={"commit":COMMIT,"path":COMPARATOR_PATH,"sha256":COMPARATOR_SHA,"pairs":162},
            "discovery reference changed")
    pairs=[identity(row) for row in json.loads(raw)["records"]]
    require(len(pairs)==len({di for di,_ in pairs})==len({key for _,key in pairs})==162,
            "duplicated or missing discovery keys")
    history=receipt["historical_capture"]
    require(history["independently_verified_originals_for_this_capture"]==0,"independent evidence is not in this receipt")
    packets=history["packets"]
    require(len(packets)==len({row["ordinal"] for row in packets})==history["author_reported_exact_pairs"]==20 and
            history["author_reported_http_originals"]==40,"operator packet counts do not reconcile")
    require(all(set(row)=={"ordinal","bytes_per_selector","sha256_per_selector","di_http","record_key_http","disposition"}
                and row["bytes_per_selector"]>0 and row["di_http"]==row["record_key_http"]==200
                and HASH.fullmatch(row["sha256_per_selector"]) for row in packets),
            "unexpected operator packet keys, status or fingerprint")
    held={row["ordinal"] for row in packets if row["disposition"]=="held_review_lead"}
    not_independent={row["ordinal"] for row in packets if row["disposition"]=="operator_screen_only"}
    require(len(held)==2 and len(not_independent)==18,"operator dispositions changed")
    groups=[set(PRIOR_VERIFIED),held,set(PRIOR_EXCLUDED),not_independent]
    classified=set.union(*groups)
    require(len(classified)==sum(map(len,groups)) and classified<=set(range(1,163)),
            "publication partitions overlap or are out of range")
    p={"previously_approved":len(PRIOR_VERIFIED),"held_review_leads":len(held),
        "previously_excluded":len(PRIOR_EXCLUDED),"operator_screen_only":len(not_independent),
        "unassessed_for_publication":len(pairs)-len(classified),"total":len(pairs)}
    require(p==receipt["publication_partition"],"publication totals changed")
    return {"previousExactPairs":[{"primaryDi":pairs[i-1][0],"publicRecordKey":pairs[i-1][1]}
                                 for i in sorted(PRIOR_VERIFIED)],
            "scope":{"admitted":p["previously_approved"],"scopeUnresolved":p["held_review_leads"],
                     "previouslyExcluded":p["previously_excluded"],"operatorOnly":p["operator_screen_only"],
                     "unassessed":p["unassessed_for_publication"],"discoveryPairs":len(pairs)}}


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream",type=Path,required=True)
    cli.add_argument("--check",type=Path,default=HERE/"receipt.json")
    cli.add_argument("--check-runtime",type=Path,default=HERE/"runtime.json")
    args=cli.parse_args()
    raw=subprocess.check_output(["git","-C",str(args.upstream),"show",f"{COMMIT}:{COMPARATOR_PATH}"])
    produced=audit(raw,json.loads(args.check.read_text()))
    require(produced==json.loads(args.check_runtime.read_text()),"approved projection differs")
    print(json.dumps(produced["scope"],indent=2))


if __name__=="__main__":
    main()
