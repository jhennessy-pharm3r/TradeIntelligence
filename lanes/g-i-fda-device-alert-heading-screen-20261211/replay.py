#!/usr/bin/env python3
"""Read exact red-list business headings from five public FDA alert snapshots."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urljoin
from lxml import html

BASE='https://www.accessdata.fda.gov/cms_IA/ialist.html'
IDS={'89-04','89-08','89-16','89-17','99-34'}
TERMS=('stago','tcoag','hemosonics','hemo sonics','biocytex','bio cytex','thrombinoscope','diagdev',
       'arteion','agro bio','american bioproducts','dsrv','dsb hemostasis','gradipore','trinity biotech','synapse biomedical')
def norm(s):
    n=unicodedata.normalize('NFKD',s.casefold())
    return ' '.join(re.findall(r'[a-z0-9]+',''.join(c for c in n if not unicodedata.combining(c))))
def digest(data):
    return hashlib.sha256(data).hexdigest()
def match_pairs(d,a,b,sa,sb,url):
    values=[(d/x).read_bytes() for x in (a,b)]
    if values[0]!=values[1] or not values[0]:
        raise ValueError(f'byte-inconsistent capture at {url}')
    for f in (sa,sb):
        parts=(d/f).read_text().strip().split('\t')
        if len(parts)!=3 or parts[0]!='200' or parts[1]!=str(len(values[0])) or parts[2]!=url:
            raise ValueError(f'unverified exact HTTP 200/url/length: {f}')
    return values[0]
def heading_scope(raw):
    document=html.fromstring(raw)
    anchors=[n.get('name') for n in document.iter('a') if (n.get('name') or '').endswith('Firm')]
    if anchors.count('RedFirm')!=1:
        raise ValueError('expected one explicit red-list anchor')
    names=[]
    section=None
    for node in document.iter():
        if node.tag=='a' and node.get('name') in {'RedFirm','GreenFirm','YellowFirm'}:
            section=node.get('name')
        if section=='RedFirm' and node.tag=='div' and {'div-name','floatleft'}<=set(node.get('class','').split()):
            heading=' '.join(node.text_content().split())
            if not heading:
                raise ValueError('unexpected empty firm heading')
            names.append(heading)
    if not names:
        raise ValueError('red list firm headings not recoverable')
    return names
def replay(d):
    idx=match_pairs(d,'index.html','index-repeat.html','status.txt','index-repeat.status',BASE)
    rows={}
    for row in html.fromstring(idx).xpath('//tr'):
        td=row.xpath('./td')
        if not td: continue
        k=td[0].text_content().strip()
        if k not in IDS: continue
        if k in rows: raise ValueError('duplicate target alert record in index')
        link,=row.xpath('.//a[contains(@href,"importalert_")]/@href')
        url=urljoin(BASE,link)
        if not re.fullmatch(r'https://www\.accessdata\.fda\.gov/cms_IA/importalert_\d+\.html',url):
            raise ValueError('unexpected FDA alert URL')
        date=td[2].text_content().strip()
        if not re.fullmatch(r'\d\d/\d\d/\d{4}',date):
            raise ValueError('expected index date')
        rows[k]=(url,date)
    if set(rows)!=IDS: raise ValueError('incomplete alert set')
    output=[]
    for k,(url,date) in sorted(rows.items()):
        raw=match_pairs(d,f'{k}.a.html',f'{k}.b.html',f'{k}.a.status',f'{k}.b.status',url)
        names=heading_scope(raw)
        hits=[{'headingOrdinal':i,'name':name,'terms':[r for r in TERMS if f' {r} ' in f' {norm(name)} ']}
              for i,name in enumerate(names,1)]
        output.append({'alert':k,'url':url,'indexRevisionDateAsPrinted':date,'bytes':len(raw),'sha256':digest(raw),
                       'matchedOriginalCaptures':2,'redFirmHeadings':len(names),'uniqueNormalizedHeadings':len({norm(n) for n in names}),
                       'matchingHeadings':[x for x in hits if x['terms']]})
    return {'indexUrl':BASE,'indexOriginalCaptures':2,'indexSha256':digest(idx),'terms':TERMS,
            'firmHeadingObservations':sum(x['redFirmHeadings'] for x in output),'alerts':output,
            'scope':'Five selected FDA Red Lists; normalised name terms only. Some headings repeat across lists and are not distinct companies. No FEI, exact legal identity, historical coverage, shipment, unrestricted trade or regulatory applicability inference.'}
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('directory',type=Path)
    p.add_argument('--expect',type=Path)
    a=p.parse_args()
    s=json.dumps(replay(a.directory),ensure_ascii=False,indent=2)+'\n'
    if a.expect and a.expect.read_text()!=s:
        raise SystemExit('receipt does not reproduce')
    if not a.expect: print(s,end='')
