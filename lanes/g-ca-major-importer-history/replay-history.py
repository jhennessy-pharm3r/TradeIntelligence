"""Replay older ISED national HS6, national HS10 and HS6 by reported origin; no shipment inference."""
import argparse
import csv
from hashlib import sha256
from io import BytesIO,StringIO
import json
from pathlib import Path
import sys

LANE=Path(__file__).resolve().parent
sys.path.insert(0,str(LANE.parent/'g-ca-major-importer-evidence'))
from replay import screen,ensure


def rebuild(pinset, original):
    results=[]
    for name,pin in sorted(pinset.items(),key=lambda pair:(pair[1]['year'],pair[1].get('grain','HS6'))):
        grain=pin.get('grain','HS6')
        file=original/name
        ensure(file.parent==original and file.is_file(),'unexpected source filename')
        data=file.read_bytes()
        ensure(len(data)==pin['bytes'] and sha256(data).hexdigest()==pin['sha256'],
               f'{name}: original pin mismatch')
        if not data:
            ensure(pin['year']==2015 and grain=='HS6' and pin['status']=='paired-empty','unexpected missing vintage')
            facts=None
        else:
            if file.suffix=='.xlsx':
                import openpyxl
                wb=openpyxl.load_workbook(BytesIO(data),data_only=True,read_only=True)
                ensure(len(wb.sheetnames)==1,'additional sheet found')
                enc=wb.active.title
                facts=screen(iter(wb.active.values),pin['year'],grain)
                wb.close()
            else:
                ensure(file.suffix=='.csv','unexpected source format')
                try:
                    enc='utf-8-sig'
                    body=data.decode(enc)
                except UnicodeDecodeError:
                    enc='cp1252'
                    body=data.decode(enc)
                facts=screen(csv.reader(StringIO(body,newline='')),pin['year'],grain)
            facts['encodingOrWorksheet']=enc
        results.append(dict(year=pin['year'],grain=grain,source=name,resource=pin['resource'],
                            availability='parsed' if facts is not None else 'publisher-returned-empty-body',
                            facts=facts))
    expected={(y,k) for y in range(2012,2020) for k in ('HS6','HS10','HS6 by reported origin')}
    ensure(len(results)==len(expected) and {(r['year'],r['grain']) for r in results}==expected,'incomplete cohort roster')
    return dict(capturedUtc='2026-12-08',publisher='Innovation, Science and Economic Development Canada',
                scope='Three separate historical major-importer listing grains; no shipment inference',cohorts=results)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('originals',type=Path)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    data=rebuild(json.loads((LANE/'pins.json').read_text()),a.originals.resolve())
    if a.check:
        ensure(data==json.loads((LANE/'receipt.json').read_text()),'receipt disagrees')
        print('Twenty-three parsed year-grain cells and one empty national HS6 original replayed exactly.')
    else:
        print(json.dumps(data,ensure_ascii=False,indent=2))
