"""Replay bounded, context-only Natural Earth shapes from exact public originals.
Requires GDAL 3.10.3; raw archives are never written to the repository.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import zipfile

SOURCES = {
    'region': ('ne_50m_admin_1_states_provinces_lines', 'cultural', 261730, '464e762020d198257a07f5f62eb7cbfc287fccbc0a6db788d8068b49844d951e', '5.1.0', 581),
    'river': ('ne_50m_rivers_lake_centerlines', 'physical', 504454, 'c607d9d7e7702827a7996fff6dc17b87a338c5ed3b52d12c402e0c9669cc7b56', '5.0.0', 478),
    'lake': ('ne_50m_lakes', 'physical', 252615, 'f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3', '5.0.0', 412),
}
TOLERANCE = 0.04
OUTPUT_LIMIT = 320000
REGIONAL_RIVERS = {'Rhine', 'Seine', 'Loire', 'Rhône', 'Elbe', 'Weser'}

def distance_squared(point, start, end):
    dx, dy = end[0] - start[0], end[1] - start[1]
    length = dx * dx + dy * dy
    t = min(1, max(0, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / length)) if length else 0
    return (point[0] - start[0] - t * dx)**2 + (point[1] - start[1] - t * dy)**2

def simple_line(points):
    if len(points) <= 2:
        return points
    i, number = max(((i, distance_squared(p, points[0], points[-1])) for i,p in enumerate(points[1:-1], 1)), key=lambda pair: pair[1])
    if number <= TOLERANCE**2:
        return [points[0], points[-1]]
    return simple_line(points[:i+1])[:-1] + simple_line(points[i:])

def simplify(coordinates, closed):
    result = simple_line(coordinates)
    # A coarse drawing still must not turn a small ring into an invalid polygon.
    if closed and len({tuple(p) for p in result[:-1]}) < 3:
        result = coordinates
    return [[round(v, 3) or 0 for v in p] for p in result]

def load_rows(directory, kind):
    name, _, length, digest, edition, count = SOURCES[kind]
    path = directory / (name + '.zip')
    data = path.read_bytes()
    if len(data) != length or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'{name} archive did not match exact length and SHA-256')
    with zipfile.ZipFile(path) as archive:
        if archive.read(name + '.VERSION.txt').decode('ascii').strip() != edition:
            raise ValueError('Unexpected original edition')
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'context.json'
        subprocess.run(['ogr2ogr', '-f', 'GeoJSON', '-lco', 'COORDINATE_PRECISION=5', str(out), '/vsizip/' + str(path.resolve()), '-select', 'SCALERANK' if kind == 'region' else 'scalerank,name_en,name'], check=True)
        rows = json.loads(out.read_text())['features']
    if len(rows) != count:
        raise ValueError('Unexpected original row grain')
    return rows

def project(rows, kind):
    admitted = []
    for row in rows:
        props, geo = row['properties'], row['geometry']
        if not geo or (kind == 'river' and props['scalerank'] > 3 and props['name_en'] not in REGIONAL_RIVERS):
            continue
        typ, coordinates = geo['type'], geo['coordinates']
        if kind == 'lake':
            if typ != 'Polygon':
                raise ValueError('Unexpected lake shape')
            outer = coordinates[0]
            if max(p[0] for p in outer) - min(p[0] for p in outer) < .55 and max(p[1] for p in outer) - min(p[1] for p in outer) < .55:
                continue
            paths = coordinates
        elif typ == 'LineString':
            paths = [coordinates]
        elif typ == 'MultiLineString':
            paths = coordinates
        else:
            raise ValueError('Unexpected line shape')
        if not all(len(p)==2 and all(math.isfinite(v) for v in p) and abs(p[0])<=180 and abs(p[1])<=90 for path in paths for p in path):
            raise ValueError('Unexpected CRS or coordinate')
        # Rendering context only. No source join keys, anonymous points, sea extents or hazard measurements.
        caption = (props.get('name_en') or props.get('name') or '') if kind != 'region' else ''
        admitted.append([caption,[simplify(p, kind == 'lake') for p in paths]])
    return admitted

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--originals', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    a=p.parse_args()
    result = {kind: project(load_rows(a.originals, kind), kind) for kind in SOURCES}
    raw = (json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    if len(raw) > OUTPUT_LIMIT:
        raise ValueError('Atlas regional context exceeded the bounded payload budget')
    a.output.write_bytes(raw)
    print({k:len(v) for k,v in result.items()},len(raw),hashlib.sha256(raw).hexdigest())

if __name__ == '__main__':
    main()
