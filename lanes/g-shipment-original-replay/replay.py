"""Offline exact FDA archive/selected-row replay. No downloads or raw-row output.

The local original ZIP must have separately documented publisher acquisition.
A successful replay establishes exact byte/locator correspondence to the pinned
upstream archive and projection, not independent selection recall or reuse rights.
"""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha1, sha256
import io
import json
from pathlib import Path
import re
import struct
import zipfile

COVERAGE_SHA256 = "17cd21a99abd66aa5c0ce48f2bb68cbaa13437802f12949f221c13a7f6d69379"
UPSTREAM = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b"
PROJECTION_BLOBS = {
    "2016.json": "c467e8f449228670974d1dc7129265bfed26b81a",
    "2017.json": "1072614e813b4f8a7b6ec82412346821cd070ba3",
    "2018.json": "9907303572b3e0cfe87c2adb648886049fc25ea8",
    "2019.json": "ffd259c775aa25419b3bf76b27eff48c23bffe0a",
    "2020.json": "6e8c038ada7f037d4f7475fa9e859c4ad8a5cdb7",
    "2021.json": "afef3462bbdaa4219d3307abd46adcb5d4a4e5a1",
    "2022.json": "f417414ecf64737390043b52fda0d7b6129c3459",
    "2023.json": "8e2b17ee9895b9de6b49839bb8ea46f6879952e2",
    "2024.json": "b4c2ec9f2a765c5bf5ecb0504fb9f40c827f44f4",
    "2025.json": "12f9b76b121c8dd06ab27fb86df68a07f61aef09",
    "2026.json": "2482e1561a2da80b5b2ffd3c822e3e52d881c364",
    "receipt.json": "dc01bcf9e04c597cc746788301e2f9a9648c77ef",
}
MONTHS = [f"{2016+i//12}-{i%12+1:02d}" for i in range(130)]
UNKNOWN = ["2021-07", "2025-03"]
COUNTS = {"archiveObservations":15496, "feiMatches":13239, "nameReview":2257,
          "distinctPayloadRows":15461, "distinctEntryLineIds":15460}
COLUMNS = ["id","entry","member","row","match","fei","manufacturer","code",
           "description","origin","manufacturerCountry","arrival","submission",
           "disposition","dispositionDate","port"]
FIELD_INDEX = {
    1:"Entry/DOC/Line", 5:"Manufacturer FEI Number", 6:"Manufacturer Legal Name",
    7:"Product Code", 8:"Product Code Description", 9:"Country Of Origin",
    10:"Manufacturer ISO Country Code", 11:"Arrival Date", 12:"Submission Date",
    13:"Final Disposition Activity Description", 14:"Final Disposition Activity Date",
    15:"Port of Entry Distrct Abrvtn",
}
REQUIRED = ("Entry/DOC/Line", "Product Code", "Country Of Origin",
            "Manufacturer FEI Number", "Manufacturer Legal Name")
COUNT_KEYS = ("rows_scanned","rows_accepted","rows_rejected","unmatched",
              "confirmed_fei","name_or_filer_review")
CHUNK = 1024 * 1024

def require(ok, why):
    if not ok:
        raise ValueError(why)

def digest_file(path):
    h = sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(CHUNK), b""):
            h.update(block)
    return h.hexdigest()

def git_json(path, pin):
    data = path.read_bytes()
    actual = sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
    require(actual == pin, "Pinned projection Git blob mismatch: " + path.name)
    return json.loads(data)

def evidence_id(month, member, rownum):
    key = f"{month}:{member}:{rownum}".encode("utf-8")
    return "FDA-STAGO-" + sha256(key).hexdigest()[:16]

def count_selected(rows):
    return Counter(r[4] for r in rows.values())

