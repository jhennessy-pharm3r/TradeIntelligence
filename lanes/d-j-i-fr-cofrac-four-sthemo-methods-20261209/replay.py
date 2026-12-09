"""Check pinned public Cofrac PDFs and export minimal method/site facts."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT='https://tools.cofrac.fr/annexes/pdet0/'
PINS={
 '8-2607_pdc':(387534,'7a35f6b721f4c6f708bcf66ff4a24fdee5f194a1b4ad6ee189d5014ba61b13e5',82,44,'08/12/2026'),
 '8-2607_pds':(369166,'8d2fcecf54ea48464a448f6c4b9c8c1e4c3e06e363167442ae80e080a3f0c049',76,44,'08/12/2026'),
 '8-3093_pds':(227355,'595bbf20838517be8ef591c6b24ab93001b6c81ee45a7642e417edeca039d460',40,36,'15/10/2026'),
 '8-3326_pds':(198718,'6444f70084203065e50e5b95ab79754b30d77f3f3073d4dbe8dadfa715ffdbca',35,29,'14/11/2026'),
 '8-3140_pdc':(1020083,'8b346253895c3e32bc101f0b3f414489bc1ac79872d5c8b6b98d492b2b33072b',228,59,'05/12/2026'),
}

def pages(root, key, first, last=None):
    end=last if last is not None else first
    s=subprocess.check_output(['pdftotext','-layout','-f',str(first),'-l',str(end),str(root/(key+'.pdf')),'-'],text=True)
    return s.replace('’',"'")

def pinned_fact(pattern,text):
    if not re.search(pattern,text,re.I|re.S):
        raise ValueError('Pinned field or method-row alignment did not verify')

def published_locator(key,n):
    return ROOT+key+'.pdf#page='+str(n)

def replay(root):
    for key,(size,digest,n,version,pub) in PINS.items():
        path=root/(key+'.pdf')
        b=path.read_bytes()
        if len(b)!=size or hashlib.sha256(b).hexdigest()!=digest:
            raise ValueError(f'Original PDF pin differs: {key}')
        info=subprocess.check_output(['pdfinfo',str(path)],text=True)
        assert re.search(r'^Pages:\s+'+str(n)+r'\s*$',info,re.M)
        first=pages(root,key,1)
        assert f'Detailed scope v.{version} of the attestation N° {key.split("_")[0]}' in first
        assert 'Publish date: '+pub in first
    l29=pages(root,'8-2607_pdc',29)
    l31=pages(root,'8-2607_pdc',31)
    l32=pages(root,'8-2607_pdc',32)
    ls29=pages(root,'8-2607_pds',29)
    for pat in [r'D-Dimères Liatest[^\n]*LHEM AHEMO 0034\s*DUPUYTREN[^\n]*STHEMO',r'D-Dimères ELISA[^\n]*LHEM AHEMO 0056\s*DUPUYTREN[^\n]*VIDAS',r'Monomères de fibrine[^\n]*LHEM AHEMO 0054\s*DUPUYTREN[^\n]*STHEMO']:
        pinned_fact(pat,l29)
    pinned_fact(r'Activité anti Xa HBPM[^\n]*LHEM AHEMO 0045\s*DUPUYTREN[^\n]*STHEMO',l31)
    for orientation in (l32,ls29):
        pinned_fact(r'DUPUYTREN[^\n]*',orientation)
        pinned_fact(r'(?:LHEM AHEMO 0142[^\n]*\n[^\n]*QUANTRA|QUANTRA[^\n]*\n[^\n]*LHEM AHEMO 0142|QUANTRA[^\n]*LHEM AHEMO 0142)',orientation)
        pinned_fact(r'Service\s*:\s*Bloc',orientation)
    s=pages(root,'8-3093_pds',22,24)
    pairs=re.findall(r'N°\s*de série\s*:\s*(\d{10})\s+et\s+(\d{10})',s,re.I)
    assert len(pairs)==14 and len(set(tuple(sorted(x)) for x in pairs))==1 and len(set(pairs[0]))==2
    pinned_fact(r'changement d\'automate le 18/03/2025',s)
    pinned_fact(r'changement d\'automate le 26/01/2026',s)
    pinned_fact(r'13/04/2017\s*:\s*STA-Liquid FIB REF 00673',s)
    m=pages(root,'8-3326_pds',14)
    pinned_fact(r'D-[^\n]*VIDAS3[^\n]*LABO/EN/1761[^\n]*Arrêt',m)
    pinned_fact(r'D-[^\n]*ST HEMO STAGO[^\n]*LABO EN 2619',m)
    pinned_fact(r'Changement automate[^\n]*\n[^\n]*01/04/2025',m)
    c120=pages(root,'8-3140_pdc',120)
    c121=pages(root,'8-3140_pdc',121)
    pinned_fact(r'CHU GABRIEL MONTPIED[^\n]*WILLEBRAND \(ANTIGENE\)[^\n]*HB-ANA-HST-DX-027[^\n]*Ajout 2025 suite déménagement GM\s+STHEMO',c120)
    pinned_fact(r'CHU GABRIEL MONTPIED[^\n]*Fibrinogène Ag[^\n]*HB-ANA-HST-DX-027[^\n]*Ajout 2025 suite déménagement GM\s+STHEMO',c121)
    pinned_fact(r'Monomères de fibrine[^\n]*HB-ANA-HST-DX-013[^\n]*\n\s*STAR',c121)
    return {
      'sources':[{'url':ROOT+key+'.pdf','bytes':b,'sha256':h,'pages':n,'version':v,'published':pub[6:]+'-'+pub[3:5]+'-'+pub[:2]} for key,(b,h,n,v,pub) in PINS.items()],
      'sthemoFamilyOnly':[
        {'dossier':'8-2607','city':'Limoges','site':'CHU Dupuytren · CBRS laboratory','published':'2026-12-08','version':44,'locators':[published_locator('8-2607_pdc',29),published_locator('8-2607_pdc',31)],'separateVidasDimer':True,'sthemoDimerMethod':'LHEM AHEMO 0034'},
        {'dossier':'8-3093','city':'Saint-Lô','site':'Centre Hospitalier de Saint-Lô laboratory','published':'2026-10-15','version':36,'locators':[published_locator('8-3093_pds',22),published_locator('8-3093_pds',24)],'distinctDocumentedInstruments':2,'selectedMethodEquipmentChangeDates':['2025-03-18','2026-01-26'],'historicReagentRef':'00673','historicReagentRemark':'2017-04-13'},
        {'dossier':'8-3326','city':'Montluçon','site':'Centre Hospitalier de Montluçon laboratory','published':'2026-11-14','version':29,'locators':[published_locator('8-3326_pds',14),published_locator('8-3326_pds',17)],'discontinuedSeparateMethod':'VIDAS3 D-dimer','familyMethod':'LABO EN 2619','selectedMethodEquipmentChangeDate':'2025-04-01'},
        {'dossier':'8-3140','city':'Clermont-Ferrand','site':'CHU Gabriel-Montpied laboratory','published':'2026-12-05','version':59,'locators':[published_locator('8-3140_pdc',120),published_locator('8-3140_pdc',121)],'yearOfSelectedAdditionAfterMove':2025,'namedSthemoMethods':['VWF antigen','fibrinogen antigen'],'separateFibrinMonomerPlatform':'STAR'}
      ],
      'limogesQuantra':{'dossier':'8-2607','published':'2026-12-08','version':44,'responsibleLab':'CHU Dupuytren · CBRS laboratory','setting':'operating theatre','method':'LHEM AHEMO 0142','locators':[published_locator('8-2607_pdc',32),published_locator('8-2607_pds',29)]},
    }

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    a.out.write_text(json.dumps(replay(a.folder),indent=2,ensure_ascii=False)+'\n')
