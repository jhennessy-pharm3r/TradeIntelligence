"""Replay exact administrative French procurement responses; not a spending total."""
from collections import Counter, defaultdict
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
import argparse,json,re
HERE=Path(__file__).resolve().parent
PIN={
 "meta.json":"147342f5a6e2d0ca39c581411ffee311b48877fb8f92553ea96e4d70795284a9",
 "all13.json":"9f825aee6b74e1987fa49256baf9662d69f575222a429edbd10c8af3239a0b27",
 "hq-p1.json":"9f825aee6b74e1987fa49256baf9662d69f575222a429edbd10c8af3239a0b27",
 "collisions.json":"48bc5db8a479605b68f8f00670fe4166731560b93a22d46e0ec5233bdba806cb",
 "decp-2022-marches-exclus.meta.json":"622bb126cdb22c7f702367223fc068e604d0ca53284f7e6d138193973dd26543",
 "excluded-typed.json":"2749112c11db6d0ed8f87db3f6559e5f7ed4eeee583185309add4c5842569aa1",
}
SIRETS=["30515140900029","30515140900037","30515140900045","30515140900052","30515140900060","30515140900078","30515140900086","30515140900094","30515140900102","30515140900110","30515140900128","30515140900136","30515140900144"]
HQ="30515140900136"
COLLISIONS={
 ("13000222300027","20259179000000"):"Separate publication dates; later row prints modification ID 1. Preserve both reported values, no addition.",
 ("13000501000033","2024F10712"):"Conflicting amounts on same buyer, ID, CPV and dates. No modification or replacement established.",
 ("13000501000033","2024F11451"):"Conflicting amounts on same buyer, ID, CPV and dates. No modification or replacement established.",
}
def amount_cents(x):
 v=Decimal(x)*100
 assert v==v.to_integral()
 return int(v)
def holder(x):
 return [(i,str(x.get("titulaire_id_"+str(i))),x.get("titulaire_typeidentifiant_"+str(i))) for i in range(1,4) if str(x.get("titulaire_id_"+str(i))) in SIRETS]
def key(x):
 assert re.fullmatch(r"\d{14}",str(x["acheteur_id"])) and x["id"]
 return (str(x["acheteur_id"]),x["id"])
def verify(folder):
 rows,pins={},{}
 for f,d in PIN.items():
  b=(folder/f).read_bytes(); assert sha256(b).hexdigest()==d
  pins[f]={"bytes":len(b),"sha256":d};rows[f]=json.loads(b,parse_float=Decimal)
 assert rows["hq-p1.json"]==rows["all13.json"]
 for f in ["meta.json","decp-2022-marches-exclus.meta.json"]:
  m=rows[f]["metas"]["default"]; assert m["publisher"]=="DAJ" and m["license"]=="Licence Ouverte v2.0 (Etalab)"
 ok=rows["all13.json"]; no=rows["excluded-typed.json"]
 assert ok["total_count"]==len(ok["results"])==64
 assert no["total_count"]==len(no["results"])==5
 for x in ok["results"]+no["results"]: assert holder(x)==[(1,HQ,"SIRET")]
 grouped,blocked,extras=defaultdict(list),Counter(),defaultdict(list)
 for x in ok["results"]: grouped[key(x)].append(x)
 for x in no["results"]: blocked[key(x)]+=1
 assert len(grouped)==61 and len(blocked)==3 and not set(grouped)&set(blocked)
 assert len({a for a,b in grouped})==17
 assert {k for k,v in grouped.items() if len(v)>1}==COLLISIONS.keys()
 for x in rows["collisions.json"]["results"]: extras[key(x)].append(x)
 assert {k:len(v) for k,v in extras.items()}=={k:2 for k in COLLISIONS}
 out=[]
 for (buyer,id_),items in sorted(grouped.items()):
  main={"buyerIdentifier":buyer,"contractId":id_}
  if (buyer,id_) in COLLISIONS:
   assert sorted((x["montant"],x["datepublicationdonnees"]) for x in items)==sorted((x["montant"],x["datepublicationdonnees"]) for x in extras[(buyer,id_)])
   items=extras[(buyer,id_)]
   main["scopeNote"]=COLLISIONS[(buyer,id_)]
  main["reportedRows"]=[{"cpv":x["codecpv"],"notified":x["datenotification"],"datasetPublished":x["datepublicationdonnees"],"reportedAmountCents":amount_cents(x["montant"]),"durationMonths":x["dureemois"],"modificationId":x.get("idmodification") if x.get("idmodification") not in (None,"","CDL") else None} for x in sorted(items,key=lambda x:(x["datepublicationdonnees"],x["montant"]))]
  out.append(main)
 return {"checked":"2026-12-09","legalUnit":"305151409","searchedEstablishmentIds":SIRETS,"exactHolderSiret":HQ,
  "publisher":"DAJ, French Ministry of the Economy","licence":"Open Licence 2.0 (Etalab)","dataset":"decp-2022-marches-valides",
  "disposition":"Administrative evidence, not commercial solicitation; no site, product, shipment, payment, or contract performance claims.",
  "validRows":64,"uniqueBuyerAwardKeys":61,"buyerIdentifiers":17,
  "excludedDatasetRows":5,"excludedKeys":[{"buyerIdentifier":a,"contractId":b,"rows":r} for (a,b),r in sorted(blocked.items())],
  "knownSourceBoundaries":["2022 order normalized datasets only. Earlier datasets and exact underlying signed instruments not reconciled.","Two reported amounts conflict without a source-verified override. No spending total.","No exact Paris Robert-Debré or CHU Nîmes link is established in these responses."],
  "sourcePins":pins,"administrativeRecords":out}
if __name__=="__main__":
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("folder",type=Path);parser.add_argument("--output",type=Path,required=True);p=parser.parse_args()
 p.output.write_text(json.dumps(verify(p.folder),indent=2,ensure_ascii=False)+"\n")
 print("64 schema-conforming rows / 61 buyer-contract keys / 17 buyer IDs; 5 excluded rows / 3 separate held keys.")
