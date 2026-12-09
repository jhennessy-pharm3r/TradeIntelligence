from pathlib import Path
from zipfile import ZipFile
import csv,sqlite3,sys,re,io,json,hashlib
from datetime import datetime
root,check,frie,de1,de2=map(Path,sys.argv[1:6])
for f,sha in ((frie,'f164442826b06f6684a9c761835009c19934700565f7b7d3ed76afc624601882'),(de1,'78e4379f6c40328df50598fac44d20d261998fb9b37a64c3fabae14cf4557af2'),(de2,'b2ed8b5379c62762095695dfbbf2be8baec5d1ede8a1c192dd9b00d219537cec')):
 assert hashlib.sha256(f.read_bytes()).hexdigest()==sha
r=json.loads((root/'historical-screen.json').read_text())
history=json.loads(check.read_text())['history']
co=[i['fei'] for i in history['exactFeis']+history['candidateFeis']]
db=sqlite3.connect(':memory:')
db.execute('create table source(d text not null, c text not null, f text not null, n text not null, k text not null unique, vintage text not null)')
for pin in r['pins']:
 archive=root/(pin['period']+'.repeat.zip')
 assert hashlib.sha256(archive.read_bytes()).hexdigest()==pin['zipSha256']
 with ZipFile(archive) as z, z.open(pin['member']) as f:
  rd=csv.reader(io.TextIOWrapper(f,encoding='utf-8-sig',newline=''))
  index={k:i for i,k in enumerate(next(rd))}
  def rows():
   for line in rd:
    def get(k):return line[index[k]].strip()
    day=datetime.strptime(get('REFUSAL_DATE'),'%d-%b-%y').date().isoformat()
    key=hashlib.sha256('|'.join([get(k) for k in ('ENTRY_NUM','RFRNC_DOC_ID','LINE_NUM','LINE_SFX_ID')]+[day]).encode()).hexdigest()
    yield day,get('ISO_CNTRY_CODE'),get('MFG_FIRM_FEI_NUM'),get('LGL_NAME'),key,pin['period']
  db.executemany('insert into source values (?,?,?,?,?,?)',rows())
 group=pin['period']
 assert db.execute('select count(*),min(d),max(d) from source where vintage=?',(group,)).fetchone()==(pin['uniqueSourceLineKeys'],pin['firstRefusalDate'],pin['lastRefusalDate'])
 assert dict(db.execute('select substr(d,1,7),count(*) from source where vintage=? group by 1',(group,)))==pin['months']
 exact=db.execute('select count(*) from source where vintage=? and f in ('+','.join('?' for _ in co)+')',[group,*co]).fetchone()[0]
 assert exact==0
 print('Independent ZIP:',group,pin['uniqueSourceLineKeys'], 'matched manufacturer IDs:',exact)
legacy={}
for p in json.loads(frie.read_text())['periods']:
 for row in p['countries']:
  assert row['state'] in ('country_month_reconciled','report_no_results','report_no_results_country_month'),row['state']
  c={'FR':'FR','IE':'IE','FRANCE':'FR','IRELAND':'IE'}[row['country'].upper()]
  legacy[(c,p['period'])]=row['rows_scanned'] or 0
for f in [de1,de2]:
 for row in json.loads(f.read_text())['report_bins']:
  assert row['rows_checked']==row['summary_germany_rows']
  legacy[('DE',row['period'])]=row['rows_checked'] or 0
assert len(legacy)==360
new={(c,m):n for c,m,n in db.execute("select c,substr(d,1,7),count(*) from source where c in ('FR','IE','DE') group by 1,2")}
old_total=sum(legacy.values()); new_total=sum(new.get(k,0) for k in legacy)
delta=[{'country':c,'month':m,'legacy':n,'national':new.get((c,m),0)} for (c,m),n in sorted(legacy.items()) if n!=new.get((c,m),0)]
by_country={}
for cc in ('FR','IE','DE'):
 keys=[k for k in legacy if k[0]==cc]
 by_country[cc]={'countryMonths':len(keys),'matchedCounts':sum(legacy[k]==new.get(k,0) for k in keys),'earlierReportRows':sum(legacy[k] for k in keys),'newNationalRows':sum(new.get(k,0) for k in keys)}
result={'nationalDistinctRows':db.execute('select count(*) from source').fetchone()[0], 'exactFeiHits':0,'earlierReportComparison':{'scope':'FDA reported country fields, France/Ireland/Germany, country-month counts only (not row membership equivalence)','binsCompared':len(legacy),'binsMatching':len(legacy)-len(delta),'earlierLegacyRows':old_total,'nationalRowsForSameBins':new_total,'byCountry':by_country,'differingBins':delta}}
(root/'historical-independent.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in result['earlierReportComparison'].items() if k!='differingBins'},indent=2))
