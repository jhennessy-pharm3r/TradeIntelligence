import hashlib,json,pathlib,re,subprocess,tempfile,urllib.request,urllib.error
from collections import defaultdict
seed=json.loads(pathlib.Path('docs/audits/tcoag-catalogue-editions-seed-2026-12-04.json').read_text())
report={'scope':'Original-byte and exact page witness only; all candidates held, no rights or product identity conclusion','sources':[]}
for source in seed['sources']:
    item={'edition':source['edition'],'url':source['url'],'status':'unavailable'}
    try:
        req=urllib.request.Request(source['url'],headers={'User-Agent':'Pharm3r evidence verification'})
        with urllib.request.urlopen(req,timeout=35) as response:
            data=response.read(30000001)
        if len(data)>30000000 or not data.startswith(b'%PDF-'):
            raise ValueError('invalid or oversized PDF')
        item.update(sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),status='original_acquired')
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp)/'source.pdf'
            p.write_bytes(data)
            raw=subprocess.check_output(['pdftotext','-layout',str(p),'-'],timeout=45).decode('utf-8')
        pages=raw.split('\f')
        if pages and not pages[-1].strip(): pages.pop()
        def norm(s): return re.sub(r'\s+',' ',s).upper()
        normalized=[norm(p) for p in pages]
        def matches(code,page): return bool(re.search(r'(?<![A-Z0-9-])'+re.escape(norm(code))+r'(?![A-Z0-9-])',page))
        witnesses=[]
        for row in seed['rows']:
            if row['edition']!=source['edition']: continue
            p=row['pageIndex']
            witnesses.append({'ref':row['ref'],'pageIndex':p,'kind':row['kind'],'expectedPageMatch':p<len(pages) and matches(row['ref'],normalized[p]),'otherPageIndices':[i for i,text in enumerate(normalized) if i!=p and matches(row['ref'],text)]})
        known=sorted(set(row['ref'] for row in seed['rows']))
        all_known={code:[i for i,text in enumerate(normalized) if matches(code,text)] for code in known}
        # Discovery-only alphanumeric tokens, not asserted order-table identifiers.
        potential=defaultdict(list)
        for i,text in enumerate(normalized):
            for code in set(re.findall(r'(?<![A-Z0-9-])(?:T\d{4,7}|[BGHNZ]\d{5}(?:PACK)?)(?![A-Z0-9-])',text)):
                if code not in known: potential[code].append(i)
        item.update(pageCount=len(pages),expectedPages=source['pages'],witnesses=witnesses,knownRefPageIndices=all_known,additionalTokenCandidates=dict(sorted(potential.items())),expectedPageMatches=sum(x['expectedPageMatch'] for x in witnesses),expectedWitnesses=len(witnesses))
        item['status']='exact_witnesses' if len(pages)==source['pages'] and item['expectedPageMatches']==len(witnesses) else 'source_or_locator_discrepancy'
    except Exception as exc:
        item['errorType']=type(exc).__name__
        if isinstance(exc,urllib.error.HTTPError): item['httpStatus']=exc.code
        elif isinstance(exc,urllib.error.URLError): item['reasonType']=type(exc.reason).__name__
    report['sources'].append(item)
pathlib.Path('/tmp/tcoag-original-receipt.json').write_text(json.dumps(report,indent=2)+'\n')
for item in report['sources']:
    print(json.dumps({k:v for k,v in item.items() if k in {'edition','status','errorType','httpStatus','reasonType','pageCount','expectedPageMatches','expectedWitnesses','sha256'}}))
if any(item['status']!='exact_witnesses' for item in report['sources']): raise SystemExit('Hold: original bytes or source witnesses incomplete')
