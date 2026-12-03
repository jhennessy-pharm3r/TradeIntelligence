"""Bounded sequential direct-source replay plus independent current-rule comparison."""
import argparse
import json
from pathlib import Path
import tempfile
import urllib.error
import zipfile
from acquire_one import (COVERAGE_URL,MANIFEST_URL,LIMITS,fetch,projection_from_git,
                         manifest_inventory,classify)
from replay import UPSTREAM,COVERAGE_SHA256,load_pins,verify_archive,require
from selection_audit import policy_from_pins,scan_manufacturer_selection,REGISTRY_BLOB,RULE_BLOB

BASE="https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/"+UPSTREAM+"/"
REGISTRY_URL=BASE+"data/stago/facility_registry.json"
RULE_URL=BASE+"scripts/build_stago_historical.py"
# The three next-smallest pinned archives, one request at a time, no retries.
BATCH={
    "2023-08":(135947600,"d64fce886341c48b329364bf78663c8b633c0bab94ab3c9f3cbc108c9cf0d8f5"),
    "2021-04":(139302623,"edab5b288a047e59c08f2d5d17186c4a4f06f966e44a6920676fa69e35874b9b"),
    "2023-02":(140789551,"066792cb506ca37ad2ba5fcce5273272fc37eec8bcb200055bffe8fb9f58bc46"),
}
def archive_url(month):
    return "https://datadashboard.fda.gov/content/sdata/Shipment-Details-"+month+".zip"

def main(receipt):
    root=Path(__file__).resolve().parents[2]
    out={"schema":"fda-bounded-original-replay-batch.v1","upstreamCommit":UPSTREAM,
         "months":list(BATCH),"reuseCleared":False,"canonicalAdmissions":0,
         "runtimePublication":False,"independentReview":False,"results":{}}
    try:
        require(len(BATCH)<=3 and sum(x[0] for x in BATCH.values())<=512*1024*1024,"Batch size boundary exceeded")
        LIMITS[REGISTRY_URL]=1024*1024;LIMITS[RULE_URL]=1024*1024
        for month,(size,_) in BATCH.items():
            LIMITS[archive_url(month)]=size
        with tempfile.TemporaryDirectory(prefix="fda-batch-") as directory:
            tmp=Path(directory)
            coverage=fetch(COVERAGE_URL,tmp/"coverage.json")
            require(coverage["sha256"]==COVERAGE_SHA256,"Pinned coverage digest mismatch")
            out["coverage"]={**coverage,"status":"verified"}
            projection=projection_from_git(root,tmp/"projection")
            require(projection["treeMatches"] and projection["checkoutMatches"],"Immutable projection tree mismatch")
            out["projection"]={"head":projection["head"],"status":"verified","files":len(projection["files"])}
            manifests,selected=load_pins(tmp/"coverage.json",tmp/"projection")
            availability=fetch(MANIFEST_URL,tmp/"availability.json")
            inventory=manifest_inventory(tmp/"availability.json")
            out["availability"]={**availability,"status":"checked","listedMonthCount":inventory["listedMonthCount"],
                                 "lastListedMonth":inventory["lastListedMonth"]}
            require(set(BATCH)<=set(inventory["listedMonths"]),"Target month absent from publisher inventory")
            registry=fetch(REGISTRY_URL,tmp/"registry.json")
            rule=fetch(RULE_URL,tmp/"rule.py")
            feis,aliases=policy_from_pins(tmp/"registry.json",tmp/"rule.py")
            out["selectionPolicy"]={"registryGitBlob":REGISTRY_BLOB,"ruleGitBlob":RULE_BLOB,
                "registrySha256":registry["sha256"],"ruleSha256":rule["sha256"],
                "feiCount":len(feis),"aliasCount":len(aliases),
                "scope":"Current pinned manufacturer-only policy; no historical policy or relationship validation"}
            for month,(size,sha) in BATCH.items():
                entry={"url":archive_url(month),"status":"not-attempted"}
                out["results"][month]=entry
                path=tmp/"archive.zip"
                try:
                    require(manifests[month]["archive_bytes"]==size and manifests[month]["archive_sha256"]==sha,
                            "Publisher archive hash or size mismatch")
                    acquired=fetch(archive_url(month),path)
                    entry.update(acquired,status="downloaded")
                    require(acquired["bytes"]==size and acquired["sha256"]==sha,"Publisher archive hash or size mismatch")
                    with zipfile.ZipFile(path) as z:
                        entry["ancillaryNonCsvMembers"]=sum(not i.is_dir() and not i.filename.lower().endswith(".csv") for i in z.infolist())
                        entry["zipCommentCount"]=sum(bool(i.comment) for i in z.infolist())+bool(z.comment)
                    entry["replay"]=verify_archive(path,manifests[month],selected[month])
                    entry["status"]="verified"
                    entry["currentRuleAudit"]=scan_manufacturer_selection(path,selected[month],feis,aliases)
                except Exception as exc:
                    entry.update(classify(exc))
                    # Stop on any acquisition, schema, parser, access or integrity failure.
                    break
                finally:
                    path.unlink(missing_ok=True)
    except Exception as exc:
        out["batchFailure"]=classify(exc)
    finally:
        receipt.parent.mkdir(parents=True,exist_ok=True)
        receipt.write_text(json.dumps(out,indent=2,sort_keys=True)+"\n",encoding="utf-8")
        print(json.dumps(out,indent=2,sort_keys=True))
    return 0 if not out.get("batchFailure") and len(out["results"])==len(BATCH) and all(
        x.get("status")=="verified" and x.get("currentRuleAudit",{}).get("status")=="reconciled"
        for x in out["results"].values()) else 1

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--receipt",type=Path,required=True)
    raise SystemExit(main(p.parse_args().receipt))
