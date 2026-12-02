"""Local-only draft: replay public context, never evidence joins or addresses."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

WFS = '{http://www.opengis.net/wfs/2.0}'
ADV = '{http://www.adv-online.de/namespaces/adv/gid/7.1}'
GML = '{http://www.opengis.net/gml/3.2}'
CRS = 'urn:ogc:def:crs:EPSG::25832'
WINDOW = (488500, 5762000, 497500, 5767000)
NAMES = ('Lemgo', 'Lieme', 'Leese', 'Hörstmar', 'Entrup', 'Voßheide')
CAPABILITY = (74944, '70713c1ade055d345668227131236e617508b4bb85f9e8d9d475cbacdf4f8ca5')
PINNED = {
    'AX_Ortslage.1.gml': (96506, '0db505af7a8657599b60125753d6f813f90dac120e2dabe86657843475d251cf'),
    'AX_Ortslage.2.gml': (96506, 'fa85bce0926094dde6fd8053434b739946a88675b49305c49e04d229a4557399'),
    'Ortslage.hits.gml': (353, '4f03fbed43d8628139546b86f83b93a729bd5e3d91df712d1251c8b1d52b8f00'),
}
NORMALIZED = '0bbb0fd541fc703a3aadead375f81aa192f77c763ac60690b647fe0beb49aee6'
LIMIT = 15000

def original(path, pin):
    length, digest = pin
    if path.stat().st_size != length:
        raise ValueError('Unexpected original length')
    content = path.read_bytes()
    if hashlib.sha256(content).hexdigest() != digest:
        raise ValueError('Unexpected original digest')
    return content

def normalized_window(content):
    body, n = re.subn(br'(?<=timeStamp=")[^"]+', b'CAPTURE-TIMESTAMP', content)
    if n != 1:
        raise ValueError('Expected a single server response timestamp')
    return body

def ring(node):
    positions = node.findall('./'+GML+'LinearRing/'+GML+'posList')
    if len(positions) != 1 or not positions[0].text:
        raise ValueError('Unexpected source ring')
    values = list(map(float, positions[0].text.split()))
    if len(values) % 2 or not 8 <= len(values) <= 10000:
        raise ValueError('Unexpected position count')
    pairs = list(zip(values[::2], values[1::2]))
    if pairs[0] != pairs[-1] or any(not (math.isfinite(x) and math.isfinite(y) and 400000<x<600000 and 5600000<y<5800000) for x,y in pairs):
        raise ValueError('Unclosed or wrong CRS/axis ring')
    return pairs

def source_polygons(content):
    root = ET.fromstring(content)
    members = root.findall(WFS+'member')
    if root.tag != WFS+'FeatureCollection' or root.attrib.get('numberReturned') != '12' or len(members) != 12:
        raise ValueError('Unexpected WFS set size')
    result = {}
    for member in members:
        if len(member) != 1 or member[0].tag != ADV+'AX_Ortslage':
            raise ValueError('WFS feature type must be settlement')
        row = member[0]
        name = row.findtext(ADV+'name')
        if name not in NAMES:
            continue
        polygons = row.findall('./'+ADV+'position/'+GML+'Polygon')
        if name in result or len(polygons)!=1 or polygons[0].get('srsName') != CRS or polygons[0].get('srsDimension') != '2':
            raise ValueError('Duplicate place or unexpected CRS/geometry')
        shape = polygons[0]
        externals = shape.findall(GML+'exterior')
        if len(externals) != 1:
            raise ValueError('Unexpected source exterior')
        result[name] = [ring(x) for x in externals + shape.findall(GML+'interior')]
    if set(result) != set(NAMES):
        raise ValueError('Expected pinned exact place names')
    return result

def project(polygons):
    before = {'type':'FeatureCollection','features':[
        {'type':'Feature','properties':{'name':name},'geometry':{'type':'Polygon','coordinates':polygons[name]}}
        for name in NAMES
    ]}
    with tempfile.TemporaryDirectory() as folder:
        raw = Path(folder)/'in.json'
        simplified = Path(folder)/'out.json'
        raw.write_text(json.dumps(before))
        subprocess.run(['ogr2ogr','-f','GeoJSON','-s_srs','EPSG:25832','-t_srs','OGC:CRS84',
                        '-clipsrc',*(str(x) for x in WINDOW),'-simplify','45','-lco','COORDINATE_PRECISION=4',
                        str(simplified),str(raw)],check=True)
        rows = json.loads(simplified.read_text())['features']
    if [r['properties']['name'] for r in rows] != list(NAMES):
        raise ValueError('Expected all six exact names after clipping')
    projected = []
    for r in rows:
        geo = r['geometry']
        polys = [geo['coordinates']] if geo['type']=='Polygon' else geo['coordinates'] if geo['type']=='MultiPolygon' else []
        if not polys or any(len(ring)<4 or ring[0]!=ring[-1] or any(not (8.82<=lon<=8.98 and 52<=lat<=52.06) for lon,lat in ring) for poly in polys for ring in poly):
            raise ValueError('Unexpected rounded, lon-first local shape')
        projected.append([r['properties']['name'],polys])
    output = (json.dumps(projected,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    if len(output)>LIMIT:
        raise ValueError('Local publication budget exceeded')
    return output

def replay(directory):
    capabilities=ET.fromstring(original(directory/'capability.xml',CAPABILITY))
    if capabilities.get('version') != '2.0.0' or not any(n.tag.endswith('Fees') and 'https://www.govdata.de/dl-de/zero-2-0' in (n.text or '') for n in capabilities.iter()):
        raise ValueError('Unexpected data rights metadata')
    disk={k:original(directory/k,pin) for k,pin in PINNED.items()}
    hits=ET.fromstring(disk['Ortslage.hits.gml'])
    if hits.tag != WFS+'FeatureCollection' or hits.get('numberMatched')!='12' or hits.get('numberReturned')!='0':
        raise ValueError('Cohort cardinality is not established by hits original')
    one,two=(normalized_window(disk[f'AX_Ortslage.{i}.gml']) for i in (1,2))
    if one!=two or hashlib.sha256(one).hexdigest()!=NORMALIZED:
        raise ValueError('Originals differ beyond the response envelope')
    return project(source_polygons(disk['AX_Ortslage.1.gml']))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--originals',type=Path,required=True)
    p.add_argument('--output',type=Path,required=True)
    a=p.parse_args()
    data=replay(a.originals)
    a.output.write_bytes(data)
    print(len(data),hashlib.sha256(data).hexdigest())
