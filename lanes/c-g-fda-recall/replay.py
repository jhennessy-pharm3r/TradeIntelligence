"""Replay a bounded exact-FEI cohort of official FDA device recall records."""
import argparse
from collections import Counter
from datetime import date, datetime
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode
from urllib.request import urlopen

FEI = '2245451'
NAME = 'Diagnostica Stago, Inc.'
START, END = '2025-01-01', '2025-12-31'
LIMIT = 100
URL = 'https://api.fda.gov/device/recall.json?'+urlencode({
    'search':f'firm_fei_number:"{FEI}" AND event_date_initiated:[{START} TO {END}]',
    'limit':str(LIMIT), 'sort':'event_date_initiated:asc',
})
API_SHA = 'feb560019dd3bcc99ae92e057f1d98f166e4a42b7252c4d35c3676e942d874f6'
CDRH = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id='
CONTROLS = {
    '215095':'9ba9478aada48b78dcd1f5a2c6b96f347eb2e78525a147c5047d93f888ae17ac',
    '217753':'073e23aa4bcb34a8365aac21de0bf5feae4ec4b98a6fcb8c45211b2ec50678f6',
}
UPSTREAM = 'd9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf'
UPSTREAM_PATH = 'data/stago/published/recall.json'
UPSTREAM_SHA = '6e8f69be0cb8f6039528c12458260d562b77b93c06163e7df21a30bd451e76de'
KEYS = ('firm_fei_number','recalling_firm','product_res_number','res_event_number','event_date_initiated','event_date_posted')


def check(ok, why):
    if not ok:
        raise ValueError(why)


def digest(blob):
    return sha256(blob).hexdigest()


def project(payload):
    meta, data = payload['meta'], payload['results']
    bounds = meta['results']
    check(bounds == {'skip':0,'limit':LIMIT,'total':len(data)} and 0<len(data)<LIMIT,
          'Page is empty or does not represent the entire bounded API response')
    rows = []
    for index, item in enumerate(data):
        check(item['firm_fei_number']==FEI and item['recalling_firm']==NAME, 'Unreviewed direct firm FEI/name')
        began, posted = [date.fromisoformat(item[k]).isoformat() for k in KEYS[-2:]]
        check(START<=began<=END and posted>=began, 'Unreviewed date scope')
        check(re.fullmatch(r'Z-[0-9]+-[0-9]{4}',item['product_res_number']) and
              re.fullmatch('[0-9]+',item['res_event_number']) and re.fullmatch('[0-9]+',item['cfres_id']),
              'Unreviewed official identifier')
        rows.append(dict({k:item[k] for k in KEYS}, cfres_id=item['cfres_id'], api_result_index=index))
    for key in ('product_res_number','cfres_id'):
        check(len({x[key] for x in rows})==len(rows), 'Duplicate product record identity: '+key)
    return rows


def compare(original_rows, discovery_blob):
    check(digest(discovery_blob)==UPSTREAM_SHA,'Changed pinned discovery input')
    all_candidates=json.loads(discovery_blob)['records']
    selected=[r['record'] for r in all_candidates if r['record'].get('firm_fei_number')==FEI and
              START<=r['record'].get('event_date_initiated','')<=END]
    six=lambda r: tuple(r[k] for k in KEYS)
    check(Counter(map(six,original_rows))==Counter(map(six,selected)), 'FDA and reviewed keys/dates disagree')
    return dict(commit=UPSTREAM,path=UPSTREAM_PATH,sha256=UPSTREAM_SHA,
                total_inventory_rows=len(all_candidates),candidate_rows_in_scope=len(selected),
                compared_fields=list(KEYS),exact_rows_agree=len(selected),role='discovery and scoped reconciliation only')


class Cells(HTMLParser):
    """Read direct FDA table fields. Other HTML is not published."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tag=None
        self.buf=[]
        self.key=''
        self.values={}
    def handle_starttag(self, tag, attrs):
        if tag in ('th','td'):
            if self.tag:
                self.handle_endtag(self.tag)
            self.tag=tag
            self.buf=[]
        elif tag=='br' and self.tag:
            self.buf.append('\n')
    def handle_data(self, value):
        if self.tag:
            self.buf.append(value)
    def handle_endtag(self, tag):
        if tag=='tr' and self.tag:
            self.handle_endtag(self.tag)
        if self.tag!=tag or self.tag is None:
            return
        txt=''.join(self.buf).strip()
        if tag=='th':
            self.key=' '.join(txt.split())
        if tag=='td' and self.key:
            self.values[self.key]=txt
            self.key=''
        self.tag=None


def verify_control(key, blob, row):
    check(digest(blob)==CONTROLS[key], 'Changed FDA CDRH capture: '+key)
    p=Cells()
    p.feed(blob.decode('utf-8'))
    c=p.values
    for label,field in [('FEI Number','firm_fei_number'),('Recall Number','product_res_number'),
                        ('Recall Event ID','res_event_number')]:
        check(c[label].strip()==row[field], 'Direct FDA record/key mismatch: '+label)
    for label,field in [('Date Initiated by Firm','event_date_initiated'),('Date Posted','event_date_posted')]:
        check(datetime.strptime(c[label],'%B %d, %Y').date().isoformat()==row[field], 'Direct FDA date mismatch: '+label)
    check(c['Recalling Firm/ Manufacturer'].splitlines()[0]==row['recalling_firm'],'Direct FDA firm mismatch')
    return dict(cfres_id=key,url=CDRH+key,bytes=len(blob),sha256=digest(blob),table_scope='identity and dates only')


def extract(api, discovery, controls):
    check(digest(api)==API_SHA, 'Changed original FDA API response vintage')
    parsed=json.loads(api)
    rows=project(parsed)
    by_key={r['cfres_id']:r for r in rows}
    event_counts=Counter(r['res_event_number'] for r in rows)
    return dict(
        cohort=dict(recalling_firm_fei=FEI,firm_initiated_from=START,firm_initiated_through=END),
        official_api=dict(url=URL,bytes=len(api),sha256=digest(api),last_updated=parsed['meta']['last_updated'],
                          total_results=parsed['meta']['results']['total']),
        upstream_discovery=compare(rows,discovery),
        direct_fda_controls=[verify_control(k,controls[k],by_key[k]) for k in CONTROLS],
        product_recall_record_count=len(rows),distinct_source_event_ids=len(event_counts),
        product_records_per_source_event_id=dict(sorted(event_counts.items())),rows=rows)


def acquire(url):
    with urlopen(url,timeout=30) as response:
        data=response.read(500_001)
    check(len(data)<=500_000,'Source exceeds bounded download size')
    return data


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--upstream',required=True)
    input=p.add_mutually_exclusive_group(required=True)
    input.add_argument('--originals',type=Path)
    input.add_argument('--fetch-official',action='store_true')
    args=p.parse_args()
    seed=subprocess.check_output(['git','-C',args.upstream,'show',UPSTREAM+':'+UPSTREAM_PATH])
    api=(args.originals/'recall-api.json').read_bytes() if args.originals else acquire(URL)
    controls={k:(args.originals/(k+'.html')).read_bytes() if args.originals else acquire(CDRH+k) for k in CONTROLS}
    verified=extract(api,seed,controls)
    receipt=json.loads(Path(__file__).with_name('recall-receipt.json').read_text())
    check(verified==receipt['projection'],'Replayed bounded positive projection differs')
    print(json.dumps({k:v for k,v in verified.items() if k!='rows'},indent=2))


if __name__=='__main__':
    main()
