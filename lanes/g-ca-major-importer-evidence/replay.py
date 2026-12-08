"""Replay bounded ISED major-importer cohort facts, not shipment transactions."""
import argparse
import csv
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unicodedata
import zipfile

YEARS=(2020,2021,2022,2023,2024)
KINDS={'majorimportersbyhs6':'HS6','majorimportersbyhs10':'HS10','majorimportersbyhs6bycountry':'HS6 by reported origin'}
TOKENS=re.compile(r'(?<![A-Z0-9])(?:STAGO|TCOAG|BIOCYTEX|HEMOSONICS|HEMO[ -]SONICS|DSRV|THROMBINOSCOPE)(?![A-Z0-9])')
FILED_NAMES={'STAGO CANADA LTD./STAGO CANADA LTEE','STAGO CANADA LTD./STAGO CANADALTEE'}


def ensure(ok,reason):
    if not ok:
        raise ValueError(reason)


def code_text(raw,width):
    value=str(raw)
    if value.endswith('.0'):value=value[:-2]
    ensure(value.isascii() and value.isdecimal() and len(value)<=width,f'invalid HS code: {value}')
    return value.zfill(width)


def screen(rows,year,kind):
    widths={'HS6':6,'HS10':10,'HS6 by reported origin':6}
    width=widths[kind]
    keys=[f'HS{width}-SH{width}','COMPANY-ENTREPRISE','CITY-VILLE','PROVINCE_ENG','DATA_YEAR-ANNÉE_DES_DONNÉES']
    if kind=='HS6 by reported origin':keys+=['COUNTRY']
    header=list(next(rows))
    offsets={k:header.index(k) for k in keys}
    ensure(all(header.count(k)==1 for k in keys),'duplicated required column')
    count,missing,out=0,0,[]
    seen=set()
    for row_num,row in enumerate(rows,2):
        if not any(x not in (None,'') for x in row):continue
        count+=1
        get=lambda label:row[offsets[label]]
        name=get('COMPANY-ENTREPRISE')
        if not name:
            missing+=1
            continue
        ensure(isinstance(name,str),'nonstring filed company')
        if not TOKENS.search(unicodedata.normalize('NFKC',name).upper()):continue
        ensure(name in FILED_NAMES,'different discovery token match; review separately')
        ensure(code_text(get('DATA_YEAR-ANNÉE_DES_DONNÉES'),4)==str(year),'filed year disagreement')
        entry=dict(row=row_num,code=code_text(get(keys[0]),width),filedCompany=name,
                   filedCity=get('CITY-VILLE'),filedProvince=get('PROVINCE_ENG'))
        if 'COUNTRY' in offsets:
            origin=get('COUNTRY')
            ensure(isinstance(origin,str) and bool(origin.strip()),'missing origin in target row')
            entry['reportedOriginBucket']=origin.strip()
        key=tuple(value for key,value in entry.items() if key!='row')
        ensure(key not in seen,'duplicate target row in a single worksheet')
        seen.add(key)
        out.append(entry)
    return dict(rowsScanned=count,rowsMissingCompany=missing,matches=out)


def csv_screen(file,year,kind,worksheet=None):
    with file.open(encoding='utf-8-sig',newline='') as f:
        return [dict(worksheet=worksheet,**screen(csv.reader(f),year,kind))]


