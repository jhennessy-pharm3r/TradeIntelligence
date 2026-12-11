"""Keep matching lot notices, localized quantities and historical roles separate."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

PINS = {
'de2017':(21309,'b55a2dde6bc91e16e92648bdcc4ded70b3a3c5a48c8b1d03e4afac906bddfdb7',
 'https://www.bfarm.de/SharedDocs/Kundeninfos/EN/08/2017/04115_17_kundeninfo_EN.pdf?__blob=publicationFile'),
'co2017':(143443,'6390397d53944516afdf081fda668adda16991b445ff4e26a6f6f60c64dda934',
 'https://www.invima.gov.co/alertas-sanitarias/11553/pdf'),
'co2019':(485875,'cb078392f72b10607fc27990d623f9bb3c7aa47243ccf84b38c0c77c62cbe847',
 'https://www.invima.gov.co/legacy-files/dispositivos_reactivos_diagnostico_in_vitro/ALERTAS-INTERNACIONALES-2017-ACTUALIZADO-A-13-DE-MAYO-DE-2019.pdf'),
'de2025':(245827,'450b235e9032f4018003470dd2dfcecc2fe173ed6bcb6590c9c346bce9ac5a83',
 'https://www.bfarm.de/SharedDocs/Kundeninfos/EN/08/2025/42894-25_kundeninfo_en.pdf?__blob=publicationFile'),
}
TW_VWF='6ec5efff24e2ff79bf5f435e666085590dc8cd89c5b605046f368f41b09c7f08'
TW_DDI='7459059b175e03ff81d968b7e43d7d88b6a037e295a403c83ecfc0d8e35abc2a'
REF, LOT, DDI_REF, DI = '00239','114710(RE)','00662','03607450006629'
IMPORTER='ANNAR DIAGNOSTICA IMPORT S.A.S.'
INVIMA_ALERT='RDR1705-6'
INVIMA_REG='INVIMA 2012RD-0002300'


def must(ok,msg):
    if not ok: raise ValueError(msg)


def clean(s):
    return ' '.join(s.split())


def colombia(notice, summary, dated_cover):
    t=clean(notice)
    required=(INVIMA_ALERT,REF,LOT,INVIMA_REG,'Nombre importador: '+IMPORTER,
              'NOMBRE DEL FABRICANTE DIAGNOSTICA STAGO S.A.S','FECHA DE NOTIFICACION 05/05/2017')
    must(all(x in t for x in required),'exact Colombian alert, date or role changed')
    must(re.search(r'(?m)^\s*'+INVIMA_ALERT+r'[^\n]*'+INVIMA_REG+r'[^\n]*\n[^\n]*\bANSM\s+CERRADO\b',summary),
         'closed alert in consolidated index not verified')
    must('13 DE MAYO DE 2019' in clean(dated_cover),'Colombian index date changed')
    return {'alert':INVIMA_ALERT,'noticeDate':'2017-05-05','registrationAsCited':INVIMA_REG,
            'importerAsNamedInNotice':IMPORTER,'manufacturerAsNamedInNotice':'DIAGNOSTICA STAGO S.A.S',
            'indexDate':'2019-05-13','alertStatusAsFiled':'CERRADO'}


def de_vwf(page):
    s=clean(page)
    must('RC-17-0001' in s and f'(REF. {REF}) ; LOT {LOT}' in s,'German-hosted 2017 reference or lot mismatch')
    must('April / May xxth 2017' in s,'expected undated letter template')
    return {'manufacturerNotice':'RC-17-0001','publicationHost':'BfArM','exactLetterDate':None}


def de_ddi(page):
    s=clean(page)
    must('RC-25-0036' in s and 'September 05th 2025' in s,'German-hosted 2025 letter key or date mismatch')
    tuples=re.findall(r'\(01\)(\d{14})\(11\)(\d{6})\(17\)(\d{6}).*?\(10\)(\d{6})\(241\)(\d{5})',s)
    must(len(tuples)==2 and [(di,lot,ref) for di,_,_,lot,ref in tuples]==[(DI,'271330',DDI_REF),(DI,'271410',DDI_REF)],
         '2025 exact DI, REF or lot mismatch')
    return {'manufacturerNotice':'RC-25-0036','letterDate':'2025-09-05','host':'BfArM',
            'lots':[r[3] for r in tuples],'expiryAsPrintedCompact':[r[2] for r in tuples]}


def read_pinned(path,expected,size=None):
    b=path.read_bytes()
    must(hashlib.sha256(b).hexdigest()==expected and (size is None or size==len(b)),str(path.name)+' changed; requalify')
    return b


def page(p,n):
    return subprocess.check_output(['pdftotext','-f',str(n),'-l',str(n),'-layout',str(p),'-'],text=True)


def replay(root,tv,td):
    src={}
    for key,(size,digest,url) in PINS.items():
        for c in ('a','b'):
            read_pinned(root/(key+'-'+c+'.pdf'),digest,size)
        src[key]={'url':url,'sha256':digest,'bytes':size}
    v=json.loads(read_pinned(tv,TW_VWF))
    d=json.loads(read_pinned(td,TW_DDI))
    (twv,)=[r for r in v['observations'] if r.get('notice')=='23666']
    (twd,)=[r for r in d['sources'] if r.get('notice')=='49657']
    must((twv['ref'],twv['lots'],twv['count'],twv['unit'])==(REF,[LOT],2,'boxes'),'Taiwan 2017 pinned scope mismatch')
    must((d['product_ref'],d['udi_di'],twd['lots'],twd['affected_units_imported_total'])==
         (DDI_REF,DI,['271330','271410'],373),'Taiwan 2025 pinned scope mismatch')
    return {'pins':src,'priorTaiwanReceipts':{'vwf':TW_VWF,'ddi':TW_DDI},
            'asserachrom2017':{'catalogueReference':REF,'lot':LOT,'taiwanNotice':'23666','taiwanAffectedBoxes':twv['count'],
                               'germanHosted':de_vwf(page(root/'de2017-a.pdf',1)),
                               'colombia':colombia(page(root/'co2017-a.pdf',1),page(root/'co2019-a.pdf',6),page(root/'co2019-a.pdf',1))},
            'ddi2025':{'catalogueReference':DDI_REF,'udiDi':DI,'taiwanNotice':'49657','taiwanAffectedUnits':twd['affected_units_imported_total'],
                       'germanHosted':de_ddi(page(root/'de2025-a.pdf',1))},
            'countsAttributedOutsideTaiwan':0,'newShipmentsInferred':0}


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('originals',type=Path)
    ap.add_argument('tv',type=Path)
    ap.add_argument('td',type=Path)
    ap.add_argument('--expect',type=Path)
    args=ap.parse_args()
    r=replay(args.originals,args.tv,args.td)
    if args.expect and r!=json.loads(args.expect.read_text()): raise ValueError('receipt changed')
    print(json.dumps(r,indent=2))
