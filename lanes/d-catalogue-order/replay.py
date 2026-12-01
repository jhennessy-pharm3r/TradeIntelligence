"""Check bounded catalogue order identifiers against exact manufacturer original PDFs."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess
import unicodedata

RECEIPT = Path(__file__).with_name("receipt.json")


def checked(value, message):
    if not value:
        raise ValueError(message)


def clean(s):
    return unicodedata.normalize("NFC", s).replace("\x07", " ")


def has_pair(text, ref, designation, label_position):
    lines = [clean(s).expandtabs(8) for s in text.splitlines() if s.strip()]
    # Match a complete REF token beginning the first or a separate layout column.
    token = r"(?:^\s*|\s{2,})" + re.escape(ref) + r"(?=\s+|$)"
    label = r"\s+".join(map(re.escape, designation.split()))
    if label_position == "same":
        return sum(bool(re.search(token+r"\s+"+label+r"(?=\s{2,}|\s*$)", line)) for line in lines) == 1
    checked(label_position == "previous", "unsupported layout allowance")
    # Wrapped labels must be on the immediately preceding nonblank line, above an exact REF row.
    return sum(bool(re.search(token, line)) and bool(re.fullmatch(r"\s*"+label+r"\s*", lines[i-1]))
               for i,line in enumerate(lines) if i) == 1


def replay(directory, upstream, plan):
    pin = plan["upstream"]
    raw = subprocess.check_output(["git","-C",upstream,"show",pin["commit"]+":"+pin["path"]])
    checked(sha256(raw).hexdigest()==pin["sha256"], "changed pinned comparator")
    products = json.loads(raw)["products"]
    refs = {r["reference_number"] for r in products}
    checked(len(refs)==len(products)==pin["referenceCount"], "changed comparator count")
    selected = {r["ref"] for r in plan["records"]}
    checked(selected<=refs and all(re.fullmatch(r"[0-9]{5}",r) for r in selected), "invalid selected comparator subset")
    counts = dict(selectedRefs=len(selected),unassessedRefs=len(refs-selected),plannedEditionPairs=0,accepted=0,rejected=0,unresolved=0)
    for year,doc in plan["docs"].items():
        p = directory / (year+".pdf")
        b = p.read_bytes()
        checked(len(b)==doc["bytes"] and b.startswith(b"%PDF-") and sha256(b).hexdigest()==doc["sha256"], "manufacturer PDF changed: "+year)
        info = subprocess.check_output(["pdfinfo",str(p)],text=True)
        checked(re.search(r"(?m)^Pages:\s+"+str(doc["pageCount"])+r"\s*$",info), "PDF page count changed: "+year)
        text = subprocess.check_output(["pdftotext","-layout",str(p),"-"],text=True).split("\f")
        checked(not text[-1].strip() and len(text)==doc["pageCount"]+1,"PDF extraction lost pages: "+year)
        rows = [r for r in plan["records"] if r["edition"]==year]
        checked(len(rows)==len(selected) and {r["ref"] for r in rows}==selected,"duplicate or missing selected edition pairs")
        for r in rows:
            counts["plannedEditionPairs"] += 1
            found = [i for i, page in enumerate(text[:-1],1) if has_pair(page,r["ref"],r["designation"],r["labelPosition"])]
            # Every admitted appearance must be in the reviewed ordering or item table, not a name-only page.
            checked(found==r["pdfPages"],f"source row/label pairing changed: {year} {r['ref']}: {found}")
            for page in found:
                anchor = doc["anchors"].get(str(page))
                checked(anchor and anchor in text[page-1],f"order table header not found: {year} p{page}")
            counts["accepted" if found else "unresolved"] += 1
    checked(counts==plan["selection"],"coverage receipt mismatch")
    return counts


def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument("--upstream",required=True)
    p.add_argument("--originals",type=Path,required=True)
    a=p.parse_args()
    print(json.dumps(replay(a.originals,a.upstream,json.loads(RECEIPT.read_text())),indent=2))


if __name__=="__main__":
    main()
