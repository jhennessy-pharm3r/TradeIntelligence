"""Compare exact ExpertCor identity fields across two dated catalogues and NLM."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

DI='00864608000226'
PIN={
'us':('pdf',14511099,'6b434f5e9ada1a7a95243ae4ad00962a1ac7168a90a6a279c4d4416ff8d0478b',
      'https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf'),
'global':('pdf',5473321,'e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953',
          'https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf'),
'nlm':('json',3336,'27789abb7b26dfe5a7c4f6480d347ef294d8eed6eab333eb2812717dac458a79',
       'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+DI),
}


def catalogue_row(page, reference, label, forbidden):
    parts=re.findall(r'ExpertCor Routine[^\n]*\n\s*'+reference+r'\b[^\n]*\n\s*'+re.escape(label),page)
    if len(parts)!=1 or re.search(r'(?m)^\s*'+forbidden+r'\b',page):
        raise ValueError('reference and use wording not confirmed on the exact row')
    return {'catalogueReference':reference,'name':'ExpertCor Routine','useTextAsPrinted':label}


def labeler(raw):
    device=json.loads(raw)['gudid']['device']
    expected=('ExpertCor Routine','DSRV Inc','01306',None)
    fields=('brandName','companyName','versionModelNumber','catalogNumber')
    if tuple(device.get(x) for x in fields)!=expected:
        raise ValueError('exact NLM name, labeler, model, or blank catalogue field changed')
    ids=[x['deviceId'] for x in device['identifiers']['identifier'] if x['deviceIdType']=='Primary']
    if ids!=[DI]: raise ValueError('exact NLM primary DI changed')
    return {'brandName':expected[0],'labelerAsFiled':expected[1],'modelAsFiled':expected[2],
            'catalogueFieldAsFiled':expected[3],'deviceIdentifier':DI,
            'publicVersionDate':device['publicVersionDate'][:10]}


def extract(p,i):
    return subprocess.check_output(['pdftotext','-f',str(i),'-l',str(i),'-layout',str(p),'-'],text=True)


def replay(directory):
    pins={}
    for key,(ext,n,sha,url) in PIN.items():
        for capture in ['a','b']:
            data=(directory/(key+'-'+capture+'.'+ext)).read_bytes()
            if (len(data),hashlib.sha256(data).hexdigest())!=(n,sha):
                raise ValueError(key+' original changed; requalify')
        pins[key]={'bytes':n,'sha256':sha,'url':url}
    a=catalogue_row(extract(directory/'us-a.pdf',45),'01306','Laboratory Use Only','01494')
    b=catalogue_row(extract(directory/'global-a.pdf',59),'01494','Research Product','01306')
    n=labeler((directory/'nlm-a.json').read_bytes())
    return {'sourcePins':pins,'northAmerica2025':dict(a,pdfPage=45),'global2024':dict(b,pdfPage=59),
            'nlmRecord':n,'matchedExactBrandAndModelToPrintedNorthAmericaReference':True,
            'globalRowJoinedToNlmIdentifier':False,'newShipmentObservations':0,'newManufacturingRoles':0}


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('captures',type=Path)
    parser.add_argument('--expect',type=Path)
    args=parser.parse_args()
    data=replay(args.captures)
    if args.expect and data!=json.loads(args.expect.read_text()):
        raise ValueError('reviewed receipt differs from exact replay')
    print(json.dumps(data,indent=2))
