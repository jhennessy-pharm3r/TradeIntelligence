"""Verify exact captured public research sources; no network and no patient data."""
import hashlib
import html
import json
import pathlib
import re
import subprocess
import sys

capture = pathlib.Path(sys.argv[1])
receipt = json.loads(pathlib.Path(__file__).with_name('receipt.json').read_text())
for name, original in receipt['originals'].items():
    path = capture / name
    assert path.stat().st_size == original['bytes'], name
    assert hashlib.sha256(path.read_bytes()).hexdigest() == original['sha256'], name

def normalized(text):
    return ' '.join(text.casefold().replace('–', '-').split())

def page(filename, n):
    return normalized(subprocess.check_output(
        ['pdftotext', '-raw', '-f', str(n), '-l', str(n), str(capture / filename), '-'],
        text=True))

def page_html(filename):
    return normalized(html.unescape(re.sub(r'<[^>]+>', ' ', (capture / filename).read_text())))

def verify(haystack, *needles):
    for needle in needles:
        assert normalized(needle) in haystack, needle

def trial(nct_id, n, start, primary_completion, sites):
    module = json.loads((capture / f'clinicaltrials-{nct_id}.json').read_text())['protocolSection']
    assert module['identificationModule']['nctId'] == nct_id
    assert module['designModule']['enrollmentInfo'] == {'count': n, 'type': 'ACTUAL'}
    state = module['statusModule']
    assert state['overallStatus'] == 'COMPLETED'
    for key, date in [('startDateStruct', start), ('primaryCompletionDateStruct', primary_completion)]:
        assert state[key] == {'date': date, 'type': 'ACTUAL'}
    assert {x['facility'] for x in module['contactsLocationsModule']['locations']} == set(sites)
    return module

ch = trial('NCT04210830', 35, '2018-11-01', '2019-10-03', ['Klinik Im Park'])
assert ch['statusModule']['studyFirstPostDateStruct']['date'] == '2019-12-26'
verify(page_html('publisher.html'), 'NCT04210830', 'December 15, 2018', 'October 30, 2019', 'Creative Commons Attribution 4.0')
verify(page('publisher.pdf', 2), 'Klinik Im Park, Zurich', '2018-01799')
verify(page('publisher.pdf', 4), 'Thirty-eight patients', 'withdrawn informed', '72 data pairs')
verify(page('publisher.pdf', 11), 'provided by HemoSonics at no charge', 'one study nurse was partly funded')

us = trial('NCT03152461', 302, '2017-05-23', '2018-02-09',
           ['University of Maryland Medical Center', 'Duke University School of Medicine',
            'Medical University of South Carolina', 'University of Virginia'])
assert us['sponsorCollaboratorsModule']['leadSponsor']['name'] == 'HemoSonics LLC'
verify(page('fda-DEN180017.pdf', 17), 'NCT03152461', 'University of Virginia School of Medicine',
       'Duke University Medical Center', 'Medical University of South Carolina',
       'University of Maryland School of Medicine', '302 consented subjects',
       '25 did not complete the study', '277 subjects')
verify(page_html('us-publisher-4659.html'), 'NCT03152461', 'Two hundred seventy-seven adult subjects')
print('Verified six source files, two study IDs, exact named sites, separate patient sets and published funding.')
