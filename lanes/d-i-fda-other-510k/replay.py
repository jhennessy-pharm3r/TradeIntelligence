"""Reconcile additional fixed legacy K numbers against one official FDA archive."""
import csv
from hashlib import sha256
import importlib.util
import io
import json
from pathlib import Path
import re
import sys
import zipfile

UPSTREAM = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
PATH = "data/stago/published/510k.json"
LEGACY = ("legacy-510k.json", 11758, "16c8c581176c83303d4f134db76fd9f0d2777443d23a33fec09ad11938fa0e85")
ARCHIVE = ("pmn96cur.zip", 6967539, "3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7")
MEMBER = "pmn96cur.txt"
NAME = re.compile(r"K[0-9]{6}")


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def checked(directory, spec):
    file, size, digest = spec
    raw = (directory / file).read_bytes()
    require(len(raw) == size and sha256(raw).hexdigest() == digest, "Unreviewed original bytes: " + file)
    return raw


def cohort(data):
    entries = json.loads(data)["records"]
    require(len(entries) == 35 and all(x["type"] == "direct_applicant_name_review" for x in entries),
            "Unreviewed legacy candidate family")
    rows = [x["record"] for x in entries]
    keys = [x["k_number"] for x in rows]
    require(len(set(keys)) == 35, "Duplicate legacy candidate")
    non_k = [x["k_number"] for x in rows if not NAME.fullmatch(x["k_number"])]
    require(non_k == ["DEN180017"], "Unexpected non-510(k) key")
    included = {x["k_number"]: x for x in rows if NAME.fullmatch(x["k_number"]) and x["product_code"] not in {"JPA", "GGN"}}
    require(sum(x["product_code"] == "JPA" for x in rows) == 8
            and sum(x["product_code"] == "GGN" for x in rows) == 3 and len(included) == 23,
            "Unexpected cohort sizes")
    return included


def load_checked_decision_parser():
    # Reuse the established exact FDA archive matcher; its old cohort wrapper is not used.
    path = Path(__file__).resolve().parent.parent / "d-e-decisions" / "replay.py"
    spec = importlib.util.spec_from_file_location("exact_fda_decision_parser", path)
    original = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(original)
    return original


def records(raw, selected):
    parser = load_checked_decision_parser()
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        require(z.namelist() == [MEMBER], "Unexpected archive member inventory")
        i = z.getinfo(MEMBER)
        require(i.file_size == 20769872 and i.CRC == 0xeca16ee2 and i.date_time[:3] == (2026, 11, 30),
                "Unreviewed archive member")
        with io.TextIOWrapper(z.open(i), encoding="cp1252", errors="replace", newline="") as f:
            source = csv.DictReader(f, delimiter="|")
            require(set(parser.REQUIRED).issubset(source.fieldnames or []), "Unreviewed archive fields")
            scanned = 0

            def counted():
                nonlocal scanned
                for row in source:
                    scanned += 1
                    yield row

            verified = parser.admit(counted(), selected)
    require(scanned == 101425 and len(verified) == 23, "Unreviewed archive row count")
    return scanned, verified


def evidence(spec, url):
    return {"fileName": spec[0], "bytes": spec[1], "sha256": spec[2], "url": url}


def build(directory):
    selected = cohort(checked(directory, LEGACY))
    scanned, rows = records(checked(directory, ARCHIVE), selected)
    return {
        "schema": "fda-exact-remaining-510k-archive-v1",
        "reviewedOn": "2026-12-02",
        "coverage": {"legacyRows": 35, "priorJPA": 8, "priorGGN": 3, "excludedOtherPath": 1,
                     "selected": 23, "scannedArchiveRows": scanned, "accepted": 23,
                     "rejected": 0, "unresolved": 0, "publishedToApp": 0},
        "legacyCandidateFile": {**evidence(LEGACY, "https://github.com/jhennessy-pharm3r/ImportDemo/blob/" + UPSTREAM + "/" + PATH),
                                "commit": UPSTREAM, "path": PATH},
        "fdaArchive": {**evidence(ARCHIVE, "https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip"),
                       "member": MEMBER, "memberDate": "2026-11-30", "memberCrc32": "eca16ee2",
                       "memberBytes": 20769872, "locator": "logical delimited record number, counting the header as 1"},
        "decisions": rows,
        "limits": [
            "23 exact K-number decisions in the reviewed archive, not all Stago 510(k)s or current approval or market status.",
            "No assumption that as-filed applicants share a parent, premises, exact product/REF/DI, jurisdiction beyond this U.S. source or traded goods.",
            "No comparison with separate individual FDA HTML pages for this cohort; no contacts, composition, procedures or original documents retained.",
            "The non-K De Novo key is outside the 510(k) archive review.",
        ],
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -B replay.py ORIGINALS_DIR")
    try:
        print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as e:
        raise SystemExit(f"Replay refused: {e}") from None
