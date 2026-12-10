"""Exact projected FDA 510(k) metadata from public page captures. All contact and procedure content excluded."""
import hashlib,html,json,pathlib,re,sys
from datetime import datetime
root=pathlib.Path(sys.argv[1])
cohort=pathlib.Path(sys.argv[2])
def sum_bytes(b):return hashlib.sha256(b).hexdigest()
ref=json.loads(cohort.read_bytes())
expected=ref['decisions']
assert len(expected)==len({x['kNumber'] for x in expected})==23
labels={
 '510(k) Number':'kNumber','Device Name':'deviceName','Applicant':'applicant','Decision Date':'decisionDate',
 'Decision':'decisionCode','Type':'submissionType','Classification Product Code':'productCode',
}
def clean(x):return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',x)).split())
def select(d):
 ans={}
 for left,right in re.findall(r'<th\b[^>]*>(.*?)</th>\s*<td\b[^>]*>(.*?)</td>',d,re.I|re.S):
  k=labels.get(clean(left))
  if k is None:continue
  if k in ans:raise ValueError('duplicate selected field')
  ans[k]=clean(right)
 if set(ans)!=set(labels.values()):raise ValueError('missing selected field')
 if not re.fullmatch(r'K[0-9]{6}',ans['kNumber']):raise ValueError('invalid application identity')
 ans['decisionDate']=datetime.strptime(ans['decisionDate'],'%m/%d/%Y').date().isoformat()
 dec=re.fullmatch(r'[^()]+\(([A-Z]+)\)',ans['decisionCode'])
 if not dec:raise ValueError('unparsed decision disposition')
 ans['decisionCode']=dec[1]
 return ans
eligible=[];held=[];base='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='
for row in expected:
 k=row['kNumber'];url=base+k
 status=(root/(k+'.status')).read_text().strip()
 if status!='200':
  held.append({'kNumber':k,'url':url,'disposition':'publisher-page-unavailable','http':int(status) if status.isdigit() and status!='000' else None});continue
 f=root/(k+'.html')
 if not f.exists():
  held.append({'kNumber':k,'url':url,'disposition':'http-body-unavailable','http':200});continue
 b=f.read_bytes();pin={'sha256':sum_bytes(b),'bytes':len(b)}
 try:got=select(b.decode('utf-8',errors='strict'))
 except (ValueError,UnicodeError):
  held.append({'kNumber':k,'url':url,**pin,'disposition':'page-fields-unverified'});continue
 if got['kNumber']!=k:
  held.append({'kNumber':k,'url':url,**pin,'disposition':'printed-identity-mismatch'});continue
 # Alphabetical case never identifies a device; once the exact K number
 # is retained above, normalize case and runs of spacing for field comparison only.
 def norm(s):return ' '.join(s.casefold().split())
 diffs={field:{'archive':row[field],'individualPage':got[field]} for field in labels.values() if norm(row[field])!=norm(got[field])}
 if diffs:
  held.append({'kNumber':k,'url':url,**pin,'disposition':'field-differences-unresolved','differences':diffs});continue
 eligible.append({'kNumber':k,'url':url,**pin,'archiveRecordNumber':row['recordNumber'],'locator':'510(k) Number, Device Name, Applicant, Decision Date, Decision, Type and Classification Product Code fields','asShown':got})
assert len(eligible)+len(held)==len(expected)
print(json.dumps({'cohort':{'repositoryPath':'lanes/d-i-fda-other-510k-reader/runtime.json','archiveSha256':ref['archiveSha256'],'runtimeProjectionSha256':sum_bytes(cohort.read_bytes()),'records':len(expected)},
 'comparison':'Exact printed application identifier first, then case and whitespace normalization only across all seven selected administrative fields. Original page bytes retained outside the runtime; no applicant contacts, correspondence, raw pages, attachments, clinical protocols or material data are carried.',
 'acceptedCount':len(eligible),'heldCount':len(held),'newDecisions':0,'accepted':eligible,'held':held},ensure_ascii=False,indent=2))
