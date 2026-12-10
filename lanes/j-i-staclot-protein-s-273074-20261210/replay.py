"""Replay narrow factual metadata from exact government publisher bytes."""
import hashlib, html, json, re, subprocess, sys
from pathlib import Path

d = Path(sys.argv[1])
files = {
 "fda-res.json": ("https://api.fda.gov/device/recall.json?search=res_event_number%3A99531&limit=10","19ee478d676e7a0b5a2085b66fcac6d56b2b29398012517ef3506ebab426d336"),
 "fda-enforcement.json": ("https://api.fda.gov/device/enforcement.json?search=recall_number%3A%22Z-3047-2026%22&limit=3","9db888d254565f0795b57f78ac97e9f840ad13433c45c1761109da544e0eac4e"),
 "fda-detail.html": ("https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=221774","272163aae4888e5b2d2a24a14868b4a60ae5aa112446543d637d14bffae16559"),
 "dk-web.html": ("https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2026/07/diagnostica-stago-anbefaler-ophoer-af-brugen-af-visse-lotnumre-af-sta-staclot-protein-s,-da-de-kraever-hyppigere-kalibrering/","2ff949cdf2e98fe2b68311d930bc2ac5132630ebaf7eb163e648a3ee53f2770d"),
 "dk.pdf": ("https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2026/07/diagnostica-stago-anbefaler-ophoer-af-brugen-af-visse-lotnumre-af-sta-staclot-protein-s,-da-de-kraever-hyppigere-kalibrering/~/media/8846F4B7AE7F4487B6DD001A00FD24E1.ashx","f4088f047033deab0744ca82e2c86479834ec0141d06a8fe363a7c3b5c66f85a"),
 "nl-web.html": ("https://www.igj.nl/documenten/fsn-2026/08/18/diagnostica-stago-rc-26-0004-sta-staclot-protein-s","5aae73d86ab1a64fa846c4ac059a47c781487903f568ff11b7f249fdbce47d20"),
 "colombia-web.html": ("https://www.invima.gov.co/alertas-sanitarias/sta-staclot-protein-s","b0d0e895990e1b25d9236cf8e4d7d196ebc057ec0eef368b8415a4a09a97b24c"),
 "colombia.pdf": ("https://www.invima.gov.co/alertas-sanitarias/10003/pdf","c7b4b538f45f8e7a1f2a5a5db580d4e04325449f0104ce499e69fe8ef2f7d97f"),
}
sources = {}
for fn,(url,sha) in files.items():
    b=(d/fn).read_bytes()
    assert hashlib.sha256(b).hexdigest()==sha, fn
    sources[fn]={"url":url,"sha256":sha,"bytes":len(b)}

def web(fn):
    return re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]*>"," ",(d/fn).read_text()))).strip()

def pdf(fn, page="1"):
    return re.sub(r"\s+"," ",subprocess.check_output(["pdftotext","-f",page,"-l",page,"-layout",str(d/fn),"-"]).decode()).strip()

def single(fn):
    v=json.loads((d/fn).read_bytes()); assert v["meta"]["results"]["total"]==1 and len(v["results"])==1
    return v["results"][0]

res, en = single("fda-res.json"), single("fda-enforcement.json")
recall, event, lot, fda_ref, eu_ref, notice = "Z-3047-2026","99531","273074","00746","0746","RC-26-0004"
assert res["product_res_number"]==en["recall_number"]==recall and res["res_event_number"]==en["event_id"]==event
assert res["cfres_id"]=="221774"
assert res["event_date_initiated"]=="2026-07-29" and en["recall_initiation_date"]=="20260729"
assert res["event_date_posted"]=="2026-08-28" and en["report_date"]=="20260909"
assert en["classification"]=="Class II" and en["product_quantity"]==res["product_quantity"]=="5220 units"
assert en["distribution_pattern"]==res["distribution_pattern"] and en["code_info"]==res["code_info"]
locs=re.findall(r"\b[A-Z]{2}\b",res["distribution_pattern"].split("of ",1)[1])
assert len(locs)==18 and len(set(locs))==17 and locs.count("NJ")==2 and locs[-1]=="PR"
assert f"(10){lot}(241){fda_ref}" in res["code_info"] and "(01)3607450007466" in res["code_info"]
assert all(x in web("fda-detail.html") for x in ["Date Posted August 28, 2026","Recall Number "+recall,"Recall Event ID "+event,f"(10){lot}(241){fda_ref}","Quantity in Commerce 5220 units"])
den, danishLetter, dutch = web("dk-web.html"),pdf("dk.pdf"),web("nl-web.html")
assert all(x in den for x in [notice,"2026073131","22. juli 2026"])
assert all(x in danishLetter for x in [notice,f"(ref. {eu_ref}) lot {lot}",f"(10){lot}(241){fda_ref}","20th July 2026","(01)3607450007466"])
assert all(x in dutch for x in [notice,lot,"18-08-2026","Datum FSN: 20-07-2026"])
co, coPDF, coStatement = web("colombia-web.html"),pdf("colombia.pdf"),pdf("colombia.pdf", "2")
importers=["ANNAR DIAGNÓSTICA IMPORT S.A.S.","DISTRIQUIMICOS ALDIR S.A.S"]
registrations=["2020RD-0006381","2024RD-0009009"]
assert all(x in co and x in coPDF for x in ["257-2026",lot,*registrations,*importers])
assert all(x in co and x in coStatement for x in [*importers,"no ha sido importado por dichos importadores"])
assert "20-08-2026" in co and "Situación cerrada" in co
print(json.dumps({"checkedOn":"2026-12-10","sources":sources,"reference":{"fdaCatalogue":fda_ref,"europeAndColombiaTextCatalogue":eu_ref,"lot":lot},
 "unitedStates":{"recall":recall,"event":event,"detailId":"221774","initiated":"2026-07-29","recallDatabasePosted":"2026-08-28","enforcementReportDate":"2026-09-09","classification":en["classification"],"quantityInCommerce":5220,"printedLocations":len(locs),"uniqueStateOrTerritoryCodes":len(set(locs)),"aggregateOnly":True},
 "manufacturerNotice":{"reference":notice,"letterDate":"2026-07-20","hosts":[{"country":"DK","localCase":"2026073131","posted":"2026-07-22"},{"country":"NL","posted":"2026-08-18"}]},
 "colombia":{"notice":"257-2026","posted":"2026-08-20","statusAsCaptured":"Situación cerrada","registrationNumbers":registrations,"nonImportStatementPdfPage":2,"nonImportStatementsAsAttributedTo":importers,"nationwideAbsenceEstablished":False},
 "limits":{"newCanonicalAdmissions":0,"singleManufacturerNoticeAcrossTwoHosts":True,"usAggregateNotInferredForOtherCountries":True,"shipmentRoutesOrOtherCountryDistributionInferred":False}},indent=2,ensure_ascii=False))
