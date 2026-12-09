"""Verify the two public SAM originals and emit only limited historical evidence."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from xml.etree import ElementTree
from zipfile import ZipFile

SAM = 'https://sam.gov/api/prod/opps/v3/opportunities/'
SOURCES = {
  'resources.original': (SAM+'e49e167900574910b978e842a131f665/resources',1322,'ed7b39cc073fd0078dff3c49bc41f0680011646f2a2476b7d8984e6cc1c8da81'),
  'award-resources.original': (SAM+'7e551209d9594abca3105d4e5a040ddd/resources',1756,'98a4d5b1e32138c29a60f4d1c6b365a94556c72127f3eae98874ca5cc67e2851'),
  'statement.docx': (SAM+'resources/files/4236f9f5b40b4985a33bf47181ce4442/download',38305,'4deca604d69e72b945fc2466f4d9c7cea7fc10a11d90233a05bbbb188b707cc5'),
  'justification.pdf': (SAM+'resources/files/f0a77a47b36a42cea04c42a4c57399b5/download',392019,'2a9dc360b4a9ed17da3b966a2007a22392f88518041351eb1e8d7f93c2b69f0d'),
}

def as_published(objects,opportunity,filename,resource,bytes_expected):
    rows=objects['_embedded']['opportunityAttachmentList']
    assert len(rows)==1 and rows[0]['opportunityId']==opportunity
    match=[a for a in rows[0]['attachments'] if a.get('resourceId')==resource]
    assert len(match)==1
    a=match[0]
    assert (a['type'],a['name'],a['size'])==('file',filename,bytes_expected)
    assert a['accessLevel']==a['accessStatus']=='public'
    assert a['explicitAccess']==a['exportControlled']==a['deletedFlag']=='0' and a['fileExists']=='1'
    return a['postedDate']

def replay(folder):
    captures={}
    for name,(_,size,digest) in SOURCES.items():
        b=(folder/name).read_bytes()
        if len(b)!=size or sha256(b).hexdigest()!=digest:
            raise ValueError(f'Original byte pin differs: {name}')
        captures[name]=b
    d1=as_published(json.loads(captures['resources.original']),'e49e167900574910b978e842a131f665','36C26126Q0193.docx','4236f9f5b40b4985a33bf47181ce4442',38305)
    d2=as_published(json.loads(captures['award-resources.original']),'7e551209d9594abca3105d4e5a040ddd','P03 FAR 13.5 Sole Source Justification - SAT-9.0M Copy_Redacted.pdf','f0a77a47b36a42cea04c42a4c57399b5',392019)
    with ZipFile(folder/'statement.docx') as z:
        xml=ElementTree.fromstring(z.read('word/document.xml'))
    dict_ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    paragraphs=[''.join(e.text or '' for e in p.findall('.//w:t',dict_ns)) for p in xml.findall('.//w:p',dict_ns)]
    assert paragraphs[38].strip()=='PLACE OF PERFORMANCE' and 'Clement' in paragraphs[46]
    assert 'HemoSonics Quantra Analyzer' in paragraphs[98] and 'VA owned' in paragraphs[98]
    assert 'VA owned' in paragraphs[127] and 'Anesthesia Dept' in paragraphs[127]
    text=subprocess.check_output(['pdftotext','-layout',str(folder/'justification.pdf'),'-'],text=True)
    pages=text.split('\f')
    assert len([p for p in pages if p.strip()])==4
    assert re.search(r'36C261-26-AP-1099',pages[0])
    assert re.search(r'3\. Description of Supplies/Services Required',pages[0])
    assert re.search(r'VA owned and\s+currently is used at Anesthesia Department',pages[0])
    assert re.search(r'8\. Description of the Market Research',pages[2])
    assert re.search(r'Quantra Hemostasis Analyzer is owned by San Francisco VA Healthcare System.*?Anesthesia Dept',pages[2],re.S)
    return {
      'facility':'San Francisco VA Health Care System',
      'unit':'Anesthesia Department',
      'equipment':'Quantra analyzer',
      'reportedOwner':'Department of Veterans Affairs',
      'role':'historical VA-reported use',
      'award':'36C26126P0353',
      'solicitation':'36C26126Q0193',
      'statement':{'postedUTC':d1,'url':SOURCES['statement.docx'][0],'locator':'Statement of work, Place of Performance and sections II–IV'},
      'justification':{'postedUTC':d2,'url':SOURCES['justification.pdf'][0],'locator':'Sole-source justification, sections 3 and 8','pages':[1,3]},
      'sourcePins':[{'url':url,'bytes':size,'sha256':digest} for url,size,digest in SOURCES.values()],
    }

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--out',type=Path,required=True)
    opts=p.parse_args()
    opts.out.write_text(json.dumps(replay(opts.folder),indent=2,ensure_ascii=False)+'\n')
