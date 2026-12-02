"""Offline replay of exact public Insee Parquet ranges. Never emits coordinates."""
import argparse
import hashlib
import json
from math import isfinite
from pathlib import Path
import re
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
NATIONAL = 825094777
TARGETS = {
    "30515140900078": "95607",
    "30515140900086": "95572",
    "30515140900094": "92036",
    "30515140900128": "92036",
    "30515140900136": "92004",
    "30515140900144": "95607",
}
GEO = (
    "x", "y", "qualite_xy", "epsg", "plg_code_commune", "distance_precision",
    "y_latitude", "x_longitude",
)
SHA = re.compile(r"[0-9a-f]{64}")


def verified(path, size, digest):
    """Input is read only up to the expected bound, plus a one-byte excess probe."""
    with Path(path).open("rb") as f:
        b = f.read(size + 1)
    if len(b) != size or hashlib.sha256(b).hexdigest() != digest:
        raise ValueError("Pinned source range changed")
    return b


def validate_ranges(entries, size=NATIONAL):
    if len(entries) != 49:
        raise ValueError("Unexpected number of ranges")
    end = -1
    total = 0
    for item in sorted(entries, key=lambda x: x["start"]):
        if (set(item) != {"start", "end", "bytes", "sha256"} or
                not all(type(item[k]) is int for k in ("start", "end", "bytes")) or
                not end < item["start"] <= item["end"] < size or
                not 0 < item["bytes"] <= 2_000_000 or
                item["bytes"] != item["end"] - item["start"] + 1 or
                not SHA.fullmatch(item["sha256"])):
            raise ValueError("Invalid or overlapping source range")
        end = item["end"]
        total += item["bytes"]
    if total != 13_141_962:
        raise ValueError("Unexpected captured-byte count")


def normalize(row, group, relative):
    index, key, x, y, quality, epsg, commune, distance, latitude, longitude = row
    if (key not in TARGETS or commune != TARGETS[key] or quality != "11" or epsg != "2154" or
            not all(type(c) is float and isfinite(c) for c in (x, y, latitude, longitude)) or
            not 630_000 <= x <= 655_000 or not 6_860_000 <= y <= 6_900_000 or
            not 48.8 <= latitude <= 49.1 or not 2.1 <= longitude <= 2.4 or
            distance not in (None, 0.0)):
        raise ValueError("Out-of-scope establishment, projection or quality")
    return {
        "siret": key,
        "communeCode": commune,
        "qualityCode": quality,
        "epsg": epsg,
        "randomPlacementDistanceFieldSupplied": distance is not None,
        "locator": {"rowGroup0": group, "rowWithinGroup0": relative, "fileRow0": index},
    }


def require_exact_keys(keys):
    if [key for key, _ in keys] != sorted(TARGETS) or len({row for _, row in keys}) != len(keys):
        raise ValueError("Unexpected or duplicate exact SIRET rows")