def load_pins(coverage_path, projection_dir):
    data = coverage_path.read_bytes()
    require(sha256(data).hexdigest() == COVERAGE_SHA256, "Pinned upstream coverage digest mismatch")
    coverage = json.loads(data)
    periods = [m for m in MONTHS if m not in UNKNOWN]
    require(coverage["required_periods"] == MONTHS and coverage["verified_months"] == periods
            and coverage["missing_or_failed_months"] == UNKNOWN
            and coverage["whole_zip_sha256_month_count"] == 128, "Period inventory mismatch")
    manifests = {}
    members = []
    member_meta = []
    for item in coverage["archive_audits"]:
        month, m = item["month"], item["manifest"]
        require(month in periods and month not in manifests and m["month"] == month
                and m["official_archive_url"] == "https://datadashboard.fda.gov/content/sdata/Shipment-Details-"+month+".zip",
                "Archive inventory mismatch")
        require(re.fullmatch(r"[0-9a-f]{64}",m["archive_sha256"]) is not None
                and type(m["archive_bytes"]) is int and m["archive_bytes"]>0, "Missing whole ZIP pin")
        require(m["counts"]["filer_name_review"] == 0, "Unexpected filer-only cohort")
        manifests[month] = m
        for member in m["source_members"]:
            members.append([month, member["member"],member["sourceMemberUncompressedSha256"],m["archive_sha256"]])
            member_meta.append(member)
    require(list(manifests) == periods and len(members) == 556
            and len({(x[0],x[1]) for x in members}) == 556, "Member inventory mismatch")
    meta = git_json(projection_dir/"receipt.json", PROJECTION_BLOBS["receipt.json"])
    require(meta["upstreamCommit"] == UPSTREAM and meta["periods"] == periods
            and meta["unknown"] == UNKNOWN and meta["members"] == members
            and meta["columns"] == COLUMNS and meta["counts"] == COUNTS, "Projection receipt mismatch")
    selected = defaultdict(dict)
    ids, entries, payloads = set(), set(), set()
    kind = Counter()
    for year in range(2016, 2027):
        name = f"{year}.json"
        for row in git_json(projection_dir/name,PROJECTION_BLOBS[name]):
            require(len(row)==len(COLUMNS) and all(type(row[i]) is int for i in (2,3,4))
                    and all(isinstance(v,str) and v for i,v in enumerate(row) if i not in (2,3,4))
                    and 0 <= row[2] < len(members) and row[3]>=2 and row[4] in (0,1),
                    "Invalid projection row")
            idx, num, match = row[2:5]
            month, member, digest, _ = members[idx]
            require(month.startswith(str(year)) and row[0]==evidence_id(month,member,num)
                    and row[0] not in ids and num not in selected[idx], "Invalid or repeated observation locator")
            ids.add(row[0]); entries.add(row[1]); payloads.add((digest,num)); kind[match]+=1
            selected[idx][num] = row
    require({"archiveObservations":len(ids),"feiMatches":kind[0],"nameReview":kind[1],
             "distinctPayloadRows":len(payloads),"distinctEntryLineIds":len(entries)}==COUNTS,
             "Global projected cohort mismatch")
    by_month = defaultdict(dict)
    for idx, (month,member,_,_) in enumerate(members):
        rows = selected[idx]
        counts = count_selected(rows)
        witness = member_meta[idx]
        require(counts[0]==witness["confirmed_fei"] and counts[1]==witness["name_or_filer_review"],
                "Selected counts do not match pinned member receipt")
        by_month[month][member] = rows
    return manifests,by_month

class HashReader(io.RawIOBase):
    def __init__(self,source):
        self.source=source
        self.digest=sha256()
        self.size=0
    def readable(self):
        return True
    def readinto(self,b):
        data=self.source.read(len(b))
        self.digest.update(data)
        self.size+=len(data)
        b[:len(data)]=data
        return len(data)

def compressed_digest(path, info):
    h=sha256()
    with path.open("rb") as f:
        f.seek(info.header_offset)
        header=f.read(30)
        require(len(header)==30 and header[:4]==b"PK\x03\x04","Invalid local member header")
        name_len,extra_len=struct.unpack_from("<HH",header,26)
        f.seek(name_len+extra_len,1)
        left=info.compress_size
        while left:
            data=f.read(min(CHUNK,left))
            require(bool(data),"Truncated compressed member")
            h.update(data)
            left-=len(data)
    return h.hexdigest()

