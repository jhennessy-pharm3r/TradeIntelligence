"""Validate the pinned original export and narrow factual identity projection."""
from collections import Counter
import csv
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys

receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
extract = receipt["extract"]
data_file, swiss_pdf, dutch_pdf = map(Path, sys.argv[1:])

def verify(path, size, expected):
    assert path.stat().st_size == size, path
    with path.open("rb") as f:
        assert hashlib.file_digest(f, "sha256").hexdigest() == expected, path

verify(data_file, extract["compressedBytes"], extract["sha256"])
for path, row in zip([swiss_pdf, dutch_pdf], receipt["fieldSafetyNotice"]["sources"], strict=True):
    verify(path, row["bytes"], row["sha256"])

pins = receipt["devices"]
primary = {r["PRIMARY_DI"] for r in pins}
basic = {r["BASIC_UDI"] for r in pins}
refs = set(receipt["extractReferenceCollisionCountAcrossAllManufacturers"])
cols = list(pins[0])
names = re.compile(r"STAGO|TCOAG|BIOCYTEX|HEMO\s*SONICS|THROMBINOSCOPE", re.I)
matched, reference_counts, identifier_versions = Counter(), Counter(), Counter()
out = []
count = 0
with gzip.open(data_file, "rt", encoding="utf-8", newline="") as f:
    reader = csv.reader(f, strict=True)
    header = next(reader)
    assert len(header) == len(set(header)) == extract["headerColumnCount"]
    idx = {name:header.index(name) for name in cols}
    ii, ib, ir, ins, inm, iv = (idx[k] for k in ["PRIMARY_DI","BASIC_UDI","REFERENCE","MF_SRN","MF_NAME","VERSION_NUMBER"])
    for row in reader:
        assert len(row) == len(header), count
        count += 1
        exact = row[ii] in primary or row[ib] in basic
        if exact:
            out.append({name:row[i] for name,i in idx.items()})
        if row[ir] in refs:
            reference_counts[row[ir]] += 1
        if names.search(row[inm]) or exact:
            matched[row[ins], row[inm]] += 1
            identifier_versions[row[ii], row[ib], row[ins], row[iv]] += 1
assert count == extract["rowsScanned"] and reference_counts == receipt["extractReferenceCollisionCountAcrossAllManufacturers"]
assert sum(matched.values()) == extract["candidateRows"]
assert len(identifier_versions) == extract["uniqueCandidateIdentifierVersionKeys"]
assert matched == {(r["SRN"],r["name"]):r["rows"] for r in extract["manufacturerLabels"]}
assert sorted(out,key=lambda r:r["PRIMARY_DI"]) == sorted(pins,key=lambda r:r["PRIMARY_DI"])
print(f"{count:,} valid CSV rows; {sum(matched.values())} scoped records; {len(out)} exact identities.")
