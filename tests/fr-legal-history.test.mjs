import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {frenchLegalHistoryFor} from '../src/fr-legal-history.ts';
import {frSireneEvidence} from '../src/fr-sirene-establishments.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const read=(path)=>readFileSync(new URL(path,import.meta.url));
const receiptBytes=read('../lanes/b-c-fr-gosta-legal-identity/receipt.json');
const receipt=JSON.parse(receiptBytes);
const runtimeBytes=read('../src/fr-legal-history.runtime.json');
const runtime=JSON.parse(runtimeBytes);
const released=validateRelease(JSON.parse(read('../public/data/release.json')));
const route=parseRoute('#/organization?country=FR');

test('French legal history admits a narrow dated SIREN projection from the exact #205 receipt only',()=>{
  assert.equal(createHash('sha256').update(receiptBytes).digest('hex'),'a1cc501c6795b2110a60b7aabb67a9a672741bcd6a1b474974317ece4538fb31');
  assert.equal(runtime.length,1);
  const [row]=runtime;
  const {currentRegister,formerNotice,laterNotice,rnePortal,dateBoundaries}=receipt.observations;
  const registryKey='search-'+currentRegister.siren;
  assert.deepEqual(Object.keys(row).sort(),['presentedName','siren','sourceAudits','timeline','unknownRenameDates']);
  assert.equal(row.siren,currentRegister.siren);
  assert.equal(row.presentedName,currentRegister.name);
  const nameEntry=n=>({kind:'published-name',date:n.publicationDate,name:n.name,office:n.seat.city,register:n.register,sources:[n.id]});
  assert.deepEqual(row.timeline,[
    nameEntry(formerNotice),
    {kind:'registered-seat-transfer',date:laterNotice.registeredSeatTransferEffective,
      from:{siret:rnePortal.oldSeatSiret,municipality:formerNotice.seat.city},
      to:{siret:rnePortal.newSeatSiret,municipality:laterNotice.seat.city},sources:[laterNotice.id,'inpi-entry']},
    {kind:'indexed-deposits',date:rnePortal.metadataDepositDate,documentCount:rnePortal.actEntries.length,sources:['inpi-entry']},
    {kind:'profile-update',date:rnePortal.profileUpdate,sources:['inpi-entry']},
    nameEntry(laterNotice),
    {kind:'register-capture',date:receipt.sources[registryKey].observedOn,name:currentRegister.name,sources:[registryKey]},
  ]);
  assert.equal(rnePortal.oldSeatClosed,laterNotice.registeredSeatTransferEffective);
  assert.equal(rnePortal.newSeatStart,laterNotice.registeredSeatTransferEffective);
  assert.equal(dateBoundaries.officeTransferEffectiveNotName,laterNotice.registeredSeatTransferEffective);
  assert.deepEqual(row.unknownRenameDates,{decisionAdoptionDate:null,documentSignatureDate:null,legalNameEffectiveDate:null});
  for(const [k,v] of Object.entries(row.unknownRenameDates))assert.equal(v,dateBoundaries[k]);
  assert.deepEqual(row.sourceAudits.map(s=>s.id),[formerNotice.id,laterNotice.id,'inpi-entry',registryKey]);
  for(const s of row.sourceAudits){
    const src=receipt.sources[s.id];
    assert.deepEqual(Object.keys(s).sort(),['auditUrl','bytes','capturedOn','id','locator','originalUrl','publisher','sha256']);
    assert.deepEqual([s.originalUrl,s.bytes,s.sha256,s.publisher,s.capturedOn],
      [src.url,src.bytes,src.sha256,src.publisher,src.observedOn]);
    assert.ok(s.locator.length>0);
    assert.equal(s.auditUrl,s.id.startsWith('A202')||s.id.startsWith('B202')?
      'https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:'+s.id:src.url);
  }
  const forbidden=/850331356|989844345|STAGO HOLDING|231 RUE|3 allée|Theresa|Saint-Honor|documents\/actes|6afcae|listepersonnes|\bA\b.*administrativeStatus|latitude|longitude|siren=305151409/;
  assert.doesNotMatch(runtimeBytes.toString(),forbidden);
  assert.ok(receipt.documentAccess.every(x=>x.httpStatus===500&&!x.originalBytesAdmitted));
});

test('only the France Organization branch serves this history; exact namespaces do not cross into the older SIREN',()=>{
  assert.deepEqual(frenchLegalHistoryFor(route)?.rows,runtime);
  for(const q of ['GOSTA','  sTago   International  ','401011168','SIREN 401 011 168','SIREN:401011168',
    '40101116800028','SIRET 40101116800036','SIRET:401 011 168 00036']){
    assert.equal(frenchLegalHistoryFor({...route,q})?.rows[0]?.siren,'401011168',q);
    assert.equal(frSireneEvidence({...route,q})?.rows.length,0,q);
  }
  for(const q of ['GOST','STAGO','diAGNOSTICA STAGO','850331356','989844345','STAGO HOLDING','SIREN 40101116800028',
    'SIRET 401011168','4010111680002','40101116800027','305151409','2245451','Paris','2026-10-28']){
    assert.deepEqual(frenchLegalHistoryFor({...route,q})?.rows,[],q);
  }
  for(const override of [{page:'partners'},{page:'products'},{page:'evidence'},{page:'trade'},{jurisdiction:'US'},
    {jurisdiction:''},{record:'org-stago'}]){
    assert.equal(frenchLegalHistoryFor({...route,q:'401011168',...override}),undefined);
  }
  assert.equal(frSireneEvidence(route)?.legalUnit.siren,'305151409');
  assert.equal(frSireneEvidence(route)?.rows.length,13);
  for(const q of ['401011168','GOSTA','STAGO INTERNATIONAL','40101116800028','40101116800036']){
    const evidence=parseRoute('#/evidence?'+new URLSearchParams({q,country:'FR'}));
    assert.deepEqual(selectClaims(released,evidence),[]);
    assert.deepEqual(evidenceExportRows(released,evidence),[]);
  }
});
