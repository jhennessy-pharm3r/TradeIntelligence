"""Replay the exact Natural Earth public-domain Admin 0 country subset."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from struct import unpack_from
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_bytes())
LAYER = "ne_110m_admin_0_countries"
IDENTITIES = {"DE": "DEU", "FR": "FRA", "IE": "IRL", "US": "USA"}
PARSER_MEMBERS = {f"{LAYER}.{ext}" for ext in ("cpg", "dbf", "prj", "shp", "shx")}
ATTRS = ("ADM0_A3", "ADM0_ISO", "ISO_A2", "ISO_A2_EH", "WB_A2")
VERSION_MEMBER = f"{LAYER}.VERSION.txt"
GEOMETRY_LIMIT = 24000


def require(condition, error):
    if not condition:
        raise ValueError(error)


def verify(data, pin, locator):
    require(len(data) == pin["bytes"] and hashlib.sha256(data).hexdigest() == pin["sha256"],
            f"Pinned bytes changed: {locator}")


def fetch(url, path, limit):
    subprocess.run(["curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https", "--max-time", "120", "--max-filesize", str(limit),
                    "-o", str(path), url], check=True)


def verify_inputs(archive_file, raw_dir, extract_to):
    archive_pin = RECEIPT["sourceArchive"]
    verify(archive_file.read_bytes(), archive_pin, archive_pin["url"])
    immutable = RECEIPT["immutableSource"]["members"]
    with ZipFile(archive_file) as archive:
        names = archive.namelist()
        require(len(names) == len(set(names)) and set(names) == set(archive_pin["members"]), "Unexpected ZIP members")
        for name, pin in archive_pin["members"].items():
            data = archive.read(name)
            verify(data, pin, name)
            if name in immutable:
                remote = (raw_dir / name).read_bytes()
                verify(remote, immutable[name], f"immutable:{name}")
                if name == VERSION_MEMBER:
                    require(data.decode("ascii").strip() == remote.decode("ascii").strip() == RECEIPT["version"],
                            "Source version changed")
                else:
                    require(name in PARSER_MEMBERS and remote == data, f"Publisher/immutable mismatch: {name}")
                    (extract_to / name).write_bytes(data)


def reviewed_country(properties):
    # No heuristic fallback. Only the four joint, known Admin 0 identities are in scope.
    hit = [code for code, alpha3 in IDENTITIES.items()
           if alpha3 in (properties["ADM0_A3"], properties["ADM0_ISO"])
           or code in (properties["ISO_A2"], properties["ISO_A2_EH"], properties["WB_A2"])]
    require(len(hit) <= 1, "Ambiguous reviewed country identity")
    if not hit:
        return None
    code = hit[0]
    alpha3 = IDENTITIES[code]
    require(tuple(properties[key] for key in ATTRS) ==
            (alpha3, alpha3, "-99" if code == "FR" else code, code, code),
            f"Invalid country evidence for {code}")
    return code


def ring_shape(ring, exterior):
    require(isinstance(ring, list) and len(ring) >= 4 and ring[0] == ring[-1], "Invalid open or short ring")
    for point in ring:
        require(isinstance(point, list) and len(point) == 2 and
                all(type(v) in (float, int) and math.isfinite(v) and round(v, 12) == v for v in point)
                and -180 <= point[0] <= 180 and -90 <= point[1] <= 90, "Invalid WGS84 coordinate")
    require(all(abs(a[0] - b[0]) <= 180 and a != b for a, b in zip(ring, ring[1:])),
            "Antimeridian crossing or repeated edge needs explicit review")
    area = signed_area(ring)
    require(abs(area) > 1e-9, "Degenerate ring")
    # RFC 7946 exterior CCW, interior CW. Reversal retains all vertices and ring grouping.
    direction = ring if (area > 0) == exterior else list(reversed(ring))
    return [[0 if v == 0 else v for v in point] for point in direction]


def normalize_geometry(geometry):
    kind, coords = geometry["type"], geometry["coordinates"]
    require(kind in ("Polygon", "MultiPolygon") and isinstance(coords, list) and coords, "Unsupported geometry")
    parts = [coords] if kind == "Polygon" else coords
    require(all(isinstance(part, list) and part for part in parts), "Empty polygon")
    normalized = [[ring_shape(r, i == 0) for i, r in enumerate(part)] for part in parts]
    return {"type": kind, "coordinates": normalized[0] if kind == "Polygon" else normalized}


def project(data, shape, index):
    require(data["type"] == "FeatureCollection" and "crs" not in data, "Unexpected GDAL attribute collection")
    require(len(data["features"]) == RECEIPT["originalShapes"], "Unexpected original shape count")
    admitted = {}
    for row in data["features"]:
        code = reviewed_country(row["properties"])
        if code is not None:
            require(code not in admitted, f"Duplicate boundary: {code}")
            require(row["id"] == RECEIPT["reviewedFeatures"][code]["originalFid"], f"Changed feature locator: {code}")
            require(row["properties"] == RECEIPT["reviewedFeatures"][code]["originalJoin"],
                    f"Changed exact source attributes: {code}")
            admitted[code] = {"type": "Feature", "properties": {"countryCode": code},
                              "geometry": group_shapefile_rings(original_polygon_rings(shape, index, row["id"]))}
    require(admitted.keys() == IDENTITIES.keys(), "Missing reviewed boundaries")
    return {"type": "FeatureCollection", "features": [admitted[c] for c in sorted(admitted)]}


def original_polygon_rings(shape, index, fid):
    # Read the exact indexed Polygon record independently of GDAL to catch
    # discarded rings/parts or coordinates. No shapefile metadata is exported.
    start_words, index_words = unpack_from(">2I", index, 100 + 8 * fid)
    start = 2 * start_words
    record_number, content_words, kind = unpack_from(">2I4s", shape, start)
    require(record_number == fid + 1 and content_words == index_words and kind == b"\x05\x00\x00\x00",
            f"Unexpected original Polygon record {fid}")
    ring_count, point_count = unpack_from("<2I", shape, start + 44)
    point_start = start + 52 + 4 * ring_count
    require(point_start + 16 * point_count == start + 8 + 2 * content_words,
            f"Unexpected Polygon extent {fid}")
    offsets = [unpack_from("<I", shape, start + 52 + 4 * i)[0] for i in range(ring_count)]
    require(bool(offsets) and offsets[0] == 0 and all(a < b for a, b in zip(offsets, offsets[1:] + [point_count])),
            f"Invalid source ring offsets {fid}")
    positions = [unpack_from("<2d", shape, point_start + 16 * i)
                 for i in range(point_count)]
    return [positions[a:b] for a, b in zip(offsets, offsets[1:] + [point_count])]


def signed_area(ring):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))


def contains(ring, point):
    x, y = point
    crosses = ((a[1] > y) != (b[1] > y) and
               x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]
               for a, b in zip(ring, ring[1:]))
    return sum(crosses) % 2 == 1


def group_shapefile_rings(rings):
    # WGS84 XY is pinned by the exact PRJ member. Standard shapefile Polygon
    # rings are clockwise exteriors and counterclockwise holes. Preserve every
    # source vertex and part; ambiguous hole ownership is out of scope.
    shells, holes = [], []
    for ring in rings:
        require(len(ring) >= 4 and ring[0] == ring[-1], "Invalid original ring")
        area = signed_area(ring)
        require(abs(area) > 1e-9, "Degenerate original ring")
        normalized = [[round(x, 12), round(y, 12)] for x, y in ring]
        (shells if area < 0 else holes).append(normalized)
    require(bool(shells), "No clockwise shapefile exterior")
    parts = [[shell] for shell in shells]
    for hole in holes:
        containers = [part for part in parts if all(contains(part[0], v) for v in hole[:-1])]
        require(len(containers) == 1, "Unresolved shapefile hole parent")
        containers[0].append(hole)
    if len(parts) == 1:
        return normalize_geometry({"type": "Polygon", "coordinates": parts[0]})
    return normalize_geometry({"type": "MultiPolygon", "coordinates": parts})


def replay(archive_file, raw_dir, extract_to):
    verify_inputs(archive_file, raw_dir, extract_to)
    converted = subprocess.check_output([
        "ogr2ogr", "-f", "GeoJSON", "-preserve_fid", "-nlt", "NONE", "-select", ",".join(ATTRS),
        "/vsistdout/", str(extract_to / f"{LAYER}.shp"),
    ])
    projected = project(json.loads(converted), (extract_to / f"{LAYER}.shp").read_bytes(),
                        (extract_to / f"{LAYER}.shx").read_bytes())
    output = (json.dumps(projected, allow_nan=False,
                         sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")
    require(len(output) <= GEOMETRY_LIMIT, "Reviewed boundary size budget exceeded")
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Local official ZIP; requires --immutable-dir")
    parser.add_argument("--immutable-dir", type=Path, help="Local exact files from the immutable commit")
    parser.add_argument("--output", type=Path, help="Write verified output elsewhere instead of checking the repo artifact")
    args = parser.parse_args()
    if bool(args.archive) != bool(args.immutable_dir):
        parser.error("Provide both --archive and --immutable-dir, or neither")
    with TemporaryDirectory() as td:
        temp = Path(td)
        raw_dir = args.immutable_dir or temp / "immutable"
        archive_file = args.archive or temp / "publisher.zip"
        if args.archive is None:
            raw_dir.mkdir()
            archive_pin = RECEIPT["sourceArchive"]
            fetch(archive_pin["url"], archive_file, archive_pin["bytes"])
            imm = RECEIPT["immutableSource"]
            for name, pin in imm["members"].items():
                fetch(imm["urlBase"] + name, raw_dir / name, pin["bytes"])
        payload = replay(archive_file, raw_dir, temp)
    verify(payload, RECEIPT["projectedGeoJson"], "reviewed GeoJSON")
    if args.output:
        args.output.write_bytes(payload)
    else:
        require((HERE / "country-boundaries.geojson").read_bytes() == payload, "Checked-in GeoJSON differs")
    print(f"Verified {len(IDENTITIES)} reviewed polygon features; {len(payload)} bytes; {hashlib.sha256(payload).hexdigest()}")


if __name__ == "__main__":
    main()
