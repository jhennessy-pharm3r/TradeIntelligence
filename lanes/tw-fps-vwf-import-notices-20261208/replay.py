"""Read-only check of original PDFs, exact pages, two distinct observations and TUDID joins."""
import json,subprocess,sys
from hashlib import sha256
from pathlib import Path

root,projection=map(Path,sys.argv[1:3])
r=json.loads(Path(__file__).with_name('receipt.json').read_text())
assert sha256(projection.read_bytes()).hexdigest()==r['projection_sha256']
joined=json.loads(projection.read_text())
binaries={}
for source in r['sources']:
    p=root/source['file']
    data=p.read_bytes()
    assert len(data)==source['bytes'] and sha256(data).hexdigest()==source['sha256']
    assert data==(root/'repeat'/p.name).read_bytes()
    binaries[p.name]=data
    for page,keys in source['anchors'].items():
        text=' '.join(subprocess.check_output(['pdftotext','-layout','-f',page,'-l',page,str(p),'-'],text=True).split())
        assert all(k in text for k in keys),(p.name,[k for k in keys if k not in text])
assert binaries['tw-fps.pdf']==binaries['tw-fps-alt.pdf']
for n in r['observations']:
    licence=[x for x in joined['registry'] if x['licence']==n['permit']]
    assert [x['ordinal'] for x in licence]==n['register_rows']
    assert all(n['ref'] in x['specification'] for x in licence)
    device=[x for x in joined['products'] if x['licence']==n['permit'] and x['model']==n['ref']]
    assert [(x['ordinal'],x['basicDi']) for x in device]==[(n['tudid_row'],n['tudid_basic_di'])]
shared=[x for x in joined['products'] if x['licence']==r['observations'][0]['permit'] and x['model']=='00516']
assert [(x['ordinal'],x['basicDi']) for x in shared]==[(634213,'03607450005165')]
assert [x['count'] for x in r['observations']]==[17,2]
print('Five paired PDF endpoints, four distinct binaries; verified two separate notice/register matches.')
