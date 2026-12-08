"""Replay the original public PDFs without printing personal data."""
from decimal import Decimal
from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys

receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
root = Path(sys.argv[1])
for source in receipt["sources"]:
    f = root / source["file"]
    raw = f.read_bytes()
    assert len(raw) == source["bytes"] and hashlib.sha256(raw).hexdigest() == source["sha256"]
    pages = subprocess.check_output(["pdftotext", "-layout", f, "-"], text=True).split("\f")
    for page, tokens in source["locators"].items():
        txt = " ".join(pages[int(page) - 1].split())
        for token in tokens:
            assert token in txt, (f.name, page, token)
    if f.name == "pallars-contract.pdf":
        def cents(s):
            return int(Decimal(s.replace(".", "").replace(",", ".")) * 100)
        parsed = []
        for ref, *_ in receipt["pallars_ref_rows"]:
            entry = next(line for line in pages[3].splitlines() if ref + "-" in line)
            terms = re.search(ref+r"-.*?\s+([\d.]+)\s+([\d.,]+) €\s+([\d.,]+) €\s+([\d.,]+) €\s+([\d.,]+) €",entry)
            qty, _, _, net, gross = terms.groups()
            parsed.append([ref,int(qty.replace(".","")),cents(net),cents(gross)])
        assert parsed == receipt["pallars_ref_rows"]
        assert (sum(r[2] for r in parsed),sum(r[3] for r in parsed)) == (3469620,4198240)
    print(f.name, "verified")

registers = {}
for source in receipt["registers"]:
    raw = (root / source["file"]).read_bytes()
    assert len(raw) == source["bytes"] and hashlib.sha256(raw).hexdigest() == source["sha256"]
    registers[source["file"]] = json.loads(raw)
publ = registers["ybgg-dgi6-1.json"]
pallars, = (r for r in publ if r["codi_expedient"] == "HCPL-SU-O-21-0443")
berga, = (r for r in publ if r["codi_expedient"] == "SCC-23-2024" and r["numero_lot"] == "3")
assert len(publ) == 7 and pallars["identificacio_adjudicatari"] == berga["identificacio_adjudicatari"] == "B86141009"
r = receipt["reconciled"]
assert pallars["data_adjudicacio_contracte"][:10] == r["pallars_award"]
assert pallars["data_publicacio_adjudicacio"][:10] == r["pallars_award_published"]
assert pallars["data_formalitzacio_contracte"][:10] == r["pallars_contract_signed"]
assert berga["data_adjudicacio_contracte"][:10] == r["berga_award"]
assert berga["data_formalitzacio_contracte"][:10] == r["berga_formalized_local"]
assert berga["data_publicacio_formalitzacio"][:10] == r["berga_published"]
assert (berga["import_adjudicacio_sense"], berga["import_adjudicacio_amb_iva"]) == ("64407.60", "77933.20")
exts = sorted((x for x in registers["hb6v-jcbf-1.json"]
               if x["codi_expedient"] == "HCPL-SU-O-21-0443" and x.get("numero_prorroga")),
              key=lambda x: int(x["numero_prorroga"]))
assert len(exts) == 3
for actual, saved in zip(exts, r["pallars_extensions"]):
    assert actual["data_inici_prorroga"][:10] == saved.get("signed_start", saved["start"])
    assert actual["data_fi_prorroga"][:10] == saved["end"]
    assert Decimal(actual["import_adjudicacio"]) * 100 == saved["net_cents"]
actions = registers["8idu-wkjv-1.json"]
assert [(a["data"][:10], a["data_fi"][:10]) for a in sorted(actions,key=lambda x:x["data"])] == [
    (r["pallars_extensions"][i]["start"], r["pallars_extensions"][i]["end"]) for i in (0, 2)]
index = registers["pallars-execution-index-1.json"]
lot, = index["publicacio"]["dadesPublicacioLot"]
assert index["codiExpedient"] == "HCPL-SU-O-21-0443"
assert [evt["denominacioProrroga"]["ca"] for evt in lot["prorrogues"]] == ["1 pròrroga", "2 pròrroga"]
assert [(evt["resolucioProrroga"]["ca"][0]["id"], evt["formalitzacioProrroga"]["ca"][0]["id"])
        for evt in lot["prorrogues"]] == [(301894261,301894262),(301894267,301894268)]
print("Four register captures, including paired extension publication references, verified")
