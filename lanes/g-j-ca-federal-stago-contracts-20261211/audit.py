#!/usr/bin/env python3
"""Replay only exact Stago Canada rows against captured CanadaBuys originals."""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from lxml import html

CATALOG = '4fe645a1-ffcd-40c1-9385-2c771be956a4'
NEW = 'c2b7c21c-f643-4ad7-a9eb-f8b8372b5d78'
SUPPORT = 'ee60a261-cfd5-4545-8854-1ca032b601ca'
LEGACY_AGGREGATE = '27a6e551-6127-4740-990e-04f7b597d327'
FISCAL = tuple(f'{year}-{year+1}' for year in range(2009,2027)) + ('2009-jan-Mar',)
BASE = 'https://canadabuys.canada.ca'
PARENTS = {'pv':'W6369-19A026/001/PV', 'cal':'W7702-206189/001/CAL'}
SLUGS = {'pv':'w6369-19a026/001/pv', 'cal':'w7702-206189/001/cal'}
AWARD_SLUGS = {'pv':SLUGS['pv'], 'cal':'w7702-206189001cal'}
IDENTITIES = {'stago canada ltd', 'stago canada ltee', 'stago canada limited', 'stago canada ltd stago canada ltee', 'stago canada ltd stago canada ltd', 'stago canada ltee stago canada ltd', 'stago canada ltee stago canada ltee'}
NAME_FIELDS = ('supplierLegalName', 'supplierStandardizedName', 'supplierOperatingName')
FIELDS = {
    'title': 'title-titre-eng', 'reference': 'referenceNumber-numeroReference',
    'baseContract': 'contractNumber-numeroContrat', 'procurement': 'procurementNumber-numeroApprovisionnement',
    'solicitation': 'solicitationNumber-numeroSollicitation', 'amendment': 'amendmentNumber-numeroModification',
    'publicationDate': 'publicationDate-datePublication', 'awardDate': 'contractAwardDate-dateAttributionContrat',
    'amendmentDate': 'amendmentDate-dateModification', 'starts': 'contractStartDate-contratDateDebut',
    'ends': 'contractEndDate-dateFinContrat', 'recordAmount': 'contractAmount-montantContrat',
    'reportedTotal': 'totalContractValue-valeurTotaleContrat', 'currency': 'contractCurrency-contratMonnaie',
    'instrument': 'instrumentType-typeInstrument-eng', 'activity': 'amendmentType-typeModification-eng',
    'status': 'contractStatus-statutContrat-eng', 'supplier': 'supplierLegalName-nomLegalFournisseur-eng',
    'buyer': 'endUserEntitiesName-nomEntitesUtilisateurFinal-eng',
    'contractingOrganization': 'contractingEntityName-nomEntitContractante-eng',
}
def norm(value):
    value = unicodedata.normalize('NFKD', value.casefold())
    value = ''.join(c for c in value if not unicodedata.combining(c))
    return ' '.join(re.findall(r'[a-z0-9]+', value))
