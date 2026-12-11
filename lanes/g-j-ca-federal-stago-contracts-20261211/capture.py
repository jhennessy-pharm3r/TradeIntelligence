#!/usr/bin/env python3
"""Capture the documented CanadaBuys open-data resources in a bounded directory."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from audit import AWARD_SLUGS, BASE, CATALOG, FISCAL, NEW, SLUGS, SUPPORT

def url_allowed(url):
    p = urlsplit(url)
    return p.scheme == 'https' and p.netloc in {
        'open.canada.ca','canadabuys.canada.ca','donnees-data.tpsgc-pwgsc.gc.ca'
    }
def curl(url,path,limit,record=None):
    if not url_allowed(url):
        raise ValueError('unexpected publisher URL')
    part = path.with_name(path.name+'.part')
    run=subprocess.run(['curl','--fail','--silent','--show-error','--location',
                        '--proto','=https','--proto-redir','=https','--max-redirs','3',
                        '--max-time','110','--max-filesize',str(limit),
                        '--write-out','%{http_code}\t%{url_effective}\t%{size_download}\n',
                        '--output',str(part),url],capture_output=True,text=True,check=True)
    fields=run.stdout.strip().split('\t')
    if fields != ['200',url,str(part.stat().st_size)]:
        raise ValueError(f'unexpected status, redirect or byte count for {url}')
    part.replace(path)
    if record:
        record.write_text(run.stdout)
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    catalog=out/'catalog.json'
    url=f'https://open.canada.ca/data/api/3/action/package_show?id={CATALOG}'
    curl(url,catalog,2_000_000)
    cat=json.loads(catalog.read_text())['result']
    if cat['id']!=CATALOG or cat['license_title']!='Open Government Licence - Canada':
        raise ValueError('unexpected official data set or licence')
    ids={r['id']:r for r in cat['resources']}
    fiscal=[r for r in ids.values() if any(f'/{fy}-contractHistory-' in r['url'] for fy in FISCAL)]
    if len(fiscal)!=len(FISCAL):
        raise ValueError('unexpected fiscal resource set')
    jobs=[(r['id'],'data',r['url'],120_000_000) for r in [ids[NEW],*fiscal]]
    jobs.append((SUPPORT,'data',ids[SUPPORT]['url'],1_000_000))
    for key,count in (('pv',9),('cal',4)):
        for i in range(count):
            revision=f'{i:03}'
            jobs.append((f'{key}-{revision}','html',
                         f'{BASE}/en/tender-opportunities/contract-history/{SLUGS[key]}-{revision}',1_000_000))
        jobs.append((f'award-{key}','html',f'{BASE}/en/tender-opportunities/award-notice/{AWARD_SLUGS[key]}',1_000_000))
    def capture(job):
        name,suffix,url,limit=job
        for pass_ in 'ab':
            curl(url,out/f'{name}.{pass_}.{suffix}',limit,out/f'{name}.{pass_}.status')
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(capture,jobs))
if __name__ == '__main__':
    p=argparse.ArgumentParser()
    p.add_argument('capture_directory',type=Path)
    main(p.parse_args().capture_directory)
