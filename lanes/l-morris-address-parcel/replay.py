"""Recheck an exact county administrative record without reading or emitting coordinates."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import struct
import sys
from zipfile import ZipFile

ROOT = "https://morrisgisapps.co.morris.nj.us/GISData/PublicData/Shapefiles/Countywide/"
SOURCES = {
    "address": ("AddressPoints", 32243752, "9b8905df8b6818970716fab511d593acca5ff7fab22b2dd24f962eea476d5e49",
                "f1030a154db228b2f3a4e3d7da65ae9e7d7596d9dd26d235a30577c950efae3b", 215229),
    "parcel": ("ParcelsMODIV", 53951526, "0b54870c9e8e81e78926a61f1943f31c5724f990dc9d389e73df5700c7c36f88",
               "11f1ea9e163185102819418b3c04fd86c354056154e8b9f25acc1a74352e9836", 182941),
}
FIELDS = {
    "address": ("AddressID", "SUBTYPE", "PRIMARYPT", "STATUS", "COUNTRY", "STATE", "COUNTY",
                "INC_MUNI", "Municpalty", "FULLADDR", "POST_COMM", "POST_CODE", "PLACEMENT",
                "SOURCE", "EditDate", "EFFECTIVE", "EXPIRE"),
    "parcel": ("MuniID", "Block", "Lot", "PAMS_PIN", "PropLoc"),
}
TARGETS = {"4 CENTURY DRIVE", "5 CENTURY DRIVE", "6 CENTURY DRIVE", "5 CENTURY COURT"}


def street(s):
    # Only the observed spelling of the Drive suffix differs across FDA/county sources.
    s = s.upper()
    return s[:-3] + " DRIVE" if s.endswith(" DR") else s


def scan_dbf(stream, kind):
    """Hash the complete member; decode exclusively allowlisted fields of four streets."""
    digest = sha256()
    header = stream.read(32)
    digest.update(header)
    count, header_size, record_size = struct.unpack_from("<IHH", header, 4)
    desc = stream.read(header_size - 32)
    digest.update(desc)
    if not desc or (len(desc) - 1) % 32 or desc[-1] != 13:
        raise ValueError("Unexpected DBF field descriptors")
    field_map, start = {}, 1
    for i in range(0, len(desc) - 1, 32):
        field = desc[i:i + 32]
        name = field[:11].split(b"\x00", 1)[0].decode("ascii")
        if name in field_map:
            raise ValueError("Duplicate DBF field")
        field_map[name] = slice(start, start + field[16])
        start += field[16]
    if start != record_size or not set(FIELDS[kind]) <= field_map.keys():
        raise ValueError("Unexpected DBF field layout")
    match_field = field_map["FULLADDR" if kind == "address" else "PropLoc"]
    records = []
    for ordinal in range(1, count + 1):
        blob = stream.read(record_size)
        if len(blob) != record_size:
            raise ValueError("Truncated DBF")
        digest.update(blob)
        value = blob[match_field].strip().upper()
        # First select literal ASCII byte labels; never decode unrelated records.
        if blob[:1] != b" " or value not in (b"4 CENTURY DRIVE", b"5 CENTURY DRIVE",
            b"6 CENTURY DRIVE", b"5 CENTURY COURT", b"4 CENTURY DR", b"5 CENTURY DR", b"6 CENTURY DR"):
            continue
        row = {key: blob[field_map[key]].decode("ascii").strip() for key in FIELDS[kind]}
        row["record"] = ordinal
        records.append(row)
    digest.update(stream.read())
    return count, digest.hexdigest(), records


def project(kind, rows):
    if kind == "address":
        groups = {key: [] for key in TARGETS}
        for row in rows:
            label = street(row["FULLADDR"])
            if (label != "5 CENTURY COURT" and row["COUNTRY"] == "US" and row["STATE"] == "NJ"
                and row["INC_MUNI"] == "882206" and row["POST_COMM"] == "PARSIPPANY"
                and row["POST_CODE"] == "07054"):
                groups[label].append(row)
            elif (label == "5 CENTURY COURT" and row["COUNTRY"] == "US" and row["STATE"] == "NJ"
                  and row["INC_MUNI"] == "882207" and row["POST_COMM"] == "MONTVILLE"
                  and row["POST_CODE"] == "07045"):
                groups[label].append(row)
        if any(len(group) != 1 for group in groups.values()):
            raise ValueError("County exact addresses and control counts changed")
        target = groups["5 CENTURY DRIVE"][0]
        if (target["AddressID"], target["record"], target["SUBTYPE"], target["PRIMARYPT"],
            target["STATUS"], target["PLACEMENT"], target["EditDate"], target["EFFECTIVE"],
            target["EXPIRE"]) != ("372960", 13750, "1210", "Y", "A", "Unknown", "20160415", "", ""):
            raise ValueError("County placement or address record changed; independent review required")
        return {"address_id": target["AddressID"], "record": target["record"],
                "address_label": target["FULLADDR"], "placement_as_reported": target["PLACEMENT"],
                "record_edited": "2016-04-15", "exact_match_count": 1, "rejected_controls": 3,
                "site_coordinates_qualified": False, "hazard_link_executed": False}
    groups = {key: [] for key in TARGETS - {"5 CENTURY COURT"}}
    for row in rows:
        label = street(row["PropLoc"])
        if row["MuniID"] == "1429" and label in groups:
            groups[label].append(row)
    expected = {"4 CENTURY DRIVE": ("1.2", 133935), "5 CENTURY DRIVE": ("1.6", 133934),
                "6 CENTURY DRIVE": ("1.4", 133937)}
    for label, (lot, record) in expected.items():
        group = groups[label]
        if len(group) != 1 or (group[0]["Block"], group[0]["Lot"], group[0]["PAMS_PIN"],
                              group[0]["record"]) != ("202", lot, f"1429_202_{lot}", record):
            raise ValueError("County tax parcel or adjacent-address controls changed")
    return {"pams_pin": "1429_202_1.6", "record": 133934,
            "address_label": groups["5 CENTURY DRIVE"][0]["PropLoc"],
            "exact_match_count": 1, "rejected_controls": 2,
            "site_coordinates_qualified": False, "hazard_link_executed": False}


def verify(kind, raw):
    stem, size, archive_hash, member_hash, row_count = SOURCES[kind]
    if len(raw) != size or sha256(raw).hexdigest() != archive_hash:
        raise ValueError("Official county archive differs from reviewed vintage")
    member = f"{stem}/{stem}.dbf"
    with ZipFile(BytesIO(raw)) as archive, archive.open(member) as stream:
        count, digest, rows = scan_dbf(stream, kind)
    if (count, digest) != (row_count, member_hash):
        raise ValueError("Official county DBF differs from reviewed vintage")
    return {"archive_url": ROOT + stem + ".zip", "archive_bytes": size, "archive_sha256": archive_hash,
            "dbf_member": member, "dbf_sha256": digest, "dbf_record_count": count,
            "administrative_evidence": project(kind, rows)}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=SOURCES)
    parser.add_argument("archive", help="Reviewed county ZIP path, or - for ZIP bytes on stdin")
    args = parser.parse_args(argv)
    expected_size = SOURCES[args.kind][1]
    if args.archive == "-":
        raw = sys.stdin.buffer.read(expected_size + 1)
    else:
        with open(args.archive, "rb") as file:
            raw = file.read(expected_size + 1)
    print(json.dumps(verify(args.kind, raw), sort_keys=True))


if __name__ == "__main__":
    main()
