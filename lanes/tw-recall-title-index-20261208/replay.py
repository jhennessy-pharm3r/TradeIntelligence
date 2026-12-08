"""Verify cached public index and the sampled originals, without making requests."""
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
import sys

ROOT,PROJECTION=map(Path,sys.argv[1:3])
receipt=json.loads(Path(__file__).with_name('receipt.json').read_text())
pattern=re.compile('史塔克|捷太克|思塔克|Stago|Asserachrom|Diagnostica|STA[ -](?:Liatest|Owren)',re.I)

class Index(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items=[];self.row=None;self.anchor=None
    def handle_starttag(self,tag,attrs):
        if tag=='tr':
            self.flush_row()
            self.row=[[],[]]
        if tag=='a' and self.row:
            url=dict(attrs).get('href','')
            m=re.search(r'[?&]id=(\d+)(?:&|$)',url) if url.startswith('siteListContent.aspx?') else None
            if m:self.anchor=[m.group(1),[]]
    def handle_data(self,data):
        if self.row:self.row[0].append(data)
        if self.anchor:self.anchor[1].append(data)
    def handle_endtag(self,tag):
        if tag=='a' and self.anchor:
            self.row[1].append((self.anchor[0],' '.join(''.join(self.anchor[1]).split())))
            self.anchor=None
        if tag in ('tr','tbody','table'):self.flush_row()
    def flush_row(self):
        if not self.row:return
        d=re.search(r'\b\d{4}-\d\d-\d\d\b',' '.join(self.row[0]))
        self.items.extend((i,t,d.group(0) if d else None) for i,t in self.row[1])
        self.row=None;self.anchor=None

all_rows=[]
for p in receipt['page_hashes']:
    b=(ROOT/'pages'/f"{p['page']:03d}.html").read_bytes()
    assert sha256(b).hexdigest()==p['sha256']
    page=Index();page.feed(b.decode('utf-8','replace'));assert len(page.items)==p['row_count']
    all_rows.extend((p['page'],*row) for row in page.items)
assert len(all_rows)==len({x[1] for x in all_rows})==2414
dates=[x[3] for x in all_rows if x[3]]
assert [min(dates),max(dates)]==receipt['visible_date_range']
candidates=[x for x in all_rows if pattern.search(x[2])]
assert candidates==[(x['page'],x['notice'],x['title'],x['published']) for x in receipt['title_dispositions']]
for notice,pin in receipt['negative_control_source_hashes'].items():
    b=(ROOT/'exclusions'/f'{notice}.html').read_bytes()
    assert sha256(b).hexdigest()==pin and b'Stockert Heater-Cooler System' in b
o=receipt['new_original'];f=ROOT/'vwf-ag-2013'/'original.pdf';b=f.read_bytes()
assert len(b)==o['bytes'] and sha256(b).hexdigest()==o['sha256']
assert b==(ROOT/'vwf-ag-2013'/'repeat'/'original.pdf').read_bytes()
text=' '.join(subprocess.check_output(['pdftotext','-layout','-f','1','-l','1',str(f),'-'],text=True).split())
for value in ('DIAGNOSTICA STAGO','021533','00518','EVOLUTION','在客戶端只有一組'):
    assert value in text,value
blob=PROJECTION.read_bytes()
assert sha256(blob).hexdigest()==o['snapshot_sha256']
r=json.loads(blob)
assert [x['ordinal'] for x in r['registry'] if x['licence']==o['licence']]==o['registry_rows']
assert [(x['ordinal'],x['basicDi']) for x in r['products'] if x['licence']==o['licence'] and x['model']==o['ref']]==[(o['tudid_later_projected_row'],o['tudid_later_basic_di'])]
print('2,414 distinct notices over 242 pages; six Stago title matches and two Sorin exclusions verified.')