def digest(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
def source(d, key, ext, url):
    p, q = (d/f'{key}.{i}.{ext}' for i in 'ab')
    hashes = [digest(p),digest(q)]
    if hashes[0] != hashes[1] or p.stat().st_size != q.stat().st_size or not p.stat().st_size:
        raise ValueError(f'{key}: nonmatching independent captures')
    for suffix in 'ab':
        s = (d/f'{key}.{suffix}.status').read_text().strip().split('\t')
        if len(s)!=3 or s[0]!='200' or url not in s or str(p.stat().st_size) not in s:
            raise ValueError(f'{key}: missing exact HTTP 200 and size')
    return p, {'url':url,'sha256':hashes[0],'bytes':p.stat().st_size,'capturesMatched':2}
def txt(e):
    return ' '.join(e.text_content().split())
def cls(c):
    return f'contains(concat(" ",normalize-space(@class)," ")," {c} ")'
def unique(e,xp,required=True):
    v=e.xpath(xp)
    if len(v)>1 or (required and len(v)!=1):
        raise ValueError(f'{xp}: expected one, got {len(v)}')
    return v[0] if v else None
def value(e,xp,required=True):
    node=unique(e,xp,required)
    return txt(node) if node is not None else None
def byclass(c): return f'.//*[{cls(c)}]'
def field(c, child, required=True): return f'{byclass(c)}//*[{cls(child)}]'
def html_record(p, parent, revision, url):
    document=html.parse(str(p))
    actual=unique(document,'//link[@rel="canonical"]')
    if actual.get('href')!=url:
        raise ValueError('canonical URL mismatch')
    main=unique(document,f'//article[{cls("contract-history")} and {cls("general-information")}]')
    body=unique(document,'//details[@id="edit-group-contract-details"]')
    contract=value(main,field('field--name-field-award-contract-number','field--item'))
    seller=value(body,byclass('contract-company'))
    if contract!=parent or norm(seller) not in IDENTITIES:
        raise ValueError(f'foreign contract or seller: {contract} {seller}')
    title=value(main,'.//h1')
    if '~' in title:
        if not title.endswith(f'({parent}~{revision})'):
            raise ValueError(f'foreign revision: {title}')
    elif norm(parent.split('/',1)[0]) not in norm(title):
        raise ValueError(f'foreign notice title: {title}')
    def date(c,required=False):
        node=unique(main,byclass(c)+'//time',required)
        return node.get('datetime').split('T')[0] if node is not None else None
    return {
        'baseContract':contract,'amendment':revision,'supplier':seller,
        'awardDate':date('field--name-field-award-contract-award-date',True),
        'amendmentDate':date('field--name-field-tender-amendment-date'),
        'expiryDate':date('field--name-field-contract-expiry-date'),
        'recordAmount':value(main,field('field--name-field-award-contract-value','sr-only'),False),
        'reportedTotal':value(body,field('field--name-field-contract-total-amount','sr-only'),False),
        'recordNodeId':main.get('data-history-node-id'),'printedHeading':title,
        'locators':{'record':'Contract number, Contract value, Contract award date, Expiry date and Amendment date header fields','reportedTotal':'Contract details > Total value of contract when separately supplied'},
    }
def csv_records(p):
    counters=Counter()
    names=Counter()
    scoped=[]
    held=[]
    with p.open(encoding='utf-8-sig',newline='') as stream:
        reader=csv.DictReader(stream,strict=True)
        headers=reader.fieldnames or []
        if len(headers)!=len(set(headers)) or not {FIELDS[k] for k in ('title','baseContract','amendment','supplier')} <= set(headers):
            raise ValueError(f'{p}: malformed or unexpected CSV schema')
        supplier_fields=[k for k in headers if k.split('-',1)[0] in NAME_FIELDS]
        for ordinal,row in enumerate(reader,1):
            counters['dataRows']+=1
            if None in row or any(v is None for v in row.values()):
                counters['widthMismatch']+=1
                continue
            raw=sorted({row[k] for k in supplier_fields if row[k] and 'stago' in norm(row[k]).split()})
            exact=[n for n in raw if norm(n) in IDENTITIES]
            x={k:(row.get(v) or None) for k,v in FIELDS.items()}
            x['rowOrdinal']=ordinal
            if not raw and x['baseContract'] not in PARENTS.values(): continue
            if not exact:
                held.append({'rowOrdinal':ordinal,'reason':'no-exact-Stago-Canada-supplier-name','supplierWitnesses':raw,'baseContract':x['baseContract']})
                continue
            if x['supplier'] and norm(x['supplier']) not in IDENTITIES:
                held.append({'rowOrdinal':ordinal,'reason':'named-English-legal-supplier-conflict','supplierWitnesses':raw,'baseContract':x['baseContract']})
                continue
            if not x['baseContract'] or not x['amendment']:
                held.append({'rowOrdinal':ordinal,'reason':'missing-contract-or-revision-key','supplierWitnesses':raw,'baseContract':x['baseContract']})
                continue
            names.update(exact)
            scoped.append({**x,'supplierWitnesses':exact})
    return {'dataRows':counters['dataRows'],'widthMismatch':counters['widthMismatch'],'supplierSpellings':dict(sorted(names.items())),'records':scoped,'held':held}
def replay(d):
    catalogue=json.loads((d/'catalog.json').read_text())['result']
    if catalogue['id']!=CATALOG or catalogue['license_title']!='Open Government Licence - Canada':
        raise ValueError('unexpected publisher catalogue or licence')
    byid={r['id']:r for r in catalogue['resources']}
    refs=[r for r in byid.values() if any(f'/{fy}-contractHistory-' in r['url'] for fy in FISCAL)]
    if len(refs)!=len(FISCAL): raise ValueError('unexpected fiscal resource set')
    sources=[]
    csv_cases=[]
    for r in [byid[NEW],*sorted(refs,key=lambda r:r['url'])]:
        p,pin=source(d,r['id'],'data',r['url'])
        stats=csv_records(p)
        sources.append({'resourceId':r['id'],'resourceName':r['name'],'publisherModified':r['last_modified'],**pin,'dataRows':stats['dataRows'],'widthMismatch':stats['widthMismatch'],'held':stats['held'],'supplierSpellings':stats['supplierSpellings']})
        for row in stats['records']:
            csv_cases.append({'resourceId':r['id'],**row})
    support,support_pin=source(d,SUPPORT,'data',byid[SUPPORT]['url'])
    doc=html.parse(str(support))
    doc_text=norm(' '.join(doc.xpath('//main//text()')))
    for needle in ('purely administrative changes','falsely implying that a change was made','individual call ups'):
        if needle not in doc_text: raise ValueError('unexpected publisher guide')
    legacy=byid[LEGACY_AGGREGATE]
    hist=[]
    awards=[]
    for key,count in [('pv',9),('cal',4)]:
        parent=PARENTS[key]
        for index in range(count):
            revision=f'{index:03}'
            url=f'{BASE}/en/tender-opportunities/contract-history/{SLUGS[key]}-{revision}'
            p,pin=source(d,f'{key}-{revision}','html',url)
            hist.append({**html_record(p,parent,revision,url),'source':pin})
        url=f'{BASE}/en/tender-opportunities/award-notice/{AWARD_SLUGS[key]}'
        p,pin=source(d,f'award-{key}','html',url)
        document=html.parse(str(p))
        e=unique(document,'//h1')
        canonical=unique(document,'//link[@rel="canonical"]').get('href')
        displayed_parent=value(document,field('field--name-field-award-contract-number','field--item'))
        if canonical!=url or displayed_parent!=parent:
            raise ValueError('award mismatch')
        awards.append({'baseContract':parent,'title':txt(e),'source':pin,'locator':'Award notice heading and Contract number'})
    grouped=defaultdict(list)
    for row in csv_cases:
        grouped[(row['baseContract'],row['amendment'])].append(row)
    target_crosswalk=[]
    for entry in hist:
        key=(entry['baseContract'],entry['amendment'])
        witness=grouped.get(key,[])
        if not witness:
            raise ValueError(f'no CSV witness under the same contract and revision key: {key}')
        def amt(s): return None if s is None else s.replace('CAD ','').replace(',','').replace(' ','')
        records=[]
        for w in witness:
            mismatches={
                label:{'page':entry[page_field],'csv':w[csv_field]} for label,page_field,csv_field in (
                    ('award','awardDate','awardDate'),('amendment','amendmentDate','amendmentDate'),('expiryVsContractEnd','expiryDate','ends'),
                ) if entry[page_field]!=w[csv_field]
            }
            for label in ('recordAmount','reportedTotal'):
                if amt(entry[label])!=w[label]:
                    mismatches[label]={'page':entry[label],'csv':w[label]}
            records.append({'resourceId':w['resourceId'],'rowOrdinal':w['rowOrdinal'],'differentReportedFields':mismatches})
        target_crosswalk.append({'baseContract':key[0],'amendment':key[1],'htmlNodeId':entry['recordNodeId'],'csvWitnesses':records})
    return {
      'catalogueUrl':f'https://open.canada.ca/data/en/dataset/{CATALOG}','catalogueSha256':digest(d/'catalog.json'),
      'licence':catalogue['license_title'],'licenceUrl':catalogue['license_url'],
      'scope':'CanadaBuys complete June 2023-onward contract history and 19 fiscal packages from January 2009 onward; the combined pre-June-2023 archive exceeds bounded download. No claim of whole federal spending or equivalence to the combined archival file.',
      'supportingSource':support_pin,
      'sources':sources,'legacyAggregateHold':{'resourceId':LEGACY_AGGREGATE,'url':legacy['url'],'reportedBytes':834467077,'method':'not screened as a combined package; separately screen all listed fiscal resources'},
      'matchedCsvObservations':len(csv_cases),'distinctCsvContractRevisionKeys':len(grouped),
      'distinctCsvContracts':len({key[0] for key in grouped}),
      'csvKeysPresentInMultiplePackages':sum(len({r['resourceId'] for r in witnesses})>1 for witnesses in grouped.values()),
      'contractHistoryPages':hist,'linkedAwardNotices':awards,'targetCrosswalk':target_crosswalk,
      'csvContractRevisions':[{'baseContract':k[0],'amendment':k[1],'witnesses':v} for k,v in sorted(grouped.items())],
      'limits':['No total across revisions or instruments. Per-record and aggregate contract fields stay separate. Zero does not establish zero spending.',
                'A standing-offer publication is not a call-up, delivery or payment. Reports do not prove any shipment, import, installed model, completion or current supplier role.',
                'No person, email address, contact field or street address is included.'],
    }
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('capture_dir',type=Path)
    ap.add_argument('--expect',type=Path)
    args=ap.parse_args()
    out=json.dumps(replay(args.capture_dir),ensure_ascii=False,indent=2)+'\n'
    if args.expect and args.expect.read_text()!=out:
        raise SystemExit('replay differs')
    if not args.expect: print(out,end='')
