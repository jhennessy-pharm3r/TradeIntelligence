"""Verify device Enforcement Report companion metadata without promoting a facility FEI."""
import argparse
from collections import Counter
from datetime import date, datetime
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode
from urllib.request import urlopen

API='https://api.fda.gov/device/enforcement.json'
LIMIT=25
HASHES={
 'Z-0205-2026':'ab16d92ae9f3b8fae9b7aa87e2d378bf865cdfc2bc619c729d56be608da86f76',
 'Z-1084-2026':'5c00d89d7b4f89b8c72bd77954314f326d2fd04d238b738a3b1c2dba044c8cdb',
 'Z-1993-2025':'8c5fb68a2cb46fb3d02d2eaad9bd8c2b24134230f38643cc49de9380010c8762',
 'Z-2473-2025':'24203bdf31c5a955e6973a27b75065a3ee82fe391f0e49a092f945ac5c9f1745',
 'Z-2474-2025':'77be5df1a9dd66ded62b342b588db1305809861f0be083c0fbfc3477ac64953d',
 'Z-2475-2025':'414b82c3926e555f65ba3eb7bbbab79c9fd4d50c549522c5222eae3be57b3305',
 'Z-2476-2025':'4d3a0cfaabbe0af400c9214a5c4e87ed31f41dec13e81b837a685a03c4d26ef4',
}
RECALL=Path('lanes/c-g-fda-recall/recall-receipt.json')
RECALL_SHA='90ecbfe42d068bfe0ef58a3ef923270e2e6a4872ee2261667780d98ab05e9944'
UPSTREAM='d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf'
UPSTREAM_PATH='data/stago/published/enforcement.json'
UPSTREAM_SHA='f7ab1325e8f7d48ae9475b75f0ba8f71deffb888e55ae8abe71c07f03031b174'
SHARED=('recall_number','event_id','recalling_firm','recall_initiation_date','report_date','product_type')


def check(ok,msg):
    if not ok:
        raise ValueError(msg)


def sha(b):
    return sha256(b).hexdigest()


def url(key):
    return API+'?'+urlencode(dict(search=f'recall_number:"{key}"',limit=str(LIMIT)))


def normalized(value):
    day=datetime.strptime(value,'%Y%m%d').date()
    check(day.strftime('%Y%m%d')==value,'Unexpected source date')
    return day.isoformat()


def reconcile(key, payload, counterpart):
    meta, results=payload['meta'],payload['results']
    check(meta['results']==dict(skip=0,limit=LIMIT,total=1) and len(results)==1,'Not exactly one complete result')
    row=results[0]
    check(key==row['recall_number']==counterpart['product_res_number'] and
          row['event_id']==counterpart['res_event_number'] and row['recalling_firm']==counterpart['recalling_firm'],
          'Official number, event or recalling firm disagreement')
    check(row['product_type']=='Devices','Unexpected FDA record type')
    check(not row.get('firm_fei_number') and not row.get('fei_number') and
          not (row.get('openfda') or {}).get('fei_number'),'Unreviewed FEI evidence in changed source')
    init, report, center=[normalized(row[k]) for k in ('recall_initiation_date','report_date','center_classification_date')]
    posted=date.fromisoformat(counterpart['event_date_posted']).isoformat()
    check(init==counterpart['event_date_initiated'] and init<=center<=report and init<=posted,
          'Official initiation mismatch or source dates inconsistent')
    return dict(recall_number=key,event_id=row['event_id'],recalling_firm_as_reported=row['recalling_firm'],
                recall_initiation_date=init,center_classification_date_as_reported=center,enforcement_report_issued=report,
                enforcement_result_index=0,companion_cdrh_record_id=counterpart['cfres_id'],
                companion_fda_posted=posted,association='same official product recall number; not an additional event')


def compare(payloads, recall_original, upstream_original):
    check(sha(recall_original)==RECALL_SHA,'Changed evidence counterpart')
    check(sha(upstream_original)==UPSTREAM_SHA,'Changed discovery inventory')
    recall=json.loads(recall_original)['projection']['rows']
    keys=[r['product_res_number'] for r in recall]
    check(len(keys)==len(set(keys))==len(HASHES) and set(keys)==set(HASHES),'Unexpected recall counterpart keys')
    counterpart={r['product_res_number']:r for r in recall}
    discovered=json.loads(upstream_original)['records']
    scoped=[x['record'] for x in discovered if x['record'].get('recall_number') in HASHES]
    check(len(scoped)==len(HASHES),'Discovery cohort mismatch')
    official, sources, rows=[],[],[]
    for key, digest in HASHES.items():
        blob=payloads[key]
        check(sha(blob)==digest,'New source vintage for '+key)
        payload=json.loads(blob)
        rows.append(reconcile(key,payload,counterpart[key]))
        official.append(payload['results'][0])
        sources.append(dict(recall_number=key,url=url(key),bytes=len(blob),sha256=digest,
                            last_updated=payload['meta']['last_updated'],result_count=1))
    sig=lambda r:tuple(r[k] for k in SHARED)
    check(Counter(map(sig,official))==Counter(map(sig,scoped)),'Changed reported source vs pinned discovery')
    return dict(
        source_queries=sources, counterpart_receipt=dict(path=RECALL.as_posix(),sha256=RECALL_SHA),
        legacy=dict(commit=UPSTREAM,path=UPSTREAM_PATH,sha256=UPSTREAM_SHA,inventory_records=len(discovered),
                    compared_records=len(scoped),compared_fields=list(SHARED)),
        official_report_records=len(rows),same_product_recall_keys=len(rows),
        distinct_existing_source_event_ids=len({r['event_id'] for r in rows}),
        reported_fei_records=0,additional_recall_events_admitted=0,records=rows
    )


def fetch(key):
    with urlopen(url(key),timeout=30) as s:
        b=s.read(200_001)
    check(len(b)<=200_000,'Source exceeds bounded acquisition cap')
    return b


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--upstream',required=True)
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--fetch-official',action='store_true')
    g.add_argument('--originals',type=Path)
    a=p.parse_args()
    repo=Path(__file__).resolve().parents[2]
    previous=(repo/RECALL).read_bytes()
    upstream=subprocess.check_output(['git','-C',a.upstream,'show',UPSTREAM+':'+UPSTREAM_PATH])
    data={k:(a.originals/(k+'.json')).read_bytes() if a.originals else fetch(k) for k in HASHES}
    verified=compare(data,previous,upstream)
    proof=json.loads(Path(__file__).with_name('enforcement-report-receipt.json').read_text())
    check(proof['projection']==verified,'Checked exact report companion projection changed')
    print(json.dumps({k:v for k,v in verified.items() if k!='records'},indent=2))


if __name__=='__main__':
    main()
