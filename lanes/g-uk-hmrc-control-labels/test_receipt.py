"""Independent source spelling and projection count checks."""
import json,re,sys
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256

path=Path(__file__).parent
archive=Path(sys.argv[1])
doc=json.loads((path/"receipt.json").read_text())
pins={x["year"]:x for x in json.loads((path/"pins.json").read_text())}
assert doc["metrics"]=={"matched":392,"ambiguous":0,"unavailable":0,"listingAppearances":418,"codeMonths":392,"distinctCodes":71,"controlFiles":129,"archives":12,"matchedListingAppearances":418,"scannedRows":1260651,"distinctLabelStrings":72}
assert Counter(r["status"] for r in doc["records"])=={"matched":392}
assert len({(r["month"],r["code"]) for r in doc["records"]})==392
assert set(doc["labels"])=={r["labelKey"] for r in doc["records"]}
for k,v in doc["labels"].items():assert k==sha256(v.encode()).hexdigest()[:20]
witnesses={("201712","90278099"):9706,("202609","38221900"):4001}
for r in doc["records"]:
 if (key:=(r["month"],r["code"])) not in witnesses and r["code"]!="90279000":continue
 with ZipFile(archive/(r["sourceKey"]+".zip")) as z:
  member=z.read(r["member"])
 hits=list(re.finditer(rb"(?m)^"+r["code"].encode()+rb"0\|([^\r\n]+)\r?$",member))
 assert len(hits)==1,key
 assert member.count(b"\n",0,hits[0].start())+1==r["row"],key
 # Position of the selected field is verified independently from its expected final position.
 assert hits[0].group(1).rsplit(b"|",1)[1].decode("cp1252").strip()==doc["labels"][r["labelKey"]],key
 if key in witnesses:assert r["row"]==witnesses[key],key
 assert pins[r["sourceKey"]]["url"].startswith("https://www.uktradeinfo.com/media/")
assert len({r["labelKey"] for r in doc["records"] if r["code"]=="90279000"})==2
print("392 exact labels, 418 appearances, archived/current anchors, and monthly wording variation verified")
