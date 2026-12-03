import witness from '../../lanes/g-shipment-original-replay/witness.json' with {type:'json'};
import batch from '../../lanes/g-shipment-original-replay/batch-witness.json' with {type:'json'};
import projection from './receipt.json' with {type:'json'};

const require=(ok:unknown,why:string)=>{if(!ok)throw Error(why);};
export function verifyOriginalReplay(w:typeof witness,source:typeof projection){
  require(w.schema==='fda-original-archive-replay-witness.v1'&&w.upstreamCommit===source.upstreamCommit
    &&w.coverageSha256==='17cd21a99abd66aa5c0ce48f2bb68cbaa13437802f12949f221c13a7f6d69379'
    &&w.acquisition.run==='https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47124613337'&&w.acquisition.head==='b47988405277fe10585eea122b25d6f334bf43e1'
    &&w.acquisition.artifactId===15732595103&&w.acquisition.artifactZipSha256==='65a5d959df9156082c43ac5c56e8f305d8a7da9d256fb642d4da70ba0b6dd6b1'
    &&w.acquisition.conclusion==='success'&&w.acquisition.projectionTreeMatches&&w.acquisition.projectionCheckoutMatches
    &&!w.independentSelectionRecall&&!w.independentReview&&!w.reuseCleared&&!w.runtimePublication&&w.canonicalAdmissions===0,
    'Original replay witness provenance or release boundary mismatch');
  require(w.archives.length===1,'Original replay archive inventory mismatch');
  const a=w.archives[0],members=source.members.filter(m=>m[0]===a.month);
  require(a.month==='2021-09'&&a.retrievedAt==='2026-12-03T14:18:01.549408+00:00'&&a.httpStatus===200
    &&a.sourceUrl==='https://datadashboard.fda.gov/content/sdata/Shipment-Details-'+a.month+'.zip'
    &&a.archiveBytes===112877558&&a.archiveSha256==='f62b11fb64d126bd2b8eb8a608461a783102ee7f30439b60ed4e37f18971429b'
    &&source.periods.includes(a.month)&&members.length===a.membersChecked&&members.every(m=>m[3]===a.archiveSha256)
    &&a.membersChecked===4&&a.ancillaryNonCsvMembers===0&&a.zipCommentCount===0,'Original replay source archive mismatch');
  require(a.rowsScanned===3873365&&a.rowsAccepted===3873365&&a.rowsRejected===0&&a.unmatched===3873257
    &&a.feiSelected===98&&a.nameReview===10&&a.selectedFieldLocatorsChecked===108
    &&a.rowsAccepted+a.rowsRejected===a.rowsScanned&&a.unmatched+a.selectedFieldLocatorsChecked===a.rowsAccepted
    &&a.feiSelected+a.nameReview===a.selectedFieldLocatorsChecked,'Original replay source counts mismatch');
  return {archives:w.archives,monthCount:w.archives.length,selectedCount:a.selectedFieldLocatorsChecked,
    acquisitionRun:w.acquisition.run,scope:w.scope,canonicalAdmissions:w.canonicalAdmissions};
}
export function verifyBatchReplay(w:typeof batch,source:typeof projection){
  require(w.schema==='fda-original-archive-batch-witness.v1'&&w.upstreamCommit===source.upstreamCommit
    &&w.coverageSha256==='17cd21a99abd66aa5c0ce48f2bb68cbaa13437802f12949f221c13a7f6d69379'
    &&w.acquisition.run==='https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47126731957'
    &&w.acquisition.head==='43922260555234ab74af2c4cd5cd637bb9915064'
    &&w.acquisition.artifactId===15733107258&&w.acquisition.artifactZipSha256==='fc1c45310d7beb63899b14d24245bb7a069e9a838a0fefcd40e147b432d53f0d'
    &&w.acquisition.conclusion==='success'&&w.acquisition.projectionFiles===12&&w.acquisition.projectionVerified
    &&!w.independentSelectionRecall&&!w.independentReview&&!w.reuseCleared&&!w.runtimePublication&&w.canonicalAdmissions===0,
    'Batch replay provenance or release boundary mismatch');
  const rule=w.selectionPolicy;
  require(rule.aliasCount===29&&rule.feiCount===10
    &&rule.registryGitBlob==='052586dcf01cafcd98b633f19fd85118e0169f7b'&&rule.registrySha256==='1683bf718570305bf22a6d6c8e56eeb71cc433b3db613312a723ee9227cde997'
    &&rule.ruleGitBlob==='b480209495e7d753e576d7f502dcdb35d58bdd4a'&&rule.ruleSha256==='03c9a0fc5a37b88688fed5c2960491724033c1a1c9df2cedb6682048a70bf01c','Current manufacturer rule pin mismatch');
  const expected=[["2021-04","2026-12-03T14:32:15.144935+00:00",139302623,"edab5b288a047e59c08f2d5d17186c4a4f06f966e44a6920676fa69e35874b9b",3792095,129,5],["2023-02","2026-12-03T14:35:11.449056+00:00",140789551,"066792cb506ca37ad2ba5fcce5273272fc37eec8bcb200055bffe8fb9f58bc46",3936447,36,2],["2023-08","2026-12-03T14:29:12.687763+00:00",135947600,"d64fce886341c48b329364bf78663c8b633c0bab94ab3c9f3cbc108c9cf0d8f5",3980587,98,1]] as const;
  require(w.archives.length===expected.length,'Batch replay archive inventory mismatch');
  for(const [i,a] of w.archives.entries()){
    const [month,at,bytes,sha,scanned,fei,name]=expected[i],members=source.members.filter(m=>m[0]===month);
    require(a.month===month&&a.retrievedAt===at&&a.httpStatus===200
      &&a.sourceUrl==='https://datadashboard.fda.gov/content/sdata/Shipment-Details-'+month+'.zip'
      &&a.archiveBytes===bytes&&a.archiveSha256===sha&&source.periods.includes(month)
      &&members.length===a.membersChecked&&members.every(m=>m[3]===sha)
      &&a.membersChecked===4&&a.ancillaryNonCsvMembers===0&&a.zipCommentCount===0,'Batch replay archive mismatch');
    require(a.rowsScanned===scanned&&a.rowsAccepted===scanned&&a.rowsRejected===0&&a.unmatched===scanned-fei-name
      &&a.feiSelected===fei&&a.nameReview===name&&a.selectedFieldLocatorsChecked===fei+name,'Batch replay count mismatch');
    const audit=a.currentRuleAudit;
    require(audit.status==='reconciled'&&audit.rowsScanned===scanned&&audit.rowsAccepted===scanned&&audit.rowsRejected===0
      &&audit.currentFeiSelected===fei&&audit.currentNameReview===name&&audit.sameLocatorAndClass===fei+name
      &&audit.additionalCurrentRuleLocators===0&&audit.pinnedLocatorsNotSelectedByCurrentRule===0&&audit.classificationDrift===0,
      'Current manufacturer rule audit mismatch');
  }
  return w.archives.map(a=>({...a,acquisitionRun:w.acquisition.run,currentRuleChecked:true}));
}
const one=verifyOriginalReplay(witness,projection);
const audited=verifyBatchReplay(batch,projection);
const archives=[...one.archives.map(a=>({...a,acquisitionRun:one.acquisitionRun,currentRuleChecked:false})),...audited].sort((a,b)=>a.month.localeCompare(b.month));
require(new Set(archives.map(a=>a.month)).size===archives.length,'Combined replay month mismatch');
export const originalReplay={...one,archives,monthCount:archives.length,selectedCount:archives.reduce((s,a)=>s+a.selectedFieldLocatorsChecked,0),
  rowsScanned:archives.reduce((s,a)=>s+a.rowsScanned,0),batchRun:batch.acquisition.run,
  currentRuleMonths:audited.length,currentRuleSelected:audited.reduce((s,a)=>s+a.selectedFieldLocatorsChecked,0)};
export const replayStatus=(month:string,zip:string)=>originalReplay.archives.some(a=>a.month===month&&a.archiveSha256===zip)
  ?'Original ZIP and selected fields checked':'Upstream-reported; original not replayed here';
