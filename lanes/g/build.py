"""Independently build an FDA refusal/coverage pilot, never a physical shipment estimate."""
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
from datetime import date
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import zipfile

UPSTREAM = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
REPO = "https://github.com/jhennessy-pharm3r/ImportDemo"
FDA = "https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_"
DETAILS = "https://datadashboard.fda.gov/content/sdata/"
GROUPS = ("2002-2006", "2007-2010", "2011-2013", "2014-2018", "2019-2023", "2024-present")
# Bounded public names/FEIs reported together in the original FDA rows, not user seed attribution.
IDENTITIES = {
    "3003565434": "diagnostica stago - taverny site",
    "3009022753": "tcoag ireland limited",
}
REQUIRED = ("MFG_FIRM_FEI_NUM", "LGL_NAME", "ISO_CNTRY_CODE", "PRODUCT_CODE", "REFUSAL_DATE",
            "ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID")
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
CAP = 30_000_000

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def source_date(text):
    match = re.fullmatch(r"(\d{1,2})-([A-Za-z]{3})-(\d{2})", text)
    if not match:
        raise ValueError("unsupported FDA refusal date")
    day, month, year = match.groups()
    return date(2000 + int(year), MONTHS.index(month.title()) + 1, int(day)).isoformat()

def download(url, cap=CAP, headers=None):
    try:
        with urlopen(Request(url, headers=headers or {}), timeout=25) as res:
            b = res.read(cap + 1)
            if len(b) > cap:
                return "size_cap", None
            return res.status, b
    except HTTPError as e:
        return e.code, None
    except (URLError, TimeoutError):
        return "transport_error", None

def cover_manifest(root):
    def pinned(path):
        b = subprocess.check_output(["git", "-C", str(root), "show", UPSTREAM + ":" + path])
        return json.loads(b), {"url": f"{REPO}/blob/{UPSTREAM}/{path}", "sha256": digest(b)}
    coverage, receipt = pinned("data/stago/historical/coverage.json")
    inventory, manifest = pinned("data/stago/archive_availability.json")
    assert len(inventory["periods"]) == inventory["count"] == len(set(inventory["periods"]))
    assert inventory["periods"] == coverage["required_periods"]
    audits = {x["month"]: x["manifest"] for x in coverage["archive_audits"]}
    assert len(audits) == len(coverage["archive_audits"]) and set(audits) <= set(inventory["periods"])
    assert sorted(audits) == sorted(coverage["verified_months"])
    missing = set(coverage["missing_or_failed_months"])
    assert set(inventory["periods"]) - set(audits) == missing
    periods = []
    for month in inventory["periods"]:
        url = DETAILS + f"Shipment-Details-{month}.zip"
        if month not in audits:
            periods.append(dict(period=month,source_url=url, status="no_validated_pinned_receipt",
                                archive_sha256=None,source_rows_scanned=None,member_count=None))
            continue
        a = audits[month]
        assert url == a["official_archive_url"] and a["month"] == month
        members = a["source_members"]
        assert members and len({m["member"] for m in members}) == len(members)
        assert all(m["crcValidated"] is True and re.fullmatch(r"[0-9a-f]{64}",m["sourceMemberCompressedSha256"])
                   and re.fullmatch(r"[0-9a-f]{64}",m["sourceMemberUncompressedSha256"])
                   and re.fullmatch(r"[0-9a-f]{8}",m["sourceMemberCrc32"]) for m in members)
        n = sum(m["rows_scanned"] for m in members)
        assert n == a["counts"]["source_rows_scanned"]
        z = a.get("archive_sha256")
        assert z is None or re.fullmatch(r"[0-9a-f]{64}", z)
        periods.append(dict(period=month,source_url=url,status="upstream_receipt_schema_checked",
                            archive_sha256=z,source_rows_scanned=n,member_count=len(members)))
    totals = dict(inventory_periods=len(periods),receipt_periods=len(audits),
                  whole_zip_hash_receipts=sum(x["archive_sha256"] is not None for x in periods),
                  missing_or_failed_periods=len(missing),member_receipts=sum(x["member_count"] or 0 for x in periods),
                  source_rows_scanned_upstream=sum(x["source_rows_scanned"] or 0 for x in periods),
                  independently_replayed_archives=0,published_line_observations=0)
    assert totals["whole_zip_hash_receipts"] == coverage["whole_zip_sha256_month_count"]
    assert totals["source_rows_scanned_upstream"] == coverage["source_rows_fully_scanned_in_verified_months"]
    return dict(upstream_commit=UPSTREAM,inputs=[receipt,manifest],inventory_source=DETAILS+"shipment-data.json",
                totals=totals,periods=periods,grain="FDA source data rows scanned by upstream; not company rows or shipments",
                publication_note="Do not publish company-matched totals from upstream; identity list has not been independently certified.")

