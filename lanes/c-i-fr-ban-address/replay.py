"""Replay an exact, source-only BAN civic-address comparison. No network."""
import argparse
from collections import Counter
import csv
from datetime import date
from decimal import Decimal
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PINS = HERE / 'source-pins.json'
ALL_SIRET = ('30515140900078', '30515140900086', '30515140900094', '30515140900128',
             '30515140900136', '30515140900144')
ALL_FEI = ('3001573851', '3002806856', '3003565434', '3009022753')
ELIGIBLE = {
    '30515140900136': ('92004', 'Asnières-sur-Seine', 'Allée Thérésa', '3', ''),
    '3001573851': ('92036', 'Gennevilliers', 'Avenue Louis Roche', '125', ''),
}
HELD = {
    '30515140900078': 'civic-range',
    '30515140900086': 'no-civic-number',
    '30515140900094': 'compound-civic-number',
    '30515140900128': 'building-designator-beyond-civic-address',
    '30515140900144': 'no-civic-number',
    '3003565434': 'civic-range',
}
REJECTED = ('3002806856', '3009022753')
FIELDS = ('uid_adresse', 'cle_interop', 'commune_insee', 'commune_nom',
          'commune_deleguee_insee', 'commune_deleguee_nom', 'voie_nom',
          'lieudit_complement_nom', 'numero', 'suffixe', 'position', 'x', 'y',
          'long', 'lat', 'cad_parcelles', 'source', 'date_der_maj', 'certification_commune')
UK = '305151409'


def require(ok, why):
    if not ok:
        raise ValueError(why)


def exact_bytes(path, digest, size=None):
    data = path.read_bytes()
    require(hashlib.sha256(data).hexdigest() == digest and (size is None or len(data) == size),
            f'Original fingerprint mismatch: {path.name}')
    return data


def label(value):
    # Case, unaccented postal orthography and whitespace only. No aliases,
    # abbreviation expansion, partial strings, nearest-address or suffix fallback.
    decomposed = unicodedata.normalize('NFKD', value.casefold())
    return ' '.join(''.join(c for c in decomposed if not unicodedata.combining(c)).split())


def civic(target):
    commune, town, street, number, suffix = target
    return (commune, label(town), label(street), number, suffix)


def archive_join(rows, targets):
    target_keys = {key: civic(value) for key, value in targets.items()}
    candidates = {key: [] for key in targets}
    streets = Counter()
    suffixes = Counter()
    scanned = 0
    for row in rows:
        scanned += 1
        require(None not in row and all(v is not None for v in row.values()), 'Malformed archive row')
        k = (row['commune_insee'], label(row['commune_nom']), label(row['voie_nom']), row['numero'], row['suffixe'])
        for key, target in target_keys.items():
            if k[:3] != target[:3]:
                continue
            streets[key] += 1
            if k[:4] == target[:4] and k[4] != target[4]:
                suffixes[key] += 1
            if k == target:
                candidates[key].append((scanned+1, row))
    return candidates, streets, suffixes, scanned


def check_point(matches, target, edition, transformer):
    require(len(matches) == 1, 'Missing or ambiguous exact full civic key')
    line, row = matches[0]
    require(row['certification_commune'] == '1' and row['source'] == 'commune' and row['position'] == 'entrée',
            'Exact key does not have a commune-certified entrance')
    require(row['commune_deleguee_insee'] == '' and row['lieudit_complement_nom'] == '',
            'Exact row has an extra delegated locality or further locality information')
    addr, street, town = row['uid_adresse'].split()
    require(all(re.fullmatch(r'@[avc]:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', s) for s in (addr,street,town))
            and (addr[:3],street[:3],town[:3]) == ('@a:','@v:','@c:'), 'Invalid BAN source identifier fields')
    require(re.fullmatch(r'\d{5}_[A-Za-z0-9]{4}_\d{5}', row['cle_interop'])
            and row['cle_interop'].startswith(target[0]+'_') and row['cle_interop'].endswith(target[3].zfill(5)),
            'Missing or different civic interoperability key')
    require(date.fromisoformat(row['date_der_maj']) <= date.fromisoformat(edition), 'Address data revision after archive')
    x, y, lon, lat = (Decimal(row[k]) for k in ('x','y','long','lat'))
    require(all(v.is_finite() for v in (x,y,lon,lat)) and 640000 < x < 670000 and 6850000 < y < 6890000
            and Decimal('2.15') < lon < Decimal('2.55') and Decimal('48.75') < lat < Decimal('49.15'),
            'Out-of-region or swapped axes')
    cx, cy = transformer(str(x),str(y))
    tol = Decimal('0.000001')
    require(abs(cx-lon) < tol and abs(cy-lat) < tol, 'Lambert-93 / WGS84 coordinate mismatch')
    return {'nativeAddressId':addr[3:], 'interopKey':row['cle_interop'], 'logicalRowIncludingHeader':line,
            'communeCode':row['commune_insee'], 'commune':row['commune_nom'], 'street':row['voie_nom'],
            'number':row['numero'], 'suffix':row['suffixe'], 'positionType':row['position'],
            'certifiedByCommune':True, 'dataLastKnownUpdatedOn':row['date_der_maj'],
            'wgs84':{'crs':'EPSG:4326','axisOrder':'longitude, latitude','longitude':str(lon),'latitude':str(lat)},
            'projected':{'crs':'EPSG:2154','axisOrder':'easting, northing','eastingM':str(x),'northingM':str(y)},
            'measuredPositionalAccuracyM':None}


