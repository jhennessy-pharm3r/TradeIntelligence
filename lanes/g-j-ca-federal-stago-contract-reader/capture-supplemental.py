#!/usr/bin/env python3
"""Capture and replay the five exact award titles and three current history labels."""
import argparse
import json
from pathlib import Path
import sys
from lxml import html

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'g-j-ca-federal-stago-contracts-20261211'))
from audit import BASE, byclass, cls, field, source, txt, unique, value
from capture import curl

AWARDS={'w7702-196121001edm':'W7702-196121/001/EDM','w7719-185412001kin':'W7719-185412/001/KIN',
        'w7719-215527001kin':'W7719-215527/001/KIN','cw2405418':'CW2405418','cw2426592':'CW2426592'}
VERSIONS=('cw2405418-000','cw2405418-001','cw2426592-000')

def pinned(work,key,url,download):
    if download:
        for i in 'ab':
            curl(url,work/f'{key}.{i}.html',1_000_000,work/f'{key}.{i}.status')
    p,pin=source(work,key,'html',url)
    d=html.parse(str(p))
    if unique(d,'//link[@rel="canonical"]').get('href')!=url:
        raise ValueError('unmatched CanadaBuys canonical link')
    return d,pin

def replay(work,download=False):
    awards=[]
    for key,contract in AWARDS.items():
        d,pin=pinned(work,'award-'+key,BASE+'/en/tender-opportunities/award-notice/'+key,download)
        if value(d,field('field--name-field-award-contract-number','field--item'))!=contract:
            raise ValueError('unmatched contract number in award notice')
        awards.append({'baseContract':contract,'heading':txt(unique(d,'//h1')),'source':pin,
                       'locator':'Award notice heading and contract number'})
    history=[]
    for key in VERSIONS:
        d,pin=pinned(work,key,BASE+'/en/tender-opportunities/contract-history/'+key,download)
        main=unique(d,f'//article[{cls("contract-history")} and {cls("general-information")}]')
        details=unique(d,'//details[@id="edit-group-contract-details"]')
        contract=value(main,field('field--name-field-award-contract-number','field--item'))
        k,rev=key.rsplit('-',1)
        if contract.casefold()!=k: raise ValueError('unmatched history contract')
        def day(c):
            date=unique(main,byclass(c)+'//time',False)
            return date.get('datetime').split('T')[0] if date is not None else None
        label=unique(main,byclass('field--name-field-award-contract-value')+'//p').text.strip().rstrip(' :')
        history.append({'contract':contract,'revision':rev,
          'awardDate':day('field--name-field-award-contract-award-date'),'amendmentDate':day('field--name-field-tender-amendment-date'),
          'expiryDate':day('field--name-field-contract-expiry-date'),'labelAsPrinted':label,'heading':value(main,'.//h1'),
          'recordAmount':value(main,field('field--name-field-award-contract-value','sr-only')),
          'separateTotal':value(details,field('field--name-field-contract-total-amount','sr-only')),'source':pin})
    return {'additional-award-title-witnesses.json':awards,'newer-html-label-witnesses.json':history}

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('capture_dir',type=Path)
    p.add_argument('--download',action='store_true')
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    if a.download:
        a.capture_dir.mkdir(parents=True,exist_ok=True)
    receipts=replay(a.capture_dir,a.download)
    for name,data in receipts.items():
        payload=json.dumps(data,indent=2)+'\n'
        if a.check:
            if (HERE/'inputs'/name).read_text()!=payload:
                raise SystemExit(f'{name}: evidence bytes have changed')
        else:
            (a.capture_dir/name).write_text(payload)
