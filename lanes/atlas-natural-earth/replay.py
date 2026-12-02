"""Project the already dual-verified Natural Earth Admin 0 source, no network."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

here = Path(__file__).resolve().parent
source = json.loads((here.parent / "cim-public-country-boundary/receipt.json").read_bytes())
fields = ("ADM0_A3", "ADM0_ISO", "ISO_A2", "ISO_A2_EH", "WB_A2")
# Only these explicitly checked correspondences can be highlighted by evidence.
identities = {k: tuple(v["originalJoin"][f] for f in fields)
              for k, v in source["reviewedFeatures"].items()}
identities.update({k: (a, a, k, k, k) for k, a in
                   (("BR", "BRA"), ("CA", "CAN"), ("IT", "ITA"), ("SA", "SAU"))})

# These are Natural Earth selector fields, not a sovereignty claim.
identities["TW"] = ("TWN", "TWN", "CN-TW", "TW", "-99")


def check_bytes(raw, pin):
    if len(raw) != pin["bytes"] or hashlib.sha256(raw).hexdigest() != pin["sha256"]:
        raise ValueError("Natural Earth source does not match the verified receipt")


def project(archive):
    pin = source["sourceArchive"]
    check_bytes(archive.read_bytes(), pin)
    with TemporaryDirectory() as tmp, ZipFile(archive) as zf:
        native = Path(tmp)
        if len(zf.namelist()) != len(pin["members"]) or set(zf.namelist()) != set(pin["members"]):
            raise ValueError("Natural Earth members changed")
        for name, member_pin in pin["members"].items():
            raw = zf.read(name)
            check_bytes(raw, member_pin)
            if name.rsplit(".", 1)[-1] in {"cpg", "dbf", "prj", "shp", "shx"}:
                (native / name).write_bytes(raw)
        output = subprocess.check_output([
            "ogr2ogr", "-f", "GeoJSON", "/vsistdout/", str(native / "ne_110m_admin_0_countries.shp"),
            "-lco", "COORDINATE_PRECISION=6", "-select", ",".join(fields),
        ])
    rows = json.loads(output)["features"]
    if len(rows) != source["originalShapes"]:
        raise ValueError("Missing published shapes")
    features = []
    found = set()
    for row in rows:
        props = row["properties"]
        geo = row["geometry"]
        if geo["type"] not in {"Polygon", "MultiPolygon"}:
            raise ValueError("Unexpected geometry")
        key = next((k for k, expected in identities.items() if tuple(props[f] for f in fields) == expected), None)
        if key is not None and key in found:
            raise ValueError("Ambiguous country highlight")
        if key is not None:
            found.add(key)
        # Neutral outlines use the source's coordinates but no political names or join keys.
        features.append({"type": "Feature", "properties": {"country": key}, "geometry": geo})
    if found != set(identities):
        raise ValueError(f"Country highlight key did not reconcile: {set(identities) - found}")
    return (json.dumps({"type": "FeatureCollection", "features": features},
                       separators=(",", ":"), ensure_ascii=False, allow_nan=False) + "\n").encode()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = project(args.archive)
    target = here.parent.parent / "src/atlas/world-boundaries.json"
    if args.check:
        if result != target.read_bytes():
            raise SystemExit("Natural Earth atlas projection changed")
    else:
        target.write_bytes(result)
    print(f"{len(result)} bytes SHA-256 {hashlib.sha256(result).hexdigest()}")
