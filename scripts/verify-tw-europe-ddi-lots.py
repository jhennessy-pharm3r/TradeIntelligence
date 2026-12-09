"""Replay the exact manufacturer lot lists against the preserved Taiwan receipt."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PIN = {
    'ch-ddi.pdf': (428840, '3c0b1ed63dd96c2d1e647745c241785cdab4c4bed2c744f0a66cb20774b5f447'),
    'dk-ddi.pdf': (413137, '47ea62ed77849abaf845bd0aa33d1f31b3b7a8500ec44d01955b06fb6912a62e'),
    'br-ddi-official-letter.pdf': (943714, 'efcdd30b3b65435f3085051ede8855224727ecaf242818787943f09bb04230ed'),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def extract(path, size, sha):
    body = path.read_bytes()
    require(len(body) == size and hashlib.sha256(body).hexdigest() == sha, f'Requalify {path.name}: original changed')
    page = subprocess.check_output(['pdftotext', '-f', '3', '-l', '3', '-layout', str(path), '-'], text=True)
    if path.name != 'br-ddi-official-letter.pdf':
        require('RC-25-0050' in page, f'No exact field safety notice key on page 3: {path.name}')
    rows = re.findall(r'\(01\)(\d{14})\(11\)(\d{6})\(17\)(\d{6})\(10\)(\d{6})\(241\)(\d{5})', page)
    require(len(rows) == len(set(rows)) == 9, f'Unexpected UDI count: {path.name}')
    return set(rows)


def verify(originals):
    swiss, danish, brazil = [extract(originals / name, *pin) for name, pin in PIN.items()]
    require(swiss == danish == brazil, 'Exact appendix tuples disagree')
    taiwan = json.loads((ROOT / 'lanes/tw-ddi-plus-import-notices-20261208/receipt.json').read_text())
    projection = json.loads((ROOT / 'src/tw-europe-ddi-comparison.json').read_text())
    require(all(di == taiwan['udi_di'] == projection['udiDi'] and ref == taiwan['product_ref'] == projection['ref'] for di, _, _, _, ref in swiss), 'Product scopes disagree')
    new, = [n for n in taiwan['sources'] if n.get('notice') == projection['taiwanNotice'] == '50785']
    old, = [n for n in taiwan['sources'] if n.get('notice') == '49657']
    require(not set(old['lots']).intersection(lot for _, _, _, lot, _ in swiss), 'Old notice unexpectedly overlapped')
    expected = [{'lot': lot, 'production': start, 'expiry': end, 'listedInTaiwan2026': lot in new['lots']} for _, start, end, lot, _ in sorted(swiss, key=lambda row: row[3])]
    require(expected == projection['lots'], 'Published tuples differ from exact originals')
    require({r['lot'] for r in expected if r['listedInTaiwan2026']} == set(new['lots']), 'Taiwan pair does not match exactly')
    local = originals / 'br-ddi-official-list.pdf'
    body = local.read_bytes()
    require(len(body) == 244286 and hashlib.sha256(body).hexdigest() == '23d63f70806ece64ef2445990c70ca4980d3ee73d5ae9fda826cb48a13547b12', 'Requalify Brazil affected-product attachment: original changed')
    local_pages = subprocess.check_output(['pdftotext', '-layout', str(local), '-'], text=True).split('\f')
    counts = {}
    for page in (p for p in local_pages if p.strip()):
        lots = re.findall(r'\b\d{6}\b', page)
        require(page.count(projection['brazil']['registration']) == len(re.findall(r'\b00662\b', page)) == len(lots), 'Local attachment columns disagree')
        for lot in lots:
            counts[lot] = counts.get(lot, 0) + 1
    require(counts == {'272627': 59, '272742': 16, '273170': 23}, 'Brazil list entries changed')
    require(sorted(counts) == projection['brazil']['attachmentLots'], 'Brazil attachment lot IDs differ in projection')
    require(projection['brazil']['sharedTaiwanLots'] == sorted(set(counts).intersection(new['lots'])) == ['272742'], 'Brazil–Taiwan scope changed')
    print('Verified nine manufacturer tuples, two Taiwan matches and one overlap with the three-lot Brazil attachment')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
