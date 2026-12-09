"""Recheck original public cover and evidence locators without exposing personal data."""
import hashlib,json,subprocess,sys,tempfile,unicodedata
from pathlib import Path
receipt=json.loads(Path(__file__).with_name('receipt.json').read_text())
root=Path(sys.argv[1])
def compact(v):
    return ' '.join(unicodedata.normalize('NFC',v).split()).casefold()
def verify(name,row):
    p=root/(name+'.pdf')
    b=p.read_bytes()
    assert len(b)==row['bytes'] and hashlib.sha256(b).hexdigest()==row['sha256'],name
    return subprocess.check_output(['pdftotext','-layout',str(p),'-'],text=True).split('\f')
for row in receipt['california']:
    pages=verify(row['id'],row)
    cover=compact(pages[0])
    for token in (row['id'],row['component'],'STA Workcell Max',receipt['manufacturer'],receipt['applicant'],'07/29/2024'):
        assert compact(token) in cover,(row['id'],token)
    assert 'cbsc 2022' in compact(pages[1]),row['id']
    print(row['id'],'selected cover and code cycle verified')
others={name:verify(name,row) for name,row in receipt['other'].items()}
interview=compact(others['fr-interview'][0])
assert '2 sta r max connectés à la sta-workcell max' in interview
scope=compact(' '.join(others['fr-cofrac'][17:19]))
assert 'star max 3 stago' in scope and '25/06/2025' in scope and 'workcell' not in scope
assert 'sta workcell max' in compact(others['global-catalogue'][9])
raw_br=compact(others['brazil-dec25'][9])
if '814576000331' not in raw_br:
    # The catalogue line is image-only. OCR the exact checked page locally.
    with tempfile.TemporaryDirectory() as tmp:
        page=Path(tmp)/'page'
        subprocess.run(['pdftoppm','-f','10','-l','10','-r','240','-png','-singlefile',str(root/'brazil-dec25.pdf'),str(page)],check=True,stderr=subprocess.DEVNULL)
        raw_br=compact(subprocess.check_output(['tesseract',str(page)+'.png','stdout','--psm','11'],text=True,stderr=subprocess.DEVNULL))
assert '814576000331' in raw_br
print('Four supporting documents verified; configuration, accreditation, catalogue and decision kept distinct.')
