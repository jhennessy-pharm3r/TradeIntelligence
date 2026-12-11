"""Read official SEAO legacy XML notices and final-contract records; no raw publication."""
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from scan import exact_alias, norm

NOTICE_FIELDS=('numero','numeroseao','organisme','titre','type','nature','datepublication','dateadjudication','datesaisieadjudication','unspscprincipale','disposition','hyperlienseao')
ROLE_FIELDS=('nomorganisation','adjudicataire','montantsoumis','montantcontrat','montanttotalcontrat')
CONTRACT_FIELDS=('numero','numeroseao','datefinale','datepublicationfinale','montantfinal','nomcontractant')
OPTIONAL_FIELDS=('noLot','numerolot','lot')


def logical(tag):
    return tag.rsplit('}',1)[-1]


def fields(x,names):
    wanted=set(names)
    return {logical(y.tag):(y.text or '').strip() for y in x if logical(y.tag) in wanted and (y.text or '').strip()}


def iterate_source(f, member):
    role='notice' if member.filename.rsplit('/',1)[-1].lower().startswith('avis') else 'final-contract'
    with f.open(member) as source:
        events=ET.iterparse(source,events=('start','end'))
        depth=0
        root=None
        n=0
        for action,x in events:
            if action=='start':
                if depth==0:root=x
                depth+=1
                continue
            depth-=1
            if depth==1 and logical(x.tag) in ('avis','contrat'):
                n+=1
                if logical(x.tag)=='avis' and role=='notice':
                    base=fields(x,NOTICE_FIELDS)
                    for family in x:
                        if logical(family.tag)!='fournisseurs':continue
                        for s in family:
                            if logical(s.tag)!='fournisseur':continue
                            v=fields(s,ROLE_FIELDS+OPTIONAL_FIELDS)
                            if 'stago' not in norm(v.get('nomorganisation')).split():continue
                            confirmed=exact_alias(v.get('nomorganisation')) and v.get('adjudicataire')=='1'
                            yield 'notice-award' if confirmed else 'held-supplier-mention',n,base|{'supplier':v}
                elif logical(x.tag)=='contrat' and role=='final-contract':
                    base=fields(x,CONTRACT_FIELDS+OPTIONAL_FIELDS)
                    if 'stago' in norm(base.get('nomcontractant')).split():
                        yield 'final-contract' if exact_alias(base.get('nomcontractant')) else 'held-supplier-mention',n,base
                x.clear()
                root.remove(x)
        yield 'count',n,{}


def scan(root,required=False):
    inputs=(root/'xml-plan.tsv').read_text().splitlines()+(root/'early2021-xml.tsv').read_text().splitlines()
    missing=[]
    pins=[]
    findings=[]
    for resource,name,size,url in (s.split('\t') for s in inputs):
        f=root/name
        if not f.exists():missing.append(name);continue
        sha=hashlib.sha256(f.read_bytes()).hexdigest()
        if size!='null':assert f.stat().st_size==int(size), name
        when=(root/(name+'.time')).read_text().strip()
        members=[]
        def consume(archive,prefix=""):
            assert archive.testzip() is None,(name,prefix)
            for member in archive.infolist():
                leaf=member.filename.rsplit('/',1)[-1]
                source_member=prefix+member.filename
                if re.match(r'(Avis|Contrats).*\.xml$',leaf,re.I):
                    assert member.file_size<=800_000_000,(name,source_member)
                    for kind,n,obj in iterate_source(archive,member):
                        if kind=='count':members.append({'member':source_member,'rows':n})
                        else:findings.append({'resource':resource,'member':source_member,'row':n,'kind':kind,'fields':obj})
                elif not prefix and leaf.lower().endswith('.zip'):
                    assert member.file_size<=40_000_000,(name,source_member)
                    with zipfile.ZipFile(BytesIO(archive.read(member))) as nested:
                        consume(nested,source_member+'!')
        with zipfile.ZipFile(f) as z:consume(z)
        assert members, name
        pins.append({'file':name,'resource':resource,'url':url,'size':f.stat().st_size,'sha256':sha,'capturedUtc':when,'members':members})
    if required:assert not missing,missing
    return {'sources':pins,'rows':sum(m['rows'] for s in pins for m in s['members']),'missing':missing,'findings':findings}


if __name__=='__main__':print(json.dumps(scan(Path(sys.argv[1]),'--require-all' in sys.argv),indent=2,ensure_ascii=False))
