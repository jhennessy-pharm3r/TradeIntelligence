"""Reproduce the Québec SEAO metadata audit from separately downloaded originals."""
from pathlib import Path
import hashlib
import json
import re
import sys
import tempfile
from scan import each_scan
from scan_xml import scan as xml_scan
from summarize import summarize,select_examples

HERE=Path(__file__).resolve().parent

def file_sha(p):
    sha=hashlib.sha256()
    with p.open('rb') as inp:
        while chunk:=inp.read(1<<23):
            sha.update(chunk)
    return sha.hexdigest()

def join_inputs(pins, originals, work):
    dupes={n for n in {p['name'] for p in pins['json']} if sum(r['name']==n for r in pins['json'])>1}
    for group in ('json','xml'):
        lines=[]
        for p in pins[group]:
            name=p['name']
            filename=p['file']
            assert re.fullmatch(r'[A-Za-z0-9_.-]+',name) and re.fullmatch(r'[A-Za-z0-9_.-]+',filename)
            assert '..' not in filename and '..' not in name
            assert p['url'].startswith('https://www.donneesquebec.ca/recherche/dataset/d23b2e02-085d-43e5-9e6e-e1d558ebfdd5/resource/'+p['resource']+'/download/')
            assert filename==(p['resource']+'--'+name if group=='json' and name in dupes else name)
            f=originals/filename
            assert (f.stat().st_size,file_sha(f))==(p['bytes'],p['sha256']), filename
            (work/filename).symlink_to(f.resolve())
            (work/(filename+'.time')).write_text(p['capturedUtc']+'\n')
            lines.append('\t'.join([p['resource'],name,str(p['bytes']),p['url']]))
        (work/('scan-plan.tsv' if group=='json' else 'xml-plan.tsv')).write_text('\n'.join(lines)+'\n')
    (work/'early2021-xml.tsv').write_text('')

def verify(originals):
    p=json.loads((HERE/'source-pins.json').read_text())
    expected=json.loads((HERE/'audit-summary.json').read_text())
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        join_inputs(p,originals,t)
        j=each_scan(t,True)
        x=xml_scan(t,True)
        result=summarize(j,x)
        examples=select_examples(j,x)
    assert result==expected,(result,expected)
    assert examples==json.loads((HERE/'selected-examples.json').read_text()),"selected original observations differ"
    return result

if __name__=='__main__':print(json.dumps(verify(Path(sys.argv[1]).resolve()),ensure_ascii=False,indent=2))
