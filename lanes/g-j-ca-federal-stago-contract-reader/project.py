#!/usr/bin/env python3
"""Build a minimal, source-keyed federal supporting-evidence projection."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import argparse

REVIEWED_SHA='7862da4f7223ae4cc1c1920d230836e85cc34363e99d9499425643e18839e97e'
HERE=Path(__file__).resolve().parent
ADDITIONAL_AWARDS='afffe4ec42fded9a3255f54e84609218e170e57cdd629fcf5aa51bbe56b65a57'
ADDITIONAL_HISTORY='ba36ab6fcc381fb4a75a24ec62aeedab69a24ef7fd2f112c6a9376a64512b054'
ALREADY_LIVE='W6369-17A013/001/PV'
CUSTOM_TITLES={
  'W6369-19A026/001/PV':'Standing offer for coagulation analyzer consumables',
  'W7702-206189/001/CAL':'Laboratory equipment and supplies repair',
}
PROJECTION_FIELDS=('procurement','solicitation','publicationDate','awardDate','amendmentDate','starts','ends',
                   'recordAmount','reportedTotal','currency','instrument','activity','status','supplier','buyer',
                   'contractingOrganization')
def pin_input(name,expected):
    data=(HERE/'inputs'/name).read_bytes()
    if hashlib.sha256(data).hexdigest()!=expected:
        raise ValueError(f'{name}: publisher witness digest changed')
    return json.loads(data)
def project(path):
    data=path.read_bytes()
    if hashlib.sha256(data).hexdigest()!=REVIEWED_SHA:
        raise ValueError('Federal audit input digest changed')
    r=json.loads(data)
    if r['matchedCsvObservations']!=34 or r['distinctCsvContractRevisionKeys']!=31 or r['distinctCsvContracts']!=9:
        raise ValueError('Federal source contract counts changed')
    documents={(x['baseContract'],x['amendment']):x for x in r['contractHistoryPages']}
    awards={x['baseContract']:x for x in r['linkedAwardNotices']}
    extra_awards=pin_input('additional-award-title-witnesses.json',ADDITIONAL_AWARDS)
    for x in extra_awards:
        if x['baseContract'] in awards:
            raise ValueError('Unexpected repeat award witness')
        awards[x['baseContract']]=x
    extra_history={(x['contract'],x['revision']):x for x in pin_input('newer-html-label-witnesses.json',ADDITIONAL_HISTORY)}
    source_ids={s['resourceId']:s for s in r['sources']}
    used=set()
    cases=defaultdict(list)
    for revision in r['csvContractRevisions']:
        key=revision['baseContract']
        rid=revision['amendment']
        if key==ALREADY_LIVE:
            continue
        sources=revision['witnesses']
        unique_sets={tuple(w[f] for f in PROJECTION_FIELDS) for w in sources}
        if len(unique_sets)!=1:
            raise ValueError('Divergent values must be exposed or separately held')
        fields={f:sources[0][f] for f in PROJECTION_FIELDS}
        subjects=sorted({w['title'] for w in sources if w['title'] and f'({key}~' not in w['title']})
        exact=documents.get((key,rid))
        if exact:
            fields['webRecord']={k:exact[k] for k in ('printedHeading','expiryDate','source','locators')}
        new_html=extra_history.get((key,rid))
        if new_html:
            if new_html['awardDate']!=fields['awardDate'] or new_html['amendmentDate']!=fields['amendmentDate']:
                raise ValueError('Mismatched cross-source dates')
            for att,source_att in [('recordAmount','recordAmount'),('reportedTotal','separateTotal')]:
                if new_html[source_att].replace('CAD ','').replace(',','')!=fields[att]:
                    raise ValueError('Mismatched cross-source amounts')
            fields['webRecord']={'printedHeading':new_html['heading'],'expiryDate':new_html['expiryDate'],
                                 'source':new_html['source'],'locators':{'record':'Contract history heading and displayed value'},
                                 'labelAsPrinted':new_html['labelAsPrinted']}
        locators=[{'source':w['resourceId'],'record':w['rowOrdinal']} for w in sources]
        used.update(x['source'] for x in locators)
        cases[key].append({'revision':rid,'sourceTitles':subjects,'fields':fields,'locators':locators})
    if len(cases)!=8 or sum(map(len,cases.values()))!=28:
        raise ValueError('Unique projected case/revision count mismatch')
    return {
       'auditSha256':REVIEWED_SHA,'licence':r['licence'],'licenceUrl':r['licenceUrl'],
       'officialCatalogue':r['catalogueUrl'],
       'separatelyAvailable':[{'id':ALREADY_LIVE,'role':'existing analyzer award reader'}],
       'scope':{'screenedFileRows':sum(x['dataRows'] for x in r['sources']),'sourceObservations':34,
                'uniqueContractRevisions':31,'contracts':9,'newCaseCards':8},
       'sources':{k:{f:source_ids[k][f] for f in ('resourceName','url','sha256','bytes')} for k in sorted(used)},
       'cases':[{'id':k,'label':CUSTOM_TITLES.get(k) or (awards.get(k) or {}).get('heading') or next((s for x in v for s in x['sourceTitles']),None) or k,
                 'awardNotice':awards.get(k),'revisions':v} for k,v in sorted(cases.items())],
    }
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    result=project(HERE.parent/'g-j-ca-federal-stago-contracts-20261211'/'receipt.json')
    content=json.dumps(result,ensure_ascii=False,indent=2)+'\n'
    if args.check:
        if (HERE/'runtime.json').read_text()!=content:
            raise SystemExit('federal runtime projection differs')
    else:
        print(content,end='')
