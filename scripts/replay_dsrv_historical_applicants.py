"""Original pinned FDA archive replay for DSRV historical product-line candidates."""
import argparse,csv,datetime,io,json,re,zipfile
from pathlib import Path
import importlib.util
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('dsrv_group_discovery',ROOT/'scripts/discover-stago-fda-group-applicants.py')
discovery=importlib.util.module_from_spec(spec);spec.loader.exec_module(discovery)
archive=discovery.archive
ALIASES=("DSRV","GRADIPORE","GRAOIPORE","LIFE DIAGNOSTICS","OCTAPHARMA")
DSRV_KEYS={"K132076","K132130","K993332","K922156","K922326"}
CODES={"GIR","GGC"}
MARKERS=("GRADIPLASMA","LUCOR","LUPO TEST","LA SCREEN","LA CONFIRM","LUPUS ANTICOAGULANT","RUSSEL VIPER VENOM","RUSSELL VIPER VENOM")
def scope(applicant,name,code,key):
    alias=discovery.prefix(discovery.norm(applicant),ALIASES)
    if not alias: return None
    if key in DSRV_KEYS: return (alias,"known_dsrv_listing_reference")
    if alias=="DSRV": return (alias,"held_distinctive_dsrv_applicant")
    label=" "+discovery.norm(name)+" "
    if code in CODES and any(" "+m+" " in label for m in MARKERS):
        return (alias,"held_predecessor_product_marker_and_code")
    return (alias,"excluded_no_scoped_product_evidence")
def scan(raw,part,pin,expected):
    archive.require(archive.sha(raw)==pin["sha256"] and len(raw)==pin["bytes"],"archive vintage drift")
    rows=[];counts={};excluded={};scanned=0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        member=pin["member"]
        archive.require(z.namelist()==[member["name"]],"member mismatch")
        m=z.getinfo(member["name"])
        archive.require(m.file_size==member["bytes"] and f"{m.CRC:08x}"==member["crc32"],"member fingerprint mismatch")
        with io.TextIOWrapper(z.open(m),encoding="cp1252",errors="replace",newline="") as f:
            reader=csv.DictReader(f,delimiter="|")
            archive.require(reader.fieldnames and set(archive.FIELDS).issubset(reader.fieldnames),"FDA schema mismatch")
            for ordinal,row in enumerate(reader,2):
                scanned+=1
                hit=scope(row["APPLICANT"],row["DEVICENAME"],row["PRODUCTCODE"],row["KNUMBER"])
                if not hit: continue
                alias,disposition=hit
                counts[alias]=counts.get(alias,0)+1
                if disposition.startswith("excluded"):
                    excluded[alias]=excluded.get(alias,0)+1;continue
                archive.require(archive.KEY.fullmatch(row["KNUMBER"]) and all(row.get(k) and "\ufffd" not in row[k] for k in archive.FIELDS),"malformed selected row")
                rows.append({"application":row["KNUMBER"],"applicantAsFiled":row["APPLICANT"],"deviceNameAsFiled":row["DEVICENAME"],"productCode":row["PRODUCTCODE"],"decisionDate":datetime.datetime.strptime(row["DECISIONDATE"],"%m/%d/%Y").date().isoformat(),"decisionCode":row["DECISION"],"partition":part,"logicalRecord":ordinal,"disposition":disposition,"currentHolder":"unknown","publicationStatus":"held" if disposition.startswith("held") else "existing_evidence_only"})
    archive.require(scanned==pin["scannedLogicalRows"] and counts==expected,"prior alias denominator drift")
    archive.require(sum(counts.values())==len(rows)+sum(excluded.values()),"disposition mismatch")
    return {"scanned":scanned,"aliasRows":counts,"excludedByAlias":excluded,"rows":rows}
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=Path,required=True);args=p.parse_args()
    original=json.loads((ROOT/"docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json").read_text())
    prior=json.loads((ROOT/"docs/audits/stago-fda-group-applicant-original-receipt-2026-12-04.json").read_text())
    parts={}
    for part in archive.PARTITIONS:
        expected={k:v for k,v in prior["coverage"][part]["applicantAliasRows"].items() if k in ALIASES}
        parts[part]=scan(archive.fetch_archive(part),part,original["archives"][part],expected)
    rows=[row for part in parts.values() for row in part["rows"]]
    keys=[row["application"] for row in rows]
    archive.require(len(set(keys))==len(keys) and DSRV_KEYS.issubset(keys),"missing or duplicate reference")
    alias_total=sum(sum(part["aliasRows"].values()) for part in parts.values())
    summary={"originalRowsScanned":sum(part["scanned"] for part in parts.values()),"aliasRows":alias_total,"knownDsrvKeys":len(DSRV_KEYS),"additionalHeldKeys":len(rows)-len(DSRV_KEYS),"excludedUnscoped":alias_total-len(rows),"admitted":0}
    report={"scope":"Prior pinned FDA archive; exact historical applicant and bounded product/code scope, no predecessor ownership assumption; unscoped records aggregate only.","summary":summary,"partitions":parts}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(summary))
if __name__=="__main__":main()
