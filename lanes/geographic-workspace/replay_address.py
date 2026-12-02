"""Replay offline display geometry for exactly one independently verified NRW point."""
import argparse
from hashlib import sha256
import json
from math import cos, degrees, radians, sin, sqrt, tan
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
original = root / "lanes/l-nrw-building-address-eligibility/receipt.json"
reader = root / "lanes/l-nrw-building-address-reader/runtime.json"


def independent_utm32n(x, y):
    # Snyder, USGS Professional Paper 1395, Transverse Mercator inverse series.
    # GRS80 ellipsoid; false easting 500000 m, northing 0 m, scale 0.9996.
    a, f = 6378137, 1 / 298.257222101
    e2 = 2*f-f*f
    ep2 = e2/(1-e2)
    e1 = (1-sqrt(1-e2))/(1+sqrt(1-e2))
    mu = y/(.9996*a*(1-e2/4-3*e2**2/64-5*e2**3/256))
    p = (mu + (3*e1/2-27*e1**3/32)*sin(2*mu)+(21*e1**2/16-55*e1**4/32)*sin(4*mu)
         + 151*e1**3/96*sin(6*mu)+1097*e1**4/512*sin(8*mu))
    n = a/sqrt(1-e2*sin(p)**2)
    r = a*(1-e2)/(1-e2*sin(p)**2)**1.5
    t, c, d = tan(p)**2, ep2*cos(p)**2, (x-500000.)/(n*.9996)
    lat = p-n*tan(p)/r*(d**2/2-(5+3*t+10*c-4*c*c-9*ep2)*d**4/24
                         +(61+90*t+298*c+45*t*t-252*ep2-3*c*c)*d**6/720)
    lon = radians(9)+(d-(1+2*t+c)*d**3/6+(5-2*c+28*t-3*c*c+8*ep2+24*t*t)*d**5/120)/cos(p)
    return degrees(lon), degrees(lat)


def gdal(x, y, source="EPSG:25832", target="OGC:CRS84"):
    result = subprocess.check_output(
        ["gdaltransform", "-s_srs", source, "-t_srs", target], input=f"{x} {y}\n", text=True)
    return tuple(map(float, result.split()[:2]))


def inside_ring(x, y, polygon):
    inside = False
    for (x1, y1), (x2, y2) in zip(polygon, polygon[1:]):
        if (y1 > y) != (y2 > y) and x < x1+(y-y1)*(x2-x1)/(y2-y1):
            inside = not inside
    return inside


def in_germany(lon, lat):
    data = json.loads((root / "src/atlas/world-boundaries.json").read_bytes())
    geo, = (f["geometry"] for f in data["features"] if f["properties"]["country"] == "DE")
    parts = [geo["coordinates"]] if geo["type"] == "Polygon" else geo["coordinates"]
    return any(inside_ring(lon, lat, part[0]) and not any(inside_ring(lon, lat, r) for r in part[1:]) for part in parts)


def project():
    source = json.loads(original.read_bytes())
    r = json.loads(reader.read_bytes())
    p = source["address_point"]
    fda = source["scope"]["fda_observation"]
    point = r["point"]
    expected = r["scope"]["expectedFda"]
    if not (
        p["oid"] == point["oid"] == "DENW17HK0000Rpgl"
        and p["logical_data_record_no_header"] == point["record"] == 1247688
        and p["source_quality_code"] == point["placementCode"] == "A"
        and p["crs"] == point["crs"] == "EPSG:25832"
        and p["datum"] == point["datum"] == "ETRS89"
        and p["horizontal_accuracy_metres"] is point["horizontalAccuracyMetres"] is None
        and p["source_easting"] == point["easting"] == "488839.640"
        and p["source_northing"] == point["northing"] == "5764645.735"
        and fda["fei"] == expected["fei"] == "3003943960"
        and r["scope"]["country"] == source["scope"]["business_address"]["country"] == "DE"
        and r["source"]["archiveSHA256"] == source["source"]["archive_sha256"]
        and r["source"]["licenceURL"]
            == source["source"]["licence_url"] == "https://www.govdata.de/dl-de/zero-2-0"
    ):
        raise ValueError("Exact previously admitted public address receipt changed")
    x, y = float(p["source_easting"]), float(p["source_northing"])
    if not 100000 < x < 900000 or not 5000000 < y < 6500000:
        raise ValueError("Axis or projected range mismatch")
    lon, lat = gdal(x, y)
    other_lon, other_lat = independent_utm32n(x, y)
    if max(abs(lon-other_lon), abs(lat-other_lat)) > 0.00000003:
        raise ValueError("Independent inverse UTM control disagrees")
    gx, gy = gdal(lon, lat, "OGC:CRS84", "EPSG:25832")
    if max(abs(gx-x), abs(gy-y)) > 0.01:
        raise ValueError("Round-trip transform control failed")
    if not 6 < lon < 12 or not in_germany(lon, lat) or in_germany(lat, lon):
        raise ValueError("Country-polygon or inverted axis control failed")
    return {
        "id": "fda-facility-"+fda["fei"], "country": "DE", "oid": point["oid"],
        "sourceArchiveSHA256": source["source"]["archive_sha256"],
        "sourceCRS": "EPSG:25832", "easting": point["easting"], "northing": point["northing"],
        "displayCRS": "OGC:CRS84 (WGS 84 longitude, latitude)", "displayOperation": "EPSG:1149",
        "longitude": round(lon, 5), "latitude": round(lat, 5),
        "horizontalAccuracyMetres": None, "role": "public mapped business address",
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    args = p.parse_args()
    runtime = root / "src/atlas/lemgo-display.runtime.json"
    payload = (json.dumps(project(), ensure_ascii=False, indent=2)+"\n").encode()
    if args.check:
        if payload != runtime.read_bytes():
            raise SystemExit("Runtime receipt differs from exact reperformed result")
    else:
        runtime.write_bytes(payload)
    print(f"{len(payload)} bytes SHA-256 {sha256(payload).hexdigest()}")
