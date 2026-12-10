"""Reconcile the public comparison receipts to the pinned EU extract without copying its rows."""
from collections import Counter
import csv,gzip,hashlib,json,sys
from pathlib import Path
here=Path(__file__).resolve().parent
lanes=here.parent
def load(name): return json.loads((lanes/name/'receipt.json').read_text())
orig=load('d-i-eudamed-identities-20261210')
tcoag=load('d-i-eudamed-tcoag-20261210')
quantra=load('d-i-eudamed-quantra-20261210')
sta=load('d-i-eudamed-sta-instruments-20261210')
parts=('MF_SRN','PRIMARY_DI','BASIC_UDI','VERSION_NUMBER')
def key(row):return tuple(row[k] for k in parts)
regions={
 'sthemo-and-st-genesia':orig['devices'],
 'tcoag':[r|{'MF_SRN':tcoag['manufacturer']['srn'],'PRIMARY_DI':g['primaryDi']} for g in tcoag['rows'] for r in g['eu']],
 'quantra':quantra['eu'],
 'sta-instruments':[r['eu'] for r in sta['rows']],
}
all_reviewed=[(key(row),row,group) for group,rows in regions.items() for row in rows]
by_key={k:(row,group) for k,row,group in all_reviewed}
assert len(by_key)==len(all_reviewed)==50
extract=orig['extract']
assert all(x['extract']['sha256']==extract['sha256'] for x in (tcoag,quantra,sta))
path=Path(sys.argv[1]); assert path.stat().st_size==extract['compressedBytes']
with path.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==extract['sha256']
manufacturers={m['SRN']:m['name'] for m in extract['manufacturerLabels']}
all_counts=Counter(); chosen_counts=Counter()
all_keys=set(); reviewed_keys=set()
di_by_manufacturer={k:set() for k in manufacturers}; displayed_by_manufacturer={k:set() for k in manufacturers}
with gzip.open(path,'rt',encoding='utf-8',newline='') as f:
    reader=csv.reader(f,strict=True); header=next(reader);count=0
    assert len(header)==len(set(header))==extract['headerColumnCount']
    indices=tuple(header.index(k) for k in parts); srn_col=indices[0]
    ref,name=(header.index(k) for k in ('REFERENCE','TRADE_NAME'))
    mname=header.index('MF_NAME')
    for row in reader:
        count+=1
        assert len(row)==len(header),count
        srn=row[srn_col]
        if srn not in manufacturers: continue
        assert row[mname]==manufacturers[srn]
        k=tuple(row[i] for i in indices)
        assert k not in all_keys
        all_keys.add(k);all_counts[srn]+=1;di_by_manufacturer[srn].add(k[1])
        if k in by_key:
            r,group=by_key[k]
            assert (row[ref],row[name])==(r['REFERENCE'],r['TRADE_NAME'])
            reviewed_keys.add(k);chosen_counts[srn]+=1;displayed_by_manufacturer[srn].add(k[1])
assert count==extract['rowsScanned']
assert len(all_keys)==extract['candidateRows']==294
assert reviewed_keys==by_key.keys()
assert all_counts=={m['SRN']:m['rows'] for m in extract['manufacturerLabels']}
out={'sourceDate':extract['lastModifiedUtc'][:10],'manufacturerRows':[{
 'manufacturer':manufacturers[srn], 'srn':srn,'sourceRows':all_counts[srn],
 'sourcePrimaryIds':len(di_by_manufacturer[srn]),'displayedRows':chosen_counts[srn],
 'displayedPrimaryIds':len(displayed_by_manufacturer[srn]),
 'notDisplayedRows':all_counts[srn]-chosen_counts[srn]
} for srn in sorted(manufacturers)],
 'totalSourceRows':len(all_keys),'totalDisplayedRows':len(reviewed_keys),
 'totalSourcePrimaryIds':sum(map(len,di_by_manufacturer.values())),
 'totalDisplayedPrimaryIds':sum(map(len,displayed_by_manufacturer.values())),
 'totalNotDisplayedRows':len(all_keys-reviewed_keys)}
expected=json.loads((here/'summary.json').read_text())
assert out==expected,(out,expected)
print(json.dumps(out,separators=(',',':')))
