"""Reconcile attributed holder roles without duplicating shared award keys."""
import argparse
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import re
PIN={
    "decp-2022-marches-exclus":"b40a5ce424590aa2d85084c9a423d90252d3ba8a22202193a62874533698a3a3",
    "decp-2022-marches-valides":"c5ae854e5b5eccfe426304aa06e3e6eb018c5bc56d4d68c5ab965004da6c1da6",
    "decp-v3-marches-invalides":"b40a5ce424590aa2d85084c9a423d90252d3ba8a22202193a62874533698a3a3",
    "decp-v3-marches-valides":"e6e05afebdf729b1568b13e46fb4b373391bbce77ea4e8f8c73a3213c141ebd6",
}
SETS={"BIOCYTEX":["34789798500029","34789798500037","34789798500045"],"STAGO BIOCARE":["84102571100018"],"AGRO BIO":["30457843800018","30457843800026"]}
MAIN="9f825aee6b74e1987fa49256baf9662d69f575222a429edbd10c8af3239a0b27"
HQ="30515140900136"
BIO="84102571100018"
SSA=("15100002301258","2822612")
AP_HM=("26130008100484","25")
PREVIOUS=("13000501000033","2026F00222")
def key(r):return (str(r["acheteur_id"]),r["id"])
def read(path,digest):
    raw=path.read_bytes()
    assert sha256(raw).hexdigest()==digest
    return json.loads(raw,parse_float=Decimal),{"bytes":len(raw),"sha256":digest}
def verify(folder,main_capture):
    records={}
    for f,digest in PIN.items():
        o,pin=read(folder/(f+".json"),digest)
        assert o["total_count"]==len(o["results"])
        records[f]={"original":pin,"rows":o["results"]}
    main,_=read(main_capture,MAIN)
    pairs={key(r):r for r in main["results"]}
    matched=records["decp-2022-marches-valides"]["rows"]
    assert len(matched)==len({key(r) for r in matched})==7
    new,shared,already=[],[],[]
    for r in matched:
        pair=key(r)
        row={"buyerIdentifier":pair[0],"contractId":pair[1],"notificationAsFiled":r["datenotification"],
            "publicationAsFiled":r["datepublicationdonnees"],"holderSlots":[{"position":i,"siret":r["titulaire_id_"+str(i)]}
            for i in (1,2,3) if r["titulaire_typeidentifiant_"+str(i)]=="SIRET" and re.fullmatch(r"\d{14}",str(r["titulaire_id_"+str(i)]))]}
        if pair in pairs:
            base=pairs[pair]
            assert r["montant"]==base["montant"] and r["datenotification"]==base["datenotification"] and r["titulaire_id_1"]==base["titulaire_id_1"]==HQ
            assert r["titulaire_id_2"]==BIO
            shared.append(row); continue
        assert r["titulaire_id_1"]==BIO
        if pair==PREVIOUS:
            already.append(row); continue
        assert pair in {SSA,AP_HM}
        cents=r["montant"]*100
        assert cents==cents.to_integral_value()
        if pair==SSA:
            assert "analyseurs QUANTRA" in r["objet"] and "au profit du SSA" in r["objet"]
            scope="Quantra analyzers named for SSA, as written"
        else:
            assert r["objet"]=="REACTIFS LIES AUX AUTOMATES D'HEMOSTASE STAGO"
            scope="Reagents associated with Stago hemostasis analyzers; no model or catalogue identifier printed"
        row.update(amountReportedCents=int(cents),scope=scope)
        new.append(row)
    assert len(shared)==4 and len(already)==1 and len(new)==2
    assert len(records["decp-v3-marches-valides"]["rows"])==1
    agro=records["decp-v3-marches-valides"]["rows"][0]
    assert str(agro["titulaire_id_1"])=="30457843800026" and "CUISINE" in agro["objet"]
    assert not records["decp-2022-marches-exclus"]["rows"] and not records["decp-v3-marches-invalides"]["rows"]
    return {"checkedOn":"2026-12-09","sets":SETS,"pins":{k:v["original"] for k,v in records.items()},
        "biocareSharedBuyerAwardKeys":shared,"biocareSeparateExistingReader":already,"biocareSeparatePotentialAdditions":new,
        "biocytexExactMatches":0,"agroBioHistoricalMatches":1,"agroBioDisposition":"Kitchen sampling and analysis procurement, outside this coagulation-device portfolio. Do not admit.",
        "limits":"All rows use as-filed typed holder fields. No current ownership, payment, installed unit, delivery, manufacturer or trade inference. Exact query does not imply no records elsewhere."}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder",type=Path); p.add_argument("main_capture",type=Path);p.add_argument("--out",type=Path,required=True)
    opts=p.parse_args()
    opts.out.write_text(json.dumps(verify(opts.folder,opts.main_capture),indent=2,ensure_ascii=False)+"\n")
    print("Seven BioCare cases: four linked/shared, one existing reader, two additional.")
