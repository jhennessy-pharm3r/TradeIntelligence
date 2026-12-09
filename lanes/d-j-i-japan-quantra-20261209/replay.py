import hashlib,json,pathlib,re,subprocess,sys,unicodedata,xml.etree.ElementTree as ET
root=pathlib.Path(sys.argv[1])
nums={'analyzer':'13B1X00161000024','qplus':'13B1X00161000025','qstat':'13B1X00161000026'}
refs={'analyzer':'HS-001','qplus':'KT-0010','qstat':'KT-0022'}
items=[('heiwa-analyzer.pdf','https://www.heiwa-bussan.co.jp/wp/wp-content/uploads/AD_Quantra_v6_202606.pdf'),
 ('heiwa-qplus.pdf','https://www.heiwa-bussan.co.jp/wp/wp-content/uploads/AD_QPlus_v9_202606.pdf'),
 ('pmda-qplus.pdf','https://www.pmda.go.jp/PmdaSearch/kikiDetail/ResultDataSetPDF/700010_13B1X00161000025_A_01_09'),
 ('pmda-qstat.pdf','https://www.pmda.go.jp/PmdaSearch/kikiDetail/ResultDataSetPDF/700010_13B1X00161000026_A_01_09'),
 ('heiwa-specs.html','https://www.heiwa-bussan.co.jp/quantra/'),
 ('dokkyo-end.pdf','https://dept.dokkyomed.ac.jp/dep-k/shien/research/files/committee/202309record.pdf'),
 ('dokkyo-pubmed.xml','https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=39755469&retmode=xml'),
 ('dokkyo-site.html','https://www.dokkyomed.ac.jp/dmu/english/patients/saitama.html')]
def txt(file,page):
 return unicodedata.normalize('NFKC',subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),'-layout',str(root/file),'-']).decode())
def pin(file,url):
 b=(root/file).read_bytes();return {'url':url,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
for f,keys in [('heiwa-analyzer.pdf',[1,1,1]),('heiwa-qplus.pdf',[2,1,0]),('pmda-qplus.pdf',[2,1,0]),('pmda-qstat.pdf',[2,0,1])]:
 p=txt(f,1); assert [p.count(n) for n in nums.values()]==keys, f
 assert not re.search(r'13B1X001610000024(?!\d)',p), f
 p=txt(f,2); assert all(x in p for x in ['製造販売業者','平和物産株式会社','HemoSonics']),f
spec=(root/'heiwa-specs.html').read_text(); assert all(x in spec for x in refs.values())
a=ET.parse(root/'dokkyo-pubmed.xml'); assert a.find('.//PMID').text=='39755469' and any(x.text=='10.1053/j.jvca.2024.12.009' for x in a.iter('ArticleId'))
assert any('enrolled 50 adult patients' in (x.text or '') for x in a.iter('AbstractText'))
assert any('Dokkyo Medical University Saitama Medical Center' in (x.text or '') for x in a.iter('Affiliation'))
p=txt('dokkyo-end.pdf',12)
assert re.search(r'受付番号\s+21054.*?Quantra QPlus.*?臨床研究終了報告',p,re.S)
assert all(x in txt('dokkyo-end.pdf',1) for x in ('2023年9月13日','獨協医科大学埼玉医療センター'))
assert 'Koshigaya, Saitama, Japan' in (root/'dokkyo-site.html').read_text()
out={'noticeNumbers':nums,'separateRefs':refs,'localRole':'Japanese manufacturing-and-marketing entity','localNameAsFiled':'平和物産株式会社','manufacturer':'HemoSonics, LLC','noPrintedExtraZeroInPinnedPmda':True,
 'dokkyo':{'pmid':'39755469','enrolled':50,'committeeRef':'21054','committeeDate':'2023-09-13','committeeLocator':'p. 12','registryVerified':False,'recallLotLinked':False},
 'sources':{f:pin(f,u) for f,u in items}}
print(json.dumps(out,ensure_ascii=False,indent=2))
