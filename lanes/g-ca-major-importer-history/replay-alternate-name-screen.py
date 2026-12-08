import csv,json,re,sys,unicodedata
from collections import Counter
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
if len(sys.argv)!=3:
 raise SystemExit('Usage: python -B replay-alternate-name-screen.py EARLIER_ORIGINALS LATER_ORIGINALS')
lane=Path(__file__).resolve().parent
later=lane.parent/'g-ca-major-importer-evidence'
sys.path.insert(0,str(later))
from replay import decode_binary,KINDS
STRICT = re.compile(r'(?<![A-Z0-9])(?:ARTEION|DIAG[ -]?DEV|AGRO[ -]?BIO|GOSTA|STHEMO|GRADIPORE|BIO[ -]CYTEX|T[ -]COAG|AMERICAN BIOPRODUCTS|DSB HEMOSTASIS|HOLDING GROUP HEMATO|HEMOSONICS INTERNATIONAL|SYNAPSE BIOMEDICAL)(?![A-Z0-9])')
def norm(v):
 return unicodedata.normalize('NFKD',v.upper()).encode('ascii','ignore').decode()
def screen(iterator):
 header=list(next(iterator)); col=header.index('COMPANY-ENTREPRISE')
 seen=0; matches=Counter()
 for row in iterator:
  if len(row)<=col or not isinstance(row[col],str): continue
  seen+=1
  # Only names containing one of the bounded aliases can add distinct candidates.
  value=norm(row[col])
  for a in set(STRICT.findall(value)):
   matches[(a,row[col])]+=1
 return seen,[[*k,v] for k,v in sorted(matches.items())]
def csv_stream(path,encoding):
 with path.open(encoding=encoding,newline='') as stream:
  return screen(csv.reader(stream))
data=[(Path(sys.argv[1]).resolve(),lane/'pins.json'),(Path(sys.argv[2]).resolve(),later/'pins.json')]
results=[]
with TemporaryDirectory() as tmp:
 for folder,pinpath in data:
  allpins=json.loads(pinpath.read_text())
  inputs=[(folder/k,v) for k,v in allpins.items() if v.get('kind','majorimportersbyhs6') in KINDS]
  assert all(x.stat().st_size==v['bytes'] and sha256(x.read_bytes()).hexdigest()==v['sha256'] for x,v in inputs)
  binary=[x for x,v in inputs if x.suffix=='.xls']
  decoded={}
  # Serialize large 2024 binary workbook decodes to bound memory without
  # changing the reader, normalized records, or original hash checks.
  for i,original in enumerate(binary):
   isolated=Path(tmp)/str(i); isolated.mkdir()
   decoded[original],_=decode_binary([original],isolated)
  for x,v in inputs:
   if not v['bytes']:
    results.append([x.name,'unavailable',None,None]);continue
   if x.suffix=='.xlsx':
    import openpyxl
    with x.open('rb') as f:
     wb=openpyxl.load_workbook(f,data_only=True,read_only=True)
     assert len(wb.sheetnames)==1
     count,m=screen(iter(wb.active.values));wb.close()
   else:
    if x.suffix=='.xls': path=decoded[x]/(x.stem+'.csv')
    else:path=x
    try:count,m=csv_stream(path,'utf-8-sig')
    except UnicodeDecodeError:count,m=csv_stream(path,'cp1252')
   results.append([x.name,'parsed',count,m])
expected=json.loads((lane/'alternate-name-screen.json').read_text())
assert results==expected,'extended alias replay differs from the reviewed receipt'
print('files:',len(results),'parsed:',sum(s=='parsed' for _,s,_,_ in results),'names checked:',sum(n or 0 for _,_,n,_ in results))
t=Counter()
for _,_,_,m in results:
 for term,name,n in m or []: t[term,name]+=n
print(*[(x,n) for x,n in sorted(t.items())],sep='\n')