def scan_archive(group, raw):
    sha=digest(raw)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names=[x for x in z.namelist() if re.fullmatch(r"REFUSAL_ENTRY_[a-zA-Z0-9_-]+\.csv",x)]
        if len(names)!=1 or sum(x.file_size for x in z.infolist())>80_000_000 or z.testzip() is not None:
            raise ValueError(f"{group}: unexpected EOL/member inventory, size or CRC")
        name=names[0]
        member=z.read(name)
        members=[dict(member=x.filename,uncompressed_bytes=x.file_size,crc32=f"{x.CRC:08x}",
                      sha256=digest(z.read(x))) for x in z.infolist()]
    # Some official legacy archives are not UTF-8. Latin-1 transports all source bytes losslessly.
    # Selected fields are pinned ASCII, and no other legal names are emitted.
    reader=csv.DictReader(io.TextIOWrapper(io.BytesIO(member),encoding="latin-1",newline=""))
    if reader.fieldnames is None or not set(REQUIRED).issubset(reader.fieldnames):
        raise ValueError(f"{group}: unsupported FDA archive schema")
    counts=dict(scanned=0,accepted=0,rejected=0,deduplicated=0,matched=0)
    ids=set()
    observations=[]
    dates=[]
    for r in reader:
        counts["scanned"]+=1
        if None in r or any(r.get(k) is None for k in REQUIRED):
            counts["rejected"]+=1
            continue
        try:
            d=source_date(r["REFUSAL_DATE"].strip())
            k=tuple(r[x].strip() for x in ("ENTRY_NUM","RFRNC_DOC_ID","LINE_NUM","LINE_SFX_ID"))+(d,)
            if not all(k[:3]):
                raise ValueError("missing source composite key")
        except ValueError:
            counts["rejected"]+=1
            continue
        if k in ids:
            counts["deduplicated"]+=1
            continue
        ids.add(k)
        dates.append(d)
        counts["accepted"]+=1
        fei=r["MFG_FIRM_FEI_NUM"].strip()
        n=r["LGL_NAME"].strip()
        if IDENTITIES.get(fei)!=n.casefold():
            continue
        source_id="fda-refusal-archive-"+group
        observations.append(dict(id="fda-refusal-line-"+digest("|".join(k).encode())[:20],source_document_id=source_id,
                           observation_kind="fda_refusal_line",judging_jurisdiction="US",date=d,
                           reported_manufacturer_fei=fei,reported_manufacturer_name=n,
                           reported_manufacturer_country=r["ISO_CNTRY_CODE"].strip() or None,
                           reported_fda_product_code=r["PRODUCT_CODE"].strip() or None,
                           member=name,locator=f"{name}, data row {counts['scanned']} (line {reader.line_num} at end of record)",
                           match_status="exact_reported_manufacturer_fei_and_name",
                           limitations="FDA refusal line only; no evidence of physical shipment, customs importer, exact SKU, corporate ownership, or refusal rate."))
        counts["matched"]+=1
    assert counts["scanned"]==counts["accepted"]+counts["rejected"]+counts["deduplicated"]
    return dict(id="fda-refusal-archive-"+group,period=group,
                url=FDA+group+".zip",publisher="U.S. Food and Drug Administration",
                rights_status="public_link_only",archive_sha256=sha,archive_bytes=len(raw),
                member_name=name,member_sha256=digest(member),members=members,counts=counts,
                source_date_min=min(dates, default=None),source_date_max=max(dates, default=None),
                status="independent_original_replay"), observations

def build(root, fixture=None):
    details=cover_manifest(root)
    archives=[]
    rows=[]
    probes=[]
    if fixture:
        observed=json.loads((fixture/"probes.json").read_text())
        status_map=observed["statuses"]
    else:
        observed={"statuses": {}, "details_probes": []}
        status_map=observed["statuses"]
        for url, headers, cap in [(DETAILS+"shipment-data.json",{},6_291_456),
                                  (DETAILS+"Shipment-Details-2016-01.zip",{"Range":"bytes=151191705-176135697"},26_000_000)]:
            status, _ = download(url,cap,headers)
            observed["details_probes"].append(dict(url=url,http_or_transport_status=status,range=headers.get("Range")))
    for group in GROUPS:
        if fixture:
            status=status_map[group]
            raw=(fixture/(group+".zip")).read_bytes() if status==200 else None
        else:
            status,raw=download(FDA+group+".zip")
            status_map[group]=status
        if raw is None:
            archives.append(dict(id="fda-refusal-archive-"+group,period=group,url=FDA+group+".zip",
                                 status="blocked",reason=status,counts=None,archive_sha256=None))
            continue
        archive, claims=scan_archive(group,raw)
        archives.append(archive)
        rows.extend(claims)
    probes.extend(observed["details_probes"])
    ok=[x for x in archives if x["counts"] is not None]
    totals={k:sum(x["counts"][k] for x in ok) for k in ("scanned","accepted","rejected","deduplicated","matched")}
    assert len({x["id"] for x in rows})==len(rows)==totals["matched"]
    assert {x["source_document_id"] for x in rows}<={x["id"] for x in ok}
    return dict(schema_version="0.1",scope="FDA US public import/refusal pilot, no customs shipment data",
                shipment_details=details,details_probes=probes,
                import_refusals=dict(source_portal="https://www.accessdata.fda.gov/scripts/importrefusals/index.cfm",
                                     attempted_group_count=len(archives),independently_replayed_group_count=len(ok),
                                     totals=totals,published_observation_count=len(rows),archives=archives,
                                     denominator=None,rate=None,identity_scope="Two specific source-reported FEI/name pairs only; name-only and filer-only leads are not published.",
                                     limitations="Not complete. Archive gaps remain unknown; no same-grain denominator or verified physical shipment count."),
                trade_observations=rows)

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upstream-git",type=Path,required=True)
    parser.add_argument("--offline-receipt-dir",type=Path)
    parser.add_argument("--output",type=Path,default=Path("lanes/g/release.json"))
    a=parser.parse_args()
    result=build(a.upstream_git,a.offline_receipt_dir)
    a.output.write_text(json.dumps(result,indent=2,sort_keys=True)+"\n",encoding="utf-8")
    print(result["shipment_details"]["totals"],result["import_refusals"]["totals"])
