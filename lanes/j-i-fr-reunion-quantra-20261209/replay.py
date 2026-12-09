import hashlib,html,json,pathlib,re,subprocess,sys,xml.etree.ElementTree as ET
here=pathlib.Path(sys.argv[1]).resolve()
def source(name):
 b=(here/name).read_bytes()
 return b,{'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
jobs,jobs_pin=source('hospital.html')
page=' '.join(html.unescape(re.sub(r'<[^>]+>',' ',jobs.decode())).split())
assert '4 Quantra (thromboélastographie)' in page and 'Saint Denis/Saint Pierre/Saint Louis/Saint Joseph/Cilaos' in page and '89030' in page
assert 'Du 01/09/2026 au 31/08/2027' in page
pub,pub_pin=source('pubmed.xml')
a=ET.fromstring(pub)
assert a.find('.//PMID').text=='42613202' and any(x.text=='10.1016/j.bja.2026.06.021' for x in a.iter('ArticleId'))
assert any('Felix Guyon University Hospital, Saint Denis, Reunion' in x.text for x in a.iter('Affiliation'))
assert any('One hundred patients were enrolled' in x.text for x in a.iter('AbstractText') if x.text)
ct,ct_pin=source('study.json'); p=json.loads(ct)['protocolSection']; i=p['identificationModule']
assert i['nctId']=='NCT06585930' and i['orgStudyIdInfo']['id']=='2024-A01342-45'
assert p['designModule']['enrollmentInfo']=={'count':100,'type':'ACTUAL'}
assert [loc['city'] for loc in p['contactsLocationsModule']['locations']]==['Saint-Denis']
pol,pdf_pin=source('uniha.pdf')
def pdf(page):
 return ' '.join(subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),str(here/'uniha.pdf'),'-']).decode().split())
assert re.search(r'collaboration.{0,130}CHU de la Réunion',pdf(1),re.I)
assert 'STAGO BIOCARE - Marché # 199379' in pdf(2) and 'Lot 6 : QUANTRA' in pdf(2)
ta,ta_pin=source('ted-award.xml'); tt,tt_pin=source('ted-tender.xml')
assert 'marché nº 199379 — lot nº 6 — titulaire — Stago Biocare' in html.unescape(ta.decode())
assert 'L\'estimation maximale par lot s\'élève à 1 180 000 EUR HT' in html.unescape(tt.decode())
out={
 'hospitalNotice':{'ref':'89030','url':'https://chu-reunion-nord.mstaff.co/offer/89030','locator':'Point-of-care activity, analyzer fleet','programReportedQuantraAnalyzers':4,'siteAllocation':None,'censusDate':None,'purchaseOrInstallationEstablished':False,**jobs_pin},
 'publication':{'id':'PMID 42613202','doi':'10.1016/j.bja.2026.06.021','onlineDate':'2026-08-19','site':'Félix Guyon University Hospital, Saint-Denis, Réunion','enrolled':100,'historicalResearch':True,'locationOfProgramAnalyzersEstablished':False,**pub_pin},
 'registryCandidateNotJoined':{'id':i['nctId'],'sponsorStudyId':i['orgStudyIdInfo']['id'],'publicationEthicsIdIndexedOnly':'2024-A01181-46','additionalStudyCount':0,**ct_pin},
 'centralFramework':{'lot':6,'reference':'199379','authority':'CHU de Poitiers','holderAsFiled':'Stago Biocare','model':'Quantra','hospitalRole':'framework collaboration','lotNotified':'2019-10-11','notificationPublished':'2020-02-06','notCallOffOrHospitalSpend':True,'sourcePins':{'frameworkSheet':pdf_pin,'award58858_2020':ta_pin,'tender42532_2019':tt_pin}},
 'heldDeclaration':{'reportedNoChargeQPlusCartridgesIndexedOnly':50,'nativePublisherAccess':'HTTP 403','appAdmission':False}}
print(json.dumps(out,ensure_ascii=False,indent=2))