def transform(x, y):
    content = subprocess.check_output(['gdaltransform','-s_srs','EPSG:2154','-t_srs','EPSG:4326'],
                                      input=f'{x} {y}\n', text=True)
    values = content.split()
    require(len(values)==3, 'Unexpected gdaltransform output')
    return Decimal(values[0]), Decimal(values[1])


def exact_sirene(data, key):
    body=json.loads(data)
    outer=body['results']
    require(len(outer)==1 and outer[0]['siren']==UK and outer[0]['nom_complet']=='DIAGNOSTICA STAGO',
            'Different source legal-unit result')
    selected=outer[0]['matching_etablissements']
    require(len(selected)==1 and selected[0]['siret']==key
            and selected[0]['statut_diffusion_etablissement']=='O', 'Different or nonpublic SIRET result')
    return selected[0]


def fda_rows(original):
    with ZipFile(io.BytesIO(original)) as archive:
        require(archive.namelist()==['Registration.txt'], 'Different FDA archive member inventory')
        entry=archive.getinfo('Registration.txt')
        require((entry.file_size,f'{entry.CRC:08x}',list(entry.date_time))
                == (5340701,'d854d109',[2026,11,30,0,47,20]), 'Different FDA archive record')
        rows={}
        with io.TextIOWrapper(archive.open(entry),encoding='cp1252',errors='replace',newline='') as stream:
            for line,row in enumerate(csv.DictReader(stream,delimiter='|'),2):
                if row['ADDRESS_TYPE_ID']=='F' and row['FEI_NUMBER'] in ALL_FEI:
                    key=row['FEI_NUMBER']
                    require(key not in rows and row['ISO_COUNTRY_CODE']=='FR', 'Different/duplicate FDA F row')
                    rows[key]=(line,row)
        require(set(rows)=={'3001573851','3003565434'}, 'Different scoped FDA F-address membership')
    return rows


def anchor_replay(originals, inputs):
    old, later, fda, tav, stats=inputs
    srefs={x['queryKey']:x for x in old['provenance']['captures'] if len(x['queryKey'])==14}
    srefs.update({x['observation']['siret']:x['source'] for x in later['records']})
    require(set(srefs)==set(ALL_SIRET)-{'30515140900078'}, 'Unexpected signed-off SIRET set')
    addresses={}
    for key,ref in srefs.items():
        addresses[key]=exact_sirene(exact_bytes(originals/(key+'.json'),ref['sha256'],ref.get('bytes')),key)
    seat=addresses['30515140900136']
    require(seat['commune']=='92004' and seat['code_postal']=='92600' and seat['est_siege'] is True
            and label(seat['adresse'])=='3 allee theresa 92600 asnieres-sur-seine','Registered seat civic identity mismatch')
    require(re.match(r'^\d+ \d+ AVENUE ',addresses['30515140900094']['adresse']) and
            addresses['30515140900128']['adresse'] and re.match(r'^BATIMENT [A-Z0-9]+ ',addresses['30515140900128']['adresse']) and
            not re.search(r'^\d+ ',addresses['30515140900144']['adresse']) and
            not re.search(r'^\d+ ',addresses['30515140900086']['adresse']), 'Administrative uncertainty controls changed')
    indoor=next(x for x in tav['captureSets']['independent']['verifiedBytes'] if x['file']=='detail.html')
    official=exact_bytes(originals/'georisques-detail.html',indoor['sha256'],indoor['bytes']).decode()
    require(tav['metadata']['siretAsDisplayed']=='30515140900078' and official.count('30515140900078')==1
            and len(re.findall(r'\b\d{2}[–-]\d{2}, rue [\wÀ-ÿ ]+',official))==2,'Taverny range control mismatch')
    require(stats['municipalReference']['addressKey']=='3ad1218a-8c0e-48de-a720-19f7a94287a6'
            and stats['municipalReference']['sourceRowUpdate']=='2024-07-01','Different approved municipal comparison')
    archive=fda['primary']
    fr=fda_rows(exact_bytes(originals/'Registration.zip',archive['sha256'],archive['bytes']))
    line,row=fr['3001573851']
    require(line==29207 and row['REG_KEY']=='79431' and row['REGISTRATION_NUMBER']=='8043723'
            and row['NAME']=='Diagnostica Stago - Gennevilliers'
            and label(row['ADDRESS_LINE_1'])=='125 avenue louis roche' and not row['ADDRESS_LINE_2']
            and row['POSTAL_CODE']=='92230' and row['CITY']=='Gennevilliers Hauts-de-Seine',
            'Different FDA administrative address witness')
    require(re.match(r'^\d+/\d+ ',fr['3003565434'][1]['ADDRESS_LINE_1'])
            and set(REJECTED)<=set(fda['projection']['unresolved_feis']), 'Different FDA range or unresolved controls')
    return {'30515140900136': {'namespace':'SIRET','kind':'registered seat as reported','id':'30515140900136',
                               'source':srefs['30515140900136'],'observedOn':'2026-12-02',
                               'postalCodeAsReported':'92600'},
            '3001573851': {'namespace':'FDA FEI','kind':'F-type facility address as filed',
                           'id':'3001573851','registrationKey':'79431','registrationNumber':'8043723',
                           'source':{'url':archive['url'],'sha256':archive['sha256'],
                                     'locator':'Registration.txt · logical record 29207 including header',
                                     'packageTimestampUnzoned':'2026-11-30T00:47:20'},
                           'observedOn':'2026-12-01','postalCodeAsReported':'92230'}}


