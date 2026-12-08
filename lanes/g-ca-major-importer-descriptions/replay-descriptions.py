import csv,io,json,sys
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
if len(sys.argv)!=2:
 raise SystemExit('Usage: python -B replay-descriptions.py ORIGINAL_DESCRIPTION_FILES')
lane=Path(__file__).resolve().parent
sys.path.insert(0,str(lane.parent/'g-ca-major-importer-evidence'))
from replay import decode_binary,code_text
from openpyxl import load_workbook
root=Path(sys.argv[1]).resolve()
pinned=json.loads((lane/'pins.json').read_bytes())
loaded=[json.loads((lane.parent/k/'receipt.json').read_bytes()) for k in ('g-ca-major-importer-history','g-ca-major-importer-evidence')]
wanted=defaultdict(set)
for dataset in loaded:
 for c in dataset['cohorts']:
  width=10 if c['grain']=='HS10' else 6
  sheets=c.get('worksheets') or ([c['facts']] if c.get('facts') else [])
  for sheet in sheets:
   for row in sheet['matches']:wanted[c['year'],width].add(row['code'])

def extract(rows,year,width):
 header=tuple(next(rows)); expected=(f'HS{width}-SH{width}','DESCRIPTION_ENG','DESCRIPTION_FRA')
 assert header[:3]==expected and len([c for c in header[3:] if c is not None and str(c).strip()])==0,(year,width,header)
 kept={}
 rows_scanned=0
 for n,row in enumerate(rows,2):
  code,en,fr=row[:3]
  if code in ('',None):continue
  rows_scanned+=1
  formatted=code_text(code,width)
  if formatted not in wanted[year,width]:continue
  assert formatted not in kept,(year,width,formatted)
  assert isinstance(en,str) and en.strip()
  kept[formatted]=dict(code=formatted,filedEnglishDescription=en,originalRow=n)
 return kept,rows_scanned

out=[]
with TemporaryDirectory() as t:
 for i,(name,pin) in enumerate(sorted(pinned.items())):
  year=pin['year'];width=10 if pin['kind']=='hs10description' else 6
  assert pin['paired'] and tuple(pin['captures'][0])==tuple(pin['captures'][1])
  status,num,digest=pin['captures'][0]
  f=root/name
  assert f.parent==root
  if status!=200 or not num:
   out.append(dict(year=year,width=width,file=name,resource=pin['resource'],worksheet=None,publisherRows=None,labels=[],availability='publisher-file-unavailable',unmatched=sorted(wanted[year,width])))
   continue
  b=f.read_bytes()
  assert len(b)==num and sha256(b).hexdigest()==digest
  suffix=f.suffix
  sheet=None
  if suffix=='.xlsx':
   wb=load_workbook(io.BytesIO(b),read_only=True,data_only=True);assert len(wb.sheetnames)==1
   sheet=wb.active.title; found,n=extract(iter(wb.active.values),year,width);wb.close()
  else:
   if suffix=='.xls':
    isolated=Path(t)/str(i); isolated.mkdir()
    path,=decode_binary([f],isolated)[0].glob('*.csv')
    b=path.read_bytes();sheet=1
   else: assert suffix=='.csv'
   try:body=b.decode('utf-8-sig')
   except UnicodeDecodeError:body=b.decode('cp1252')
   found,n=extract(csv.reader(io.StringIO(body,newline='')),year,width)
  out.append(dict(year=year,width=width,file=name,resource=pin['resource'],worksheet=sheet,publisherRows=n,labels=[found[k] for k in sorted(found)],
     availability='parsed',unmatched=sorted(wanted[year,width]-found.keys())))
assert len(out)==26
assert out==json.loads((lane/'receipt.json').read_bytes()),'description receipt does not reproduce'
print('wanted',sum(map(len,wanted.values())),'matched',sum(len(x['labels']) for x in out), 'parsed',sum(x['availability']=='parsed' for x in out))
print([(x['year'],x['width'],x['unmatched'],x['availability']) for x in out if x['unmatched']])
