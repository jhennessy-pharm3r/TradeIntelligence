"""Rebuild neutral country/place labels from two exact public-domain archives."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent

def read(path):
    return json.loads(path.read_bytes())


def pin(data, receipt):
    if len(data) != receipt["bytes"] or hashlib.sha256(data).hexdigest() != receipt["sha256"]:
        raise ValueError("Natural Earth input bytes changed")


def extract(archive, receipts, into, basename, attrs, immutable=None):
    pin(archive.read_bytes(), receipts)
    with ZipFile(archive) as z:
        if len(z.namelist()) != len(receipts["members"]) or set(z.namelist()) != set(receipts["members"]):
            raise ValueError("Unexpected archive members")
        for name, proof in receipts["members"].items():
            data = z.read(name)
            pin(data, proof)
            if name.rsplit(".", 1)[-1] in {"cpg", "dbf", "shp", "shx", "prj"}:
                if immutable is not None and (immutable / name).read_bytes() != data:
                    raise ValueError("Immutable and publisher Natural Earth parser bytes differ")
                (into / name).write_bytes(data)
    return json.loads(subprocess.check_output([
        "ogr2ogr", "-f", "GeoJSON", "/vsistdout/", str(into / (basename+".shp")),
        "-select", ",".join(attrs),
    ]))["features"]


def location(name, lon, lat, rank):
    if not isinstance(name, str) or not name.strip() or len(name)>100 or not -180 <= lon <= 180 or not -90 <= lat <= 90:
        raise ValueError("Invalid source cartographic label")
    if not isinstance(rank, int) or not 0 <= rank <= 12:
        raise ValueError("Unexpected label rank")
    return [name, round(lat, 4), round(lon, 4), rank]


def project(countries, places, immutable_places):
    country = read(root / "lanes/cim-public-country-boundary/receipt.json")
    place = read(here / "places-source.json")
    with TemporaryDirectory() as td:
        temp=Path(td)
        cr = extract(countries, country["sourceArchive"], temp, "ne_110m_admin_0_countries",
                     ["NAME", "LABEL_X", "LABEL_Y", "LABELRANK"])
        pr = extract(places, place["publisherArchive"], temp, "ne_50m_populated_places_simple",
                     ["name", "iso_a2", "scalerank", "featurecla"], immutable_places)
    if len(cr)!=country["originalShapes"] or len(pr)!=place["sourceCount"]:
        raise ValueError("Natural Earth labels failed to reconcile")
    names = [location(x["NAME"], x["LABEL_X"], x["LABEL_Y"], x["LABELRANK"]) for x in (r["properties"] for r in cr)]
    towns=[]
    for item in pr:
        x=item["properties"]
        if x["scalerank"]>2 and x["featurecla"]!="Admin-0 capital" and x["iso_a2"]!="DE":
            continue
        g=item["geometry"]
        if g["type"]!="Point":
            raise ValueError("Only publisher place points permitted")
        towns.append(location(x["name"], *g["coordinates"], x["scalerank"]))
    return {"countries": sorted(names, key=lambda n:(n[3], n[0], n[1], n[2])),
            "places": sorted(towns, key=lambda n:(n[3], n[0], n[1], n[2]))}


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--countries", type=Path, required=True)
    p.add_argument("--places", type=Path, required=True)
    p.add_argument("--immutable-places", type=Path, required=True)
    p.add_argument("--check", action="store_true")
    a=p.parse_args()
    rows=project(a.countries, a.places, a.immutable_places)
    contents=(json.dumps(rows, ensure_ascii=False, separators=(",", ":"))+"\n").encode()
    target=root/"src/atlas/natural-earth-labels.runtime.json"
    if a.check:
        if contents != target.read_bytes():
            raise SystemExit("Projected display labels differ")
    else:
        target.write_bytes(contents)
    print({k:len(v) for k,v in rows.items()},len(contents),hashlib.sha256(contents).hexdigest())