def replay(originals):
    pins=json.loads(PINS.read_bytes())
    inputs=[json.loads(exact_bytes(ROOT/key,digest)) for key,digest in pins['reviewedInputs'].items()]
    anchors=anchor_replay(originals,inputs)
    pin=pins['ban']
    results=[]
    for capture in pin['responses']:
        path=originals/capture['file']
        data=exact_bytes(path,pin['sha256'],pin['bytes'])
        with io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(data)),encoding='utf-8-sig',newline='') as stream:
            rows=csv.DictReader(stream,delimiter=';',strict=True)
            require(tuple(rows.fieldnames or [])==FIELDS,'Unexpected BAN CSV-BAL schema')
            matches,streets,suffixes,total=archive_join(rows,ELIGIBLE)
            require(total==169145 and dict(streets)=={'30515140900136':2,'3001573851':78}
                    and dict(suffixes)=={'3001573851':3},'Unexpected scoped full-archive control counts')
            points={k:check_point(matches[k],v,pin['edition'],transform) for k,v in ELIGIBLE.items()}
            results.append((points,dict(streets),{k:suffixes[k] for k in ELIGIBLE},total))
    require(len(results)==2 and results[0]==results[1],'Exact repeat disagreed')
    points,streets,suffixes,total=results[0]
    require(len({p['nativeAddressId'] for p in points.values()})==2
            and points['30515140900136']['nativeAddressId']==inputs[-1]['municipalReference']['addressKey'],
            'Different national/municipal civic address identity')
    return {'schema':'c-i-fr-ban-administrative-address/v1','source':pin,
            'counts':{'scopedSourceAnchorsReviewed':len(ALL_SIRET)+len(ALL_FEI),
                      'admittedAtAdministrativeAddressGrain':len(points),'heldBeforeBanLookup':len(HELD),
                      'unresolvedSourceKeysNotAdmitted':len(REJECTED),'exactBanCivicLookups':len(ELIGIBLE),
                      'banLookupsWithoutAnEligiblePoint':0,'banLookupsConflicting':0,
                      'banSourceArchives':1,'banEqualOriginalCaptures':len(results),
                      'banRowsReadPerCapture':total,'priorPrimaryWitnessesReplayed':7},
            'observations':[{'anchor':anchors[k],'banAddress':v,'cogReference':pins['cog'][v['communeCode']],
                             'controls':{'streetRowsInSameCommune':streets[k],'otherSuffixRowsAtCivicNumber':suffixes[k]}}
                            for k,v in points.items()],
            'held':[{'id':k,'reason':v,'coordinateStatus':'not assessed'} for k,v in HELD.items()],
            'notAdmitted':[{'id':k,'reason':'no approved exact French FDA F-type address in the fixed source scope',
                            'coordinateStatus':'not assessed'} for k in REJECTED],
            'limits':['Two exact civic-address associations only. BAN does not contain the SIRET or FDA FEI.',
                      'No SIRET-to-FEI join, building-designator resolution or statistical coordinate substitution.',
                      'These are commune-certified civic entrances; operating site, occupancy, activity and field accuracy are unknown.',
                      'Dates distinguish each publisher observation, row data update, BAN release, HTTP version and capture.',
                      'No private addresses, neighboring row details, full archives, parcel, hazard, route, shipment or trade.']}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('originals',type=Path)
    parser.add_argument('--check',type=Path)
    args=parser.parse_args()
    out=json.dumps(replay(args.originals),ensure_ascii=False,indent=2)+'\n'
    if args.check:
        require(args.check.read_text(encoding='utf-8')==out,'Receipt mismatch')
        print(f'{len(out.encode())} receipt bytes · SHA-256 {hashlib.sha256(out.encode()).hexdigest()}')
    else:
        print(out,end='')
