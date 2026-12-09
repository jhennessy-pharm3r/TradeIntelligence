"""Verify one identical Asserachrom lot, without inferring new trade records."""
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ORIGINALS = {
    'fda-asserachrom.html': (41352, '3a5bd076e62a812d831f4e3ff35c072580e40259f58cf5507fabf3d13b7e2e12'),
    'ca-asserachrom.html': (31707, '8a4d9a78ee827c31732448e81ce872e4d764f9c4708eb26d41401d05465cc1f1'),
    'dk-asserachrom.html': (136639, '84bae72dfa743b524edab0e9e368b331ea79348d5f7a501c2ac0658e7c5ba8cd'),
    'dk-asserachrom.pdf': (237524, '09c9637e5b3713da6a2aa46442d05c2d5db9ef1c4fee9e881b3f404a4d67ebda'),
}


def need(ok, message):
    if not ok:
        raise ValueError(message)


def verify_original(path, length, digest):
    body = path.read_bytes()
    need(len(body) == length and hashlib.sha256(body).hexdigest() == digest, f'Requalify changed original {path.name}')


def normalized_html(path):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', ' ', path.read_text())).split())


def verify(folder):
    for filename, (length, digest) in ORIGINALS.items():
        verify_original(folder / filename, length, digest)
    us = normalized_html(folder / 'fda-asserachrom.html')
    ca = normalized_html(folder / 'ca-asserachrom.html')
    dk_index = normalized_html(folder / 'dk-asserachrom.html')
    dk = subprocess.check_output(['pdftotext', '-f', '1', '-l', '1', '-layout', str(folder/'dk-asserachrom.pdf'), '-'], text=True)
    full_udi = '(01)03607450006155(11)240531(17)260531(10)271288(241)00615'
    need(full_udi in us and full_udi in dk, 'U.S./Denmark full UDI comparison failed')
    need(all(x in ca for x in ('RA-81397','271288','00615','2025-12-15','2025-12-23')), 'Canadian lot or publication scope changed')
    need(all(x in dk_index for x in ('2025121247','RC-25-0052','271288')), 'Danish case locator changed')
    need('RC-25-0052' in dk, 'Danish PDF does not print the exact manufacturer ID')
    need('Z-1084-2026' in us and re.search(r'Recall Event ID\s+98163', us), 'FDA event locator changed')
    need(re.search(r'Quantity in Commerce\s+438 units', us), 'FDA aggregate units changed')
    dist = re.search(r'Distribution Worldwide - US Nationwide distribution in the states of (.+?) and the countries of (.+?)\. Total Product Life Cycle', us)
    need(dist is not None, 'FDA aggregate distribution statement missing')
    states, countries = ([v.strip() for v in part.split(',')] for part in dist.groups())
    need(len(states)==14 and len(countries)==12 and {'Canada','Denmark'}<=set(countries), 'Scope of FDA aggregate changed')
    cohort = json.loads((ROOT / 'lanes/c-g-fda-recall/recall-runtime.json').read_text())
    matches = [x for x in cohort['records'] if (x['eventId'], x['recallNumber'], x['cfresId'], x['fei']) == ('98163','Z-1084-2026','217753','2245451')]
    need(len(matches)==1, 'Pre-existing FDA event anchor is not unique')
    print('One exact lot, three authority records; matching U.S./Danish UDI and one FDA aggregate verified')


if __name__=='__main__':
    verify(Path(sys.argv[1]))
