from pathlib import Path
from hashlib import sha256
from html import unescape
import json
import re
import subprocess
import sys
root=Path(sys.argv[1])
scope=json.loads(Path(__file__).with_name("receipt.json").read_text())
for item in scope["sources"]:
    p=root/item["path"]
    raw=p.read_bytes()
    assert raw==(root/"repeat"/p.name).read_bytes()
    assert len(raw)==item["length"] and sha256(raw).hexdigest()==item["sha256"]
    if item["page"] is not None:
        n=str(item["page"])
        txt=subprocess.check_output(["pdftotext","-layout","-f",n,"-l",n,str(p),"-"],text=True)
    else:
        txt=unescape(re.sub(r"<[^>]*>"," ",raw.decode("utf-8")))
    txt=" ".join(txt.split()).translate(str.maketrans("‐‑–−","----"))
    for a in item["locators"]:
        assert a.casefold() in txt.casefold(),(p.name,a)
    if p.name=="tw.pdf":
        assert "STA-Owren Koller 00360 270902 13607450003601" in txt
        assert txt.index("STA-R Evolution") < txt.index("STA-Owren Koller") < txt.index("共 10 個")
parent=scope["parent_companion"]
fixture=Path(sys.argv[2]).read_bytes()
assert sha256(fixture).hexdigest()==parent["projection_sha256"]
registry=json.loads(fixture)
rows=[x for x in registry["registry"] if x["licence"]==parent["licence"]]
assert [x["ordinal"] for x in rows]==parent["register_rows"]
assert all("STA-R Evolution" in x["product"] and "STA-Owren-Koller" in x["specification"] and x["expiryAsPrinted"]==parent["printed_expiry"] for x in rows)
device=[x for x in registry["products"] if x["licence"]==parent["licence"] and x["model"]==scope["ref"]]
assert [(x["ordinal"],x["basicDi"]) for x in device]==[(parent["tudid_row"],scope["basic_di"])]
print("Five original-source pairs verified; Taiwan's 10-unit reagent lot and separate filed parent reconcile.")