def decode_binary(originals,destination):
    """Decode official one-sheet XLSB without editing the originals."""
    root=destination.resolve()
    dest=root/'decoded'
    dest.mkdir()
    aliases=[]
    for file in originals:
        with zipfile.ZipFile(file) as z:
            names=z.namelist()
            ensure(z.testzip() is None and 'xl/workbook.bin' in names and
                   [n for n in names if re.fullmatch(r'xl/worksheets/sheet\d+\.bin',n)]==['xl/worksheets/sheet1.bin'] and
                   not any('vba' in n.lower() or 'externallink' in n.lower() for n in names),'unsafe or unsupported XLSB structure')
        alias=root/(file.stem+'.xlsb')
        shutil.copyfile(file,alias)
        aliases.append(alias)
    version=subprocess.run(['soffice','--version'],capture_output=True,text=True,check=True,timeout=15).stdout.strip()
    subprocess.run(['soffice',f'-env:UserInstallation={(root/"profile").as_uri()}','--headless','--convert-to',
        'csv:Text - txt - csv (StarCalc):44,34,76','--outdir',str(dest),*map(str,aliases)],
        cwd=root,env={**os.environ,'HOME':str(root)},capture_output=True,check=True,timeout=240)
    return dest,version


def replay(pins,source,decoded_dir):
    """Hash every data file first; consume one-sheet workbook extractions by grain."""
    lookup={}
    for name,p in pins.items():
        f=source/name
        ensure(f.parent==source and f.is_file(),'unexpected original filename')
        with f.open('rb') as fp:
            h=sha256()
            while chunk:=fp.read(1<<20):h.update(chunk)
        ensure(f.stat().st_size==p['bytes'] and h.hexdigest()==p['sha256'],f'{name}: original pin mismatch')
        k=p['kind']
        if k in KINDS:
            key=(p['year'],KINDS[k])
            ensure(key not in lookup,'duplicate cohort return')
            lookup[key]=(f,p)
    expected={(y,k) for y in YEARS for k in KINDS.values()}
    ensure(lookup.keys()==expected,'incomplete pin roster')
    if not all((decoded_dir/(f.stem+'.csv')).is_file() for f,p in lookup.values() if f.suffix=='.xls'):
        raise ValueError('missing one or more 2024 binary workbook decodes')
    result=[]
    for (year,kind),(f,p) in sorted(lookup.items()):
        if p['bytes']==0:
            ensure((year,kind)==(2022,'HS6 by reported origin'),'unexpected empty publisher file')
            worksheets=None
        elif f.suffix=='.csv':
            worksheets=csv_screen(f,year,kind)
        elif f.suffix=='.xls':
            worksheets=csv_screen(decoded_dir/(f.stem+'.csv'),year,kind,1)
        else:
            import openpyxl
            ensure(f.suffix=='.xlsx','unknown workbook type')
            with f.open('rb') as fp:
                wb=openpyxl.load_workbook(fp,data_only=True,read_only=True)
                worksheets=[dict(worksheet=sheet.title,**screen(iter(sheet.values),year,kind)) for sheet in wb]
                wb.close()
        result.append(dict(year=year,grain=kind,resource=p['resource'],filename=f.name,
                           availability='parsed' if worksheets else 'publisher-returned-empty-body',
                           worksheets=worksheets))
    return dict(publisher='Innovation, Science and Economic Development Canada',captureUtcDate='2026-12-08',
                captureScope='major-importer lists only; HS6, HS10 and HS6-by-origin are separate grains',
                cohorts=result)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    original=a.source.resolve()
    lane=Path(__file__).resolve().parent
    pins=json.loads((lane/'pins.json').read_bytes())
    with tempfile.TemporaryDirectory() as t:
        # Inputs to the decoder are eligible official views only. Verify before opening.
        binary=[]
        for name,pin in pins.items():
            if name.endswith('.xls') and pin['kind'] in KINDS:
                f=original/name
                ensure(f.parent==original and f.stat().st_size==pin['bytes'] and
                       sha256(f.read_bytes()).hexdigest()==pin['sha256'],f'{name}: invalid original')
                binary.append(f)
        decoded,version=decode_binary(binary,Path(t))
        data=replay(pins,original,decoded)
    if a.check:
        ensure(data==json.loads((lane/'receipt.json').read_bytes()),'normalized replay differs')
        print(f'Exact replay; {len(data["cohorts"])} year/grain cells; binary reader {version}')
    else:
        print(json.dumps(data,ensure_ascii=False,indent=2))
