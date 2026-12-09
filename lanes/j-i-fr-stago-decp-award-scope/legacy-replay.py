"""Reconcile the official 2019-schema DECP cohort separately from the 2022 schema."""
from collections import Counter
from decimal import Decimal
from hashlib import sha256
import argparse,json
from pathlib import Path
import re

PIN={
 "decp-v3-marches-valides.meta.json":"aad5a172ee1dfa701b88f4bfdd49af2fd02d6716b55396b0b71cf236394901d8",
 "decp-v3-marches-valides.json":"42d1fc970f182552475c870196f863dd3f0e7f97ed4a06ef047445ddf5690e95",
 "decp-v3-marches-invalides.meta.json":"d13a67a312231190c6df7c1692ede8b3bbe252d15284040e6cea65f6b5cdae0a",
 "decp-v3-marches-invalides.json":"b40a5ce424590aa2d85084c9a423d90252d3ba8a22202193a62874533698a3a3",
 "legacy-nimes.json":"eb19fe2201aca616c363d07b17c3abc7fafbc6511c7d7c9d51c00c781c609deb",
 "all13.json":"9f825aee6b74e1987fa49256baf9662d69f575222a429edbd10c8af3239a0b27",
}
HQ="30515140900136"
NIMES=("26300003600032","20192019F0639100")
def key(x):return (str(x["acheteur_id"]),x["id"])

def verify(dir_):
    rows,pins={},{}
    for f,d in PIN.items():
        raw=(dir_/f).read_bytes()
        assert sha256(raw).hexdigest()==d
        rows[f]=json.loads(raw,parse_float=Decimal)
        pins[f]={"bytes":len(raw),"sha256":d}
    for f in ("decp-v3-marches-valides.meta.json","decp-v3-marches-invalides.meta.json"):
        m=rows[f]["metas"]["default"]
        assert m["publisher"]=="DAJ" and m["license"]=="Licence Ouverte v2.0 (Etalab)"
    v=rows["decp-v3-marches-valides.json"]; n=rows["legacy-nimes.json"]
    assert v["total_count"]==len(v["results"])==18 and len({key(i) for i in v["results"]})==18
    assert rows["decp-v3-marches-invalides.json"]["total_count"]==0
    assert rows["decp-v3-marches-invalides.json"]["results"]==[]
    assert not {key(i) for i in v["results"]} & {key(i) for i in rows["all13.json"]["results"]}
    assert n["total_count"]==len(n["results"])==1 and key(n["results"][0])==NIMES
    n=n["results"][0]
    assert re.search(r"AUTOMATE GENESIA DE MARQUE STAGO",n["objet"])
    assert n["datenotification"]==n["datepublicationdonnees"]=="2019-03-04"
    assert n["montant"]==Decimal(520000) and n["dureemois"]==84
    result=[]
    for a in sorted(v["results"],key=key):
        buyer,id_=key(a)
        assert str(a["titulaire_id_1"])==HQ and a["titulaire_typeidentifiant_1"]=="SIRET"
        assert not any(str(a.get("titulaire_id_"+str(i))).startswith("305151409") for i in (2,3))
        for f in ("datenotification","datepublicationdonnees"):
            assert re.fullmatch(r"\d{4}-\d{2}-\d{2}",a[f]),a[f]
        cents=Decimal(a["montant"])*100
        assert cents==cents.to_integral()
        row={"buyerIdentifier":buyer,"contractId":id_,"reportedRows":[{"notified":a["datenotification"],"datasetPublished":a["datepublicationdonnees"],
              "reportedAmountCents":int(cents),"durationMonths":a["dureemois"],"cpv":a["codecpv"],"modificationId":None}]}
        if key(a)==NIMES:
            assert a["montant"]==n["montant"] and a["dureemois"]==n["dureemois"]
            row["scopeNote"]="Reagents, consumables and maintenance for Stago GENESIA for members of the Cévennes Gard Camargue hospital group. This is not a sthemO award or evidence of a particular installation."
        elif (buyer,id_)==("26790001700018","2022701301"):
            assert a["montant"]==Decimal(150000) and a["montantmodification"]==Decimal(180000) and a["idmodification"] is None
            row["scopeNote"]="The source separately lists €180,000 in its modification amount field and €150,000 in its original amount field. No modification ID is shown. Do not add these fields or treat either as paid."
        else:
            assert a["montantmodification"] is None
        result.append(row)
    return {"checked":"2026-12-09","dataset":"decp-v3-marches-valides","visiblyDifferentFrom":"decp-2022-marches-valides",
            "exactHolderSiret":HQ,"validRows":18,"uniqueBuyerAwardKeys":18,"buyerIdentifiers":len({key(i)[0] for i in v["results"]}),
            "sources":pins,"administrativeRecords":result}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("folder",type=Path);p.add_argument("--output",type=Path,required=True);a=p.parse_args()
    a.output.write_text(json.dumps(verify(a.folder),indent=2,ensure_ascii=False)+"\n")
    print("18 separate legacy buyer-contract keys; exact original Nîmes scope is GENESIA, not sthemO.")