def replay(folder, manifest, receipt):
    import duckdb  # optional off-repo replay dependency, never built into the app

    props = receipt["source"]
    if props["fileBytes"] != NATIONAL:
        raise ValueError("Unknown Parquet vintage")
    entries = manifest["ranges"]
    validate_ranges(entries)
    indexed = {(r["start"], r["bytes"]): r["sha256"] for r in entries}
    expected_control = {(0, 4), (NATIONAL - 502757, 502757)}
    with tempfile.TemporaryDirectory() as tmp:
        blob = str(Path(tmp) / "sparse-source.parquet")
        with open(blob, "wb") as out:
            for e in entries:
                name = f'{e["start"]}-{e["end"]}.bin'
                packet = verified(folder / name, e["bytes"], e["sha256"])
                if e["start"] == 0 and packet != b"PAR1":
                    raise ValueError("Not Parquet")
                if e["end"] == NATIONAL - 1 and (
                    packet[-4:] != b"PAR1" or int.from_bytes(packet[-8:-4], "little") != 502749
                ):
                    raise ValueError("Unexpected footer")
                out.seek(e["start"])
                out.write(packet)
        db = duckdb.connect(config={"threads": 1})
        national = db.execute("select num_rows, num_row_groups from parquet_file_metadata(?)",
                              [blob]).fetchone()
        if national != (38136337, 308):
            raise ValueError("Wrong national file metadata")
        indexes = db.execute("""select row_group_id, row_group_num_rows, stats_min_value,
                stats_max_value, min_is_exact, max_is_exact,
                coalesce(dictionary_page_offset,data_page_offset),total_compressed_size
            from parquet_metadata(?) where path_in_schema='siret' order by 1""", [blob]).fetchall()
        positions, ordinal = {}, 0
        reviewed_groups = []
        for i, n, lo, hi, min_exact, max_exact, offset, size in indexes:
            if not lo or not hi or min_exact is False or max_exact is False:
                raise ValueError("Unusable source SIRET bounds")
            if any(lo <= k <= hi for k in TARGETS):
                reviewed_groups.append(i)
                expected_control.add((offset, size))
            positions[i] = (ordinal, ordinal + n)
            ordinal += n
        if reviewed_groups != [13, 17, 18, 20, 21, 22, 23] or not expected_control <= indexed.keys():
            raise ValueError("SIRET coverage not reproducible")
        keys = db.execute("""select siret,file_row_number from read_parquet(?,file_row_number=true)
            where siret in (select unnest(?)) order by siret""", [blob, list(TARGETS)]).fetchall()
        require_exact_keys(keys)
        groups = {}
        for key, k in keys:
            group = next((i for i, (lo, hi) in positions.items() if lo <= k < hi), None)
            groups.setdefault(group, []).append(k)
        if sorted(groups) != [17, 18, 21, 22, 23]:
            raise ValueError("Unexpected coordinate projection group")
        chunks = db.execute("""select coalesce(dictionary_page_offset,data_page_offset),total_compressed_size
            from parquet_metadata(?) where row_group_id in (select unnest(?))
              and path_in_schema in (select unnest(?))""", [blob, list(groups), list(GEO)]).fetchall()
        if expected_control | set(chunks) != indexed.keys() or len(chunks) != 40:
            raise ValueError("Unexpected projection coverage")
        observations, coordinate_inputs, seen = [], [], []
        for group, indexes in groups.items():
            lo, hi = positions[group]
            landed = db.execute(f"""select file_row_number,siret,{','.join(GEO)}
                from read_parquet(?,file_row_number=true) where file_row_number>=?
                and file_row_number<? and file_row_number in (select unnest(?)) and siret in (select unnest(?))""",
                [blob, lo, hi, indexes, list(TARGETS)]).fetchall()
            for row in landed:
                observations.append(normalize(row, group, row[0] - lo))
                coordinate_inputs.append(row)
                seen.append((row[1], row[0]))
        if sorted(seen) != keys:
            raise ValueError("Projection keys did not reconcile")
        # Numbers never leave this check; agreement compares encodings, not field accuracy.
        result = subprocess.check_output(["gdaltransform", "-s_srs", "EPSG:2154", "-t_srs",
                                          "OGC:CRS84"], text=True, input="".join(
            f"{r[2]} {r[3]}\n" for r in coordinate_inputs)).splitlines()
        if len(result) != len(coordinate_inputs):
            raise ValueError("Incomplete CRS cross-check")
        for line, row in zip(result, coordinate_inputs):
            lon, lat = map(float, line.split()[:2])
            if max(abs(lon-row[-1]), abs(lat-row[-2])) > 0.000003:
                raise ValueError("Source axis/encoding mismatch")
        return sorted(observations, key=lambda x: x["siret"])


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("captures", type=Path, help="Exact range files, named START-END.bin")
    a = p.parse_args()
    manifest = json.loads((HERE / "ranges.json").read_text())
    receipt = json.loads((HERE / "receipt.json").read_text())
    records = replay(a.captures, manifest, receipt)
    if records != receipt["observations"]:
        raise SystemExit("Reperformed observation receipt differs")
    print(f"{len(records)} exact attributed statistical geocode observations; no published coordinates")
