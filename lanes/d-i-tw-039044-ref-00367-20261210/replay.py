"""Narrow exact identifier extraction; no clinical or full source text."""
import csv, hashlib, io, json, re, subprocess, sys, zipfile
from pathlib import Path

register, tudid, nlm, catalogue = map(Path, sys.argv[1:])
source = {}
for path, key, url, digest in [
    (register, "TaiwanLicence", "https://data.fda.gov.tw/data/opendata/export/68/csv", "2d8af8bc4d36034d4b389e8ca9828be5448d0a97ce68d6a07f375a889aecf45e"),
    (tudid, "TaiwanUdi", "https://data.gov.tw/dataset/151955", "cff6f1d17bec2f83f70b33d52f555baea5a308beae2f4e47b255e06a9bc897e1"),
    (nlm, "UsNlm", "https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=13607450003670", "98502f039d1d37b7fcd1d18e6e38766b0ce29f55e79c26f60d6082afd2bb3b55"),
    (catalogue, "ManufacturerCatalogue", "https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf", "e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953"),
]:
    payload = path.read_bytes()
    assert hashlib.sha256(payload).hexdigest() == digest, key
    source[key] = {"url": url, "sha256": digest, "bytes": len(payload)}

def records(path):
    with zipfile.ZipFile(path) as archive:
        assert len(archive.namelist()) == 1
        with archive.open(archive.namelist()[0]) as raw:
            yield from enumerate(csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig")), 1)

new = "衛部醫器輸字第039044號"
old = "衛署醫器輸字第020967號"
ref, primary, unit = "00367", "13607450003670", "03607450003673"
catalogue_rows, matching_udi, new_udi, other_id_udi = [], [], [], []
for i, row in records(register):
    if row["許可證字號"] == new:
        codes = re.findall(r"\bREF\s+(\d{5})\b", row["醫器規格"])
        assert codes == [ref] and row["異動日期"] == "2026/12/04"
        assert row["通關簽審文件編號"] == "DHA05603904400"
        catalogue_rows.append({"row": i, "licence": new, "field": "醫器規格", "printedRef": ref})
assert i == 105388 and [row["row"] for row in catalogue_rows] == [105329, 105330]
for i, row in records(tudid):
    di, licence = row["基本DI"], row["許可證字號（類型）"]
    if licence == new:
        new_udi.append(i)
    if di == primary:
        matching_udi.append({"row": i, "licence": licence, "model": row["型號"], "basicDi": di})
    if di == unit:
        other_id_udi.append(i)
assert i == 691565 and matching_udi == [{"row": 609145, "licence": old, "model": ref, "basicDi": primary}]
assert not new_udi and not other_id_udi
device = json.loads(nlm.read_bytes())["gudid"]["device"]
ids = {x["deviceIdType"]: x["deviceId"] for x in device["identifiers"]["identifier"]}
assert ids == {"Primary": primary, "Unit of Use": unit}
assert device["versionModelNumber"] == ref and device["catalogNumber"] is None
page = subprocess.check_output(["pdftotext","-f","61","-l","61","-layout",str(catalogue),"-"]).decode()
assert sum(bool(re.match(r"^\s*00367\s+STA-CaCl2\b",line)) for line in page.splitlines()) == 1
print(json.dumps({"sources":source,"taiwanLicence":{"rowCount":105388,"distinctNewLicenceKeys":1,"specificationRows":catalogue_rows},
 "taiwanUdi":{"rowCount":691565,"exactPrimaryCorrespondence":matching_udi,"newLicenceKeyRows":len(new_udi),"usUnitOfUseBasicDiRows":len(other_id_udi)},
 "usNlm":{"model":ref,"catalogueField":None,"primaryDi":primary,"unitOfUseDi":unit},
 "manufacturerCatalogue":{"ref":ref,"printedPage":59,"pdfPage":61},
 "counts":{"newProductAdmissions":0,"newCanonicalFindings":0,"confirmedDiUnderNewLicence":0},
 "limits":"A printed catalogue reference ties product context together, not regulatory keys. The UDI joins to the older licence only in the captured Taiwan data. No replacement, Taiwan UDI for the newer licence, availability, import, distribution or shipment is inferred."},indent=2,ensure_ascii=False))
