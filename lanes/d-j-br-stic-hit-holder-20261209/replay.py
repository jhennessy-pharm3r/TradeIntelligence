"""Recheck two exact Anvisa export captures and both publisher PDF page rows."""
import csv, hashlib, json, re, subprocess, sys
from pathlib import Path

p = json.loads(Path(__file__).with_name('receipt.json').read_text())
reg = p['registry']
a, b, *pdfs = map(Path, sys.argv[1:])
assert len(pdfs) == len(p['catalogues'])
sha = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
norm = lambda s: re.sub(r'\s+', ' ', s.strip()).casefold().rstrip('.')
expected_process = re.sub(r'\D', '', p['process'])
for f in (a, b):
    assert f.stat().st_size == 27975388 and sha(f) == reg['sha256']
    with f.open(encoding='latin-1', newline='') as file:
        rd = csv.DictReader(file, delimiter=';')
        assert ('SITUACAO_REGISTRO' in rd.fieldnames) == reg['distinctStatusField']
        hit = [(i, row) for i, row in enumerate(rd, 2)
               if row['NUMERO_REGISTRO_CADASTRO'] == p['id'] or row['NUMERO_PROCESSO'] == expected_process]
    assert len(hit) == 1
    i, row = hit[0]
    assert i == reg['csvRecordWithHeaderAsOne'] and row['NUMERO_PROCESSO'] == expected_process
    assert row['CNPJ_DETENTOR_REGISTRO_CADASTRO'] == p['holderCnpj']
    assert norm(row['DETENTOR_REGISTRO_CADASTRO']) == norm(p['holder'])
    assert norm(row['NOME_FABRICANTE']) == norm(p['manufacturer']) and row['NOME_PAIS_FABRIC'] == 'ALEMANHA'
    assert row['NOME_COMERCIAL'] == p['nameAsShown']
    assert row['DT_PUB_REGISTRO_CADASTRO'] == '08/10/2018' and row['CLASSE_RISCO'] == p['classAsShown']
    assert row['DT_ATUALIZACAO_DADO'] == reg['embeddedRefreshAsShown']
for f, source in zip(pdfs, p['catalogues'], strict=True):
    assert sha(f) == source['sha256']
    page = str(source['pdfPage'])
    text = norm(subprocess.check_output(['pdftotext', '-f', page, '-l', page, '-layout', str(f), '-'], text=True))
    assert re.search(r'stic expert hit 5.{1,100}80102512121.{1,70}01058', text)
    assert re.search(r'stic expert hit 20.{1,120}01059 80102512121', text)
print('Two Anvisa captures; exactly one register row; both catalogue references in two distinct publisher PDFs.')
