"""Verify the published approval action without copying source text into the projection."""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess

BASE='https://www.jpshealthnet.org'
FILES={
 'committee-agenda':('/sites/default/files/2025-04/Finance-Planning-Investment-meeting-agenda-April-24-2025.pdf',1,'2025-04-24','Item V.D', 'ad1ecad99daef0661d7cc2d1ba679cf7340f94c9cc4479e1f63b3d2377b5ba15'),
 'board-agenda':('/sites/default/files/2025-05/Board-of-Managers-meeting-agenda-May-8-2025.pdf',2,'2025-05-08','Item XI, Finance, C','f0ae8ebd506b6b1636a69cae52a6385f3bcf4a7faa4669debb5b1cf08886eb70'),
 'board-minutes':('/sites/default/files/2025-08/Board-of-Managers-meeting-minutes-May-8-2025.pdf',3,'2025-05-08','Item XI, Finance, C','ff366d127b73a201c6e3434bb448b004d4d0633676d284e5545d65048aa78479'),
}

def clean(content):
    return re.sub(r'\s+',' ',content).strip()

def check(name,content):
    loc=FILES[name][1]
    title=clean(content[0])
    page=clean(content[loc-1])
    assert '1303250' in page and 'HemoSonics, LLC' in page
    assert title.count('TARRANT COUNTY HOSPITAL DISTRICT')>=1
    assert page.count('1303250')==1
    assert 'Pricing Agreement' in page and 'Exemption to Bid' in page
    source_item=page[page.index('1303250')-130:page.index('1303250')+205]
    if name=='committee-agenda':
        assert 'APRIL 24, 2025' in title
        assert 'Consider Approval' in source_item
        assert 'passed 8 votes' not in page and '$1,578,475' not in source_item
        return
    assert 'MAY 8, 2025' in title
    assert 'CONSENT AGENDA' in page and 'FINANCE, PLANNING, AND INVESTMENT' in page
    assert 'Quantra analyzers' in source_item and '$1,578,475.00 over 3-year' in source_item
    if name=='board-agenda':
        assert 'passed 8 votes' not in page
    else:
        assert 'Meeting Minutes' in title
        assert 'motion to approve' in page and 'passed 8 votes for and 1 abstention' in page
        assert page.index('passed 8 votes')<page.index('1303250')

def main():
    docs=[]; archives=Path('archive.html').read_text()
    for key,(path,page,date,locator,digest) in FILES.items():
        p=Path(key+'.pdf')
        data=p.read_bytes()
        assert len(data)>10000 and data.startswith(b'%PDF')
        assert digest==sha256(data).hexdigest()
        assert f'href="{path}"' in archives
        extracted=subprocess.run(['pdftotext','-layout',str(p),'-'],check=True,capture_output=True,text=True).stdout.split('\f')
        check(key,extracted)
        docs.append(dict(role=key,url=BASE+path+'#page='+str(page),page=page,date=date,locator=locator,bytes=len(data),sha256=digest))
    details=dict(id="1303250",buyer="Tarrant County Hospital District",buyerAlias="JPS Health Network",counterparty="HemoSonics, LLC",productLine="Quantra",decision="board-approved",approved="2025-05-08",committeeAgenda="2025-04-24",amountUsd=1578475,termYears=3,sources=docs)
    Path('projection.json').write_text(json.dumps(details,indent=2)+'\n')
    print('3 exact original PDFs, 1 approval action, 0 executed agreements or delivery admissions')

if __name__=='__main__':
    main()