def verify_archive(path, manifest, selected):
    """Verify all member bytes and all selected field locators; do not extract."""
    month=manifest["month"]
    require(path.stat().st_size==manifest["archive_bytes"],"Whole ZIP size mismatch")
    archive_hash=digest_file(path)
    require(archive_hash==manifest["archive_sha256"],"Whole ZIP SHA-256 mismatch")
    records=manifest["source_members"]
    members={m["member"]:m for m in records}
    require(len(records)==len(members) and set(members)==set(selected),"Receipt member inventory mismatch")
    total=Counter()
    csv.field_size_limit(4*CHUNK)
    with zipfile.ZipFile(path) as z:
        infos=[x for x in z.infolist() if not x.is_dir()]
        require(len(infos)==len(members) and {x.filename for x in infos}==set(members),
                "Original ZIP member inventory mismatch")
        for info in infos:
            witness=members[info.filename]
            rows=selected[info.filename]
            require(info.file_size==witness["decompressedBytes"] and info.compress_size==witness["compressedBytes"]
                    and f"{info.CRC:08x}"==witness["sourceMemberCrc32"] and witness["crcValidated"] is True
                    and compressed_digest(path,info)==witness["sourceMemberCompressedSha256"],
                    "Original compressed member mismatch")
            counts=Counter()
            seen=set()
            with z.open(info) as raw:
                reader=HashReader(raw)
                if info.filename.lower().endswith(".csv"):
                    with io.TextIOWrapper(io.BufferedReader(reader),encoding="utf-8-sig",errors="replace",newline="") as stream:
                        records=csv.DictReader(stream)
                        header=records.fieldnames or []
                        require(len(set(header))==len(header) and set(REQUIRED)<=set(header),"Original CSV schema mismatch")
                        if rows:
                            require(set(FIELD_INDEX.values())<=set(header),"Selected-field schema mismatch")
                        for rownum, record in enumerate(records,start=2):
                            counts["rows_scanned"]+=1
                            if None in record or any(record.get(k) is None for k in REQUIRED):
                                counts["rows_rejected"]+=1
                                require(rownum not in rows,"Selected source row rejected by original schema")
                                continue
                            counts["rows_accepted"]+=1
                            if rownum not in rows:
                                # This is a complement of the pinned selection, not independent selection discovery.
                                counts["unmatched"]+=1
                                continue
                            expected=rows[rownum]
                            require(expected[0]==evidence_id(month,info.filename,rownum)
                                    and expected[3]==rownum and expected[4] in (0,1),
                                    "Selected row identity mismatch")
                            require(all(str(record.get(key) or "").strip()==expected[i]
                                        for i,key in FIELD_INDEX.items()),
                                    "Selected field mismatch at original CSV record "+str(rownum))
                            counts["confirmed_fei" if expected[4]==0 else "name_or_filer_review"]+=1
                            seen.add(rownum)
                else:
                    with io.BufferedReader(reader) as stream:
                        while stream.read(CHUNK):
                            pass
                require(reader.size==info.file_size and reader.digest.hexdigest()==witness["sourceMemberUncompressedSha256"],
                        "Original uncompressed member size/hash mismatch")
            # Complete reads above also force zipfile's CRC validation.
            require(seen==set(rows),"Selected row locator absent from original member")
            require(all(counts[k]==witness[k] for k in COUNT_KEYS),"Original member count reconciliation mismatch")
            total.update(counts)
    require(total["rows_scanned"]==total["rows_accepted"]+total["rows_rejected"]
            and total["rows_accepted"]==total["unmatched"]+total["confirmed_fei"]+total["name_or_filer_review"],
            "Original archive count identity mismatch")
    expected=manifest["counts"]
    require(all(total[k]==expected["source_rows_scanned" if k=="rows_scanned" else k]
                for k in ("rows_scanned","rows_accepted","rows_rejected","unmatched"))
            and total["confirmed_fei"]==expected["confirmed_manufacturer_fei"]
            and total["name_or_filer_review"]==expected["manufacturer_name_review"]
            and expected["filer_name_review"]==0,"Original archive totals mismatch")
    return {"schema":"fda-local-original-zip-replay.v1","month":month,
            "upstreamCommit":UPSTREAM,"coverageSha256":COVERAGE_SHA256,
            "sourceUrl":manifest["official_archive_url"],"archiveSha256":archive_hash,
            "archiveBytes":manifest["archive_bytes"],"membersChecked":len(members),
            "counts":{k:total[k] for k in COUNT_KEYS},
            "selectedFieldLocatorsChecked":total["confirmed_fei"]+total["name_or_filer_review"],
            "scope":"Exact local ZIP and member byte/selected-field correspondence only. Source acquisition provenance, independent selection recall, reuse rights, canonical admission and physical shipments are not established by this replay."}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--month",required=True,choices=MONTHS)
    p.add_argument("--archive",type=Path,required=True,help="Locally acquired original publisher ZIP; not a staged public artifact")
    p.add_argument("--coverage",type=Path,required=True,help="Exact pinned ImportDemo historical coverage.json")
    p.add_argument("--projection-dir",type=Path,default=Path(__file__).resolve().parents[2]/"src"/"trade-lines")
    a=p.parse_args()
    require(a.month not in UNKNOWN,"Month is unknown in the pinned receipt; a separate new-source review is required")
    manifests,selected=load_pins(a.coverage,a.projection_dir)
    print(json.dumps(verify_archive(a.archive,manifests[a.month],selected[a.month]),indent=2,sort_keys=True))

if __name__=="__main__":
    main()
