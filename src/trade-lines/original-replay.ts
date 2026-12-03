import witness from '../../lanes/g-shipment-original-replay/witness.json' with {type:'json'};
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
export const originalReplay=verifyOriginalReplay(witness,projection);
export const replayStatus=(month:string,zip:string)=>originalReplay.archives.some(a=>a.month===month&&a.archiveSha256===zip)
  ?'Original ZIP and selected fields checked':'Upstream-reported; original not replayed here';
