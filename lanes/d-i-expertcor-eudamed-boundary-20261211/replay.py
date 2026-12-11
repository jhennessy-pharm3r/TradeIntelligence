"""Count exact identifiers in a dated public EU extract without inferring registrations."""
import argparse
import collections
import csv
import gzip
import hashlib
import json
from pathlib import Path
import re

SHA='b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'
SIZE=1590955384
ROW_COUNT=8156374
TARGET={'01306','01494','00864608000226'}
ALIASES=r'\b(?:STAGO|DSRV|TCOAG|BIOCYTEX|HEMO\s*SONICS|THROMBINOSCOPE)\b'
NAMES=re.compile(ALIASES,re.I)
FIELDS={'PRIMARY_DI':'primaryDi','BASIC_UDI':'basicUdi','REFERENCE':'reference','DEVICE_MODEL':'model'}


def classify(row,indices):
    scoped=bool(NAMES.search(row[indices['MF_NAME']]))
    keys=[]
    for source,label in FIELDS.items():
        val=row[indices[source]]
        if val in TARGET:
            keys.append(label+':'+val)
    if any('expertcor' in row[indices[k]].casefold() for k in ('TRADE_NAME','DEVICE_NAME')):
        keys.append('brandToken:expertcor')
    return scoped,keys


def replay(path):
    if path.stat().st_size!=SIZE: raise ValueError('original size changed')
    with path.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=SHA: raise ValueError('original digest changed')
    hits, scoped = collections.Counter(), collections.Counter()
    count=0
    with gzip.open(path,'rt',encoding='utf-8',newline='') as source:
        rows=csv.reader(source,strict=True)
        h=next(rows)
        if len(h)!=60 or len(set(h))!=60: raise ValueError('unexpected source schema')
        cols={k:h.index(k) for k in [*FIELDS,'MF_NAME','TRADE_NAME','DEVICE_NAME']}
        for row in rows:
            if len(row)!=60: raise ValueError('unexpected row width')
            count+=1
            s,keys=classify(row,cols)
            hits.update(keys)
            if s: scoped.update(keys)
    if count!=ROW_COUNT: raise ValueError('unexpected source row count')
    return {'snapshotLastModifiedUtc':'2026-12-09T05:12:15Z','originalSha256':SHA,'compressedBytes':SIZE,'rowCount':count,
            'headerFields':60,'aliasScreen':ALIASES,'searchedExactValues':sorted(TARGET),
            'searchedBrandToken':'expertcor','wholeExtractFieldMatches':dict(sorted(hits.items())),
            'matchedUnderScreenedLabels':dict(sorted(scoped.items()))}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('extract',type=Path)
    parser.add_argument('--expect',type=Path)
    args=parser.parse_args()
    result=replay(args.extract)
    if args.expect and result!=json.loads(args.expect.read_text()):
        raise ValueError('pinned screen result changed')
    print(json.dumps(result,indent=2))
