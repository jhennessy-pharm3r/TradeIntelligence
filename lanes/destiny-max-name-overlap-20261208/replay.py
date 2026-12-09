"""Verify two pinned FDA PDFs and name locators; never print test values."""
import hashlib,json,os,re,subprocess,sys,tempfile
from pathlib import Path
receipt=json.loads(Path(__file__).with_name('receipt.json').read_text())
root=Path(sys.argv[1])
for name,row in receipt['sources'].items():
    b=(root/(name+'.pdf')).read_bytes()
    assert len(b)==row['bytes'] and hashlib.sha256(b).hexdigest()==row['sha256']
review=root/'review.pdf'
pages=subprocess.check_output(['pdftotext','-layout',str(review),'-'],text=True,stderr=subprocess.DEVNULL).split('\f')
def normalize(s):
    return ' '.join(s.casefold().split())
with tempfile.TemporaryDirectory() as tmp:
    stem=Path(tmp)/'page'
    env=dict(os.environ,XDG_CACHE_HOME=tmp)
    subprocess.run(['pdftoppm','-f','5','-l','5','-r','170','-png','-singlefile',str(review),str(stem)],check=True,stderr=subprocess.DEVNULL,env=env)
    page5=normalize(subprocess.check_output(['tesseract',str(stem)+'.png','stdout','--psm','11'],text=True,stderr=subprocess.DEVNULL,env=env))
for row in receipt['rows']:
    p=row['page']; token=normalize(row['reviewName'])
    if p==5 and token=='trinichrom antithrombin iia':
        # The original glyph was visually checked. OCR can confuse I with l.
        assert re.search(r'trinichrom antithrombin i[il]a',page5),row['brId']
    else:
        assert token in (page5 if p==5 else normalize(pages[p-1])),row['brId']
    print(row['brId'],f'FDA PDF page {p}: explicit name matched')
