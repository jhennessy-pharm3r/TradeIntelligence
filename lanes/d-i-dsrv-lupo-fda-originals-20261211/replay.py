"""Replay two exact FDA decisions and a scoped DSRV listing comparison."""
import argparse
import csv
import hashlib
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
import zipfile

FEI = '3004737529'
OLDER, CONTROL = 'K903037', 'K922326'
PAGE = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID='
API = 'https://api.fda.gov/device/510k.json?search=k_number:'
WEEKLY = 'https://www.accessdata.fda.gov/cdrh_docs/ftparea/'
PIN = {
    OLDER: ((38438, '40823ce62f9cb6b8dbe7b5abb904ae66308359e34ea49b492d8950cb8b30da6d'),
            (2128, '8fde373b322d52ec35b7dffd6dd5e13b11369ad81307494f87803cd9f1d665f4'),
            ('Gradipore , Ltd.', 'LUPO-TEST REAGENT', '1990-12-17', '12/17/1990')),
    CONTROL: ((38466, 'e21e701b44a2c9f6208a1342eb256dac7f7903cb2ed78ddbafe660d51f92e08e'),
              (2144, 'e5451732785c11f5722eae731c834f7548e869388523130043456cfbacf57bb3'),
              ('Graoipore , Ltd.', 'LUPO-TEST REGEANT', '1993-04-06', '04/06/1993')),
}
W = {
    'Registration': ('12559f7fac74c346d1df4c4890cb181d0fe78e152868f2bfdd2a807aaea52cd9',
                     ('REG_KEY','FEI_NUMBER','NAME','ADDRESS_TYPE_ID')),
    'registration_listing': ('5ac5f5f9ed29171eb306443467111d9155ee09a71d498cab64f677dde5cf66b3',
                             ('REGISTRATION_LISTING_ID','REG_KEY','KEY_VAL','PREMARKET_SUBMISSION_NUMBER')),
    'listing_estabtypes': ('e8fef7fd7b0e4cd4819654f363962563678b52b3da677d2db41eb1233701535d',
                          ('REG_KEY','REGISTRATION_LISTING_ID','ESTABLISHMENT_TYPE_ID')),
}


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]

    def handle_data(self, value):
        self.parts.append(value)


def read(path, sha, size=None):
    b=path.read_bytes()
    if hashlib.sha256(b).hexdigest()!=sha or (size is not None and len(b)!=size):
        raise ValueError(f'{path.name} changed; requalify')
    return b


def decision(key, html, raw_api):
    name,title,date,display=PIN[key][2]
    rows=json.loads(raw_api)
    values=rows['results']
    if len(values)!=1:
        raise ValueError('expected one openFDA decision')
    row=values[0]
    cols=('k_number','applicant','device_name','decision_date','decision_code','product_code')
    if tuple(row.get(k) for k in cols)!=(key,name,title,date,'SESE','GIR'):
        raise ValueError('exact official data mismatch')
    p=Text()
    p.feed(html.decode('utf-8'))
    visible=' '.join(' '.join(p.parts).split())
    witnesses=(f'510(k) Number {key}',f'Device Name {title}',f'Applicant {name}',f'Decision Date {display}')
    if any(x not in visible for x in witnesses):
        raise ValueError('exact FDA detail portal fields not present')
    return dict(zip(cols, (key,name,title,date,'SESE','GIR'),strict=True))


def tables(root, table):
    sha,required=W[table]
    name=table+'.txt'
    raw=read(root/(table+'.zip.a.bytes'),sha)
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        if archive.namelist()!=[name]:
            raise ValueError('unexpected file inside the weekly ZIP')
        with archive.open(name) as stream:
            reader=csv.DictReader(io.TextIOWrapper(stream,encoding='latin-1',newline=''),delimiter='|')
            if not set(required).issubset(reader.fieldnames or []):
                raise ValueError('required FDA header fields changed')
            for line,row in enumerate(reader,2):
                if None in row or None in row.values():
                    if any(v in json.dumps(row) for v in (FEI,OLDER,CONTROL,'76857','143999','1485572623')):
                        raise ValueError('malformed scoped FDA row')
                    continue
                yield line,row


def compare(regs,listings,roles):
    scoped=[(i,r) for i,r in regs if r['FEI_NUMBER']==FEI and r['NAME']=='DSRV, INC.' and r['ADDRESS_TYPE_ID']=='F']
    if len(scoped)!=1:
        raise ValueError('DSRV facility registration is not unique')
    loc,reg=scoped[0]
    k=reg['REG_KEY']
    hits={OLDER:[],CONTROL:[]}
    scoped_count=0
    for i,row in listings:
        if row['REG_KEY']==k:
            scoped_count+=1
        app=row['PREMARKET_SUBMISSION_NUMBER']
        if app in hits:
            hits[app].append((i,row))
    if hits[OLDER]:
        raise ValueError('new exact older FDA listing requires review')
    if len(hits[CONTROL])!=1:
        raise ValueError('missing or ambiguous positive-control listing')
    line,linked=hits[CONTROL][0]
    listing_id=linked['REGISTRATION_LISTING_ID']
    if linked['REG_KEY']!=k or not re.fullmatch(r'[1-9][0-9]*',listing_id):
        raise ValueError('positive control did not belong to exact FDA registration')
    same_role=[(i,row['ESTABLISHMENT_TYPE_ID']) for i,row in roles if row['REG_KEY']==k and row['REGISTRATION_LISTING_ID']==listing_id]
    if len(same_role)!=1 or same_role[0][1]!='5':
        raise ValueError('control listing role changed')
    return {'exactDsrVFei':FEI,'registrationKey':k,'registrationLogicalRecord':loc,
            'listingRowsAtRegistrationKey':scoped_count,'olderExactRowsInWeeklyFile':len(hits[OLDER]),
            'positiveControl':{'application':CONTROL,'listingLogicalRecord':line,'registrationListingId':listing_id,
                               'fileKey':linked['KEY_VAL'],'roleLogicalRecord':same_role[0][0],'typeAsFiled':same_role[0][1]}}


def replay(original,weekly):
    decisions={}
    source_pins={}
    for key,((hsize,hsha),(asize,asha),_) in PIN.items():
        h=read(original/(key+'-page.html'),hsha,hsize)
        read(original/(key+'-page-b.html'),hsha,hsize)
        a=read(original/(key+'-api.json'),asha,asize)
        decisions[key]=decision(key,h,a)
        source_pins[key]={'portal':{'url':PAGE+key,'bytes':hsize,'sha256':hsha},
                          'openFDA':{'url':API+key,'bytes':asize,'sha256':asha}}
    return {'decisionSources':source_pins,'decisionsSeparate':decisions,
            'weeklyFiles':{k:{'url':WEEKLY+k+'.zip','sha256':p[0]} for k,p in W.items()},
            'weeklyListingComparison':compare(*(tables(weekly,k) for k in W)),
            'newPortfolioIdentities':0,'newCurrentHolders':0,'newTradeObservations':0}


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('original',type=Path); ap.add_argument('weekly',type=Path); ap.add_argument('--expect',type=Path)
    args=ap.parse_args()
    r=replay(args.original,args.weekly)
    if args.expect and r!=json.loads(args.expect.read_text()):
        raise ValueError('receipt changed')
    print(json.dumps(r,indent=2))
