import json,csv,sys,re,unicodedata,zipfile
from hashlib import sha256
from pathlib import Path
from collections import Counter
from tempfile import TemporaryDirectory
if len(sys.argv)!=2:
 raise SystemExit('Usage: python -B replay.py ORIGINALS')
lane=Path(__file__).resolve().parent
original=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(lane.parent/'g-ca-major-importer-evidence'))
from replay import decode_binary, FILED_NAMES,TOKENS

def extract(it,doc):
 p=next(it); keys=['COMPANY-ENTREPRISE','CITY-VILLE','PROVINCE_ENG','DATA_YEAR-ANNÉE_DES_DONNÉES']
 by='country' if doc['kind'].endswith('country') else 'city'
 if by=='country':keys+=['COUNTRY']
 assert all(p.count(k)==1 for k in keys),(doc['url'],p,keys)
 indexes={k:p.index(k) for k in keys}
 total=0; exact=[];candidates=Counter()
 seen=set()
 for rn,row in enumerate(it,2):
  if not any(x is not None and x!='' for x in row):continue
  total+=1
  v=lambda k:row[indexes[k]]
  name=v('COMPANY-ENTREPRISE')
  if not name or not TOKENS.search(unicodedata.normalize('NFKC',name).upper()):continue
  if name not in FILED_NAMES:candidates[name]+=1;continue
  assert float(v('DATA_YEAR-ANNÉE_DES_DONNÉES'))==doc['year']
  city,province=v('CITY-VILLE'),v('PROVINCE_ENG')
  assert city and province
  origin=v('COUNTRY') if by=='country' else None
  if by=='country':assert isinstance(origin,str) and origin.strip()
  key=(name,city,province,origin)
  assert key not in seen,(rn,key);seen.add(key)
  exact.append(dict(row=rn,company=name,city=city,province=province,reportedCountryGroup=origin))
 return dict(totalReportedRows=total, exact=exact,otherNameCandidates=dict(sorted(candidates.items())))
if __name__=='__main__':
 pins=json.loads((lane/'pins.json').read_text())
 assert len(pins)==26
 ready={};blocked=[]
 for f,doc in pins.items():
  a,b=doc['captures']
  assert doc['paired'] and a==b
  if a[0]!=200 or not a[1]:blocked.append(f);continue
  p=original/f
  assert p.parent==original
  assert p.stat().st_size==a[1] and sha256(p.read_bytes()).hexdigest()==a[2]
  ready[f]=p
 results=[]
 with TemporaryDirectory() as temp:
  xlsb=[]
  for f,p in ready.items():
   if p.suffix=='.xls' and zipfile.is_zipfile(p):
    with zipfile.ZipFile(p) as z:
     if 'xl/workbook.bin' in z.namelist():xlsb.append(p)
  decoded,_=decode_binary(xlsb,Path(temp)) if xlsb else (None,None)
  for f in sorted(pins):
   doc=pins[f]
   if f in blocked:
    results.append(dict(file=f,year=doc['year'],kind=doc['kind'],worksheet=None,result=None));continue
   p=ready[f]
   if p.suffix=='.csv' or p in xlsb:
    sheet=1 if p in xlsb else None
    path=decoded/(p.stem+'.csv') if sheet else p
    for encoding in ['utf-8-sig','cp1252']:
     try:
      with path.open(encoding=encoding,newline='') as fd:out=extract(csv.reader(fd),doc)
      break
     except UnicodeDecodeError:
      if encoding=='cp1252':raise
   elif p.suffix=='.xls':
    import xlrd
    assert p.read_bytes()[:8]==bytes.fromhex('d0cf11e0a1b11ae1')
    wb=xlrd.open_workbook(p,on_demand=True)
    assert wb.nsheets==1
    ws=wb.sheet_by_index(0)
    sheet=ws.name
    out=extract((ws.row_values(i) for i in range(ws.nrows)),doc)
    wb.release_resources()
   else:
    import openpyxl
    with p.open('rb') as fp:
     wb=openpyxl.load_workbook(fp,read_only=True,data_only=True)
     assert len(wb.sheetnames)==1
     sheet=wb.active.title
     out=extract(iter(wb.active.values),doc)
     wb.close()
   results.append(dict(file=f,year=doc['year'],kind=doc['kind'],worksheet=sheet,result=out))
 assert results==json.loads((lane/'receipt.json').read_text()),'independent normalized replay differs'
 print('Exact replay of all 26 publisher geography reports.')
