"""Read parsed source receipts; don't equate a legacy notice with a later award."""
from collections import Counter
import json
from pathlib import Path
import sys
from scan import norm


def summarize(j,x):
    legacy_awards=[r for r in x['findings'] if r['kind']=='notice-award']
    legacy_finals=[r for r in x['findings'] if r['kind']=='final-contract']
    legacy_holds=[r for r in x['findings'] if r['kind']=='held-supplier-mention']
    key=lambda row:(row['fields'].get('numeroseao'),row['fields'].get('numero'),
                    norm((row['fields'].get('supplier') or {}).get('nomorganisation') or row['fields'].get('nomcontractant')))
    award_notices={key(row) for row in legacy_awards}
    final_notices={key(row) for row in legacy_finals}
    json_notices=set()
    for group in j['awards']:
        prefix='ocds-ec9k95-'
        if not group['ocid'].startswith(prefix):continue
        notice=group['ocid'][len(prefix):]
        for obs in group['observations']:
            for seller in obs['award']['stagoSupplierNames']:
                if obs['meta']['tenderId']:
                    json_notices.add((notice,obs['meta']['tenderId'],norm(seller)))
    overlaps=sorted(json_notices.intersection(award_notices|final_notices))
    return {
        'json':{'validPackages':len(j['sources']),'releaseRows':j['releaseRows'],
                'quarantinedPackages':len(j['quarantines']),'awardObservations':j['rawAwardSightings'],
                'distinctNoticeAwardPairs':j['distinctOcidAwardPairs'],'otherMentions':len(j['otherMentionsNotAwardedToStago']),
                'heldSellerNames':len(j['heldSupplierSpellings'])},
        'legacyXml':{'archives':len(x['sources']),'noticeAndFinalRowsScanned':x['rows'],
                     'noticeAwardObservations':len(legacy_awards),'finalContractObservations':len(legacy_finals),
                     'distinctNoticeSellerKeysWithAward':len(award_notices),
                     'distinctNoticeSellerKeysWithFinalRecord':len(final_notices),
                     'distinctNoticeSellerKeysEither':len(award_notices|final_notices),'heldMentionRows':len(legacy_holds)},
        'sameNoticeAndTenderAndSellerAcrossFormats':[[n,t,s] for n,t,s in overlaps],
        'runtimeAdmissions':0,
    }

if __name__=='__main__':
    print(json.dumps(summarize(json.loads(Path(sys.argv[1]).read_text()),json.loads(Path(sys.argv[2]).read_text())),ensure_ascii=False,indent=2))

EXAMPLE_AWARDS={'447526','483367','592494','20098646','20145749'}

def select_examples(j,x):
    return {
        'jsonAwardExamples':[g for g in j['awards'] if g['awardId'] in EXAMPLE_AWARDS],
        'legacyOptilabExample':[o for o in x['findings'] if o['kind']=='notice-award' and o['fields'].get('numeroseao')=='1433204'],
    }
