import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const receipt=JSON.parse(readFileSync(new URL('../lanes/d-j-br-anvisa-tcoag-cbpf/receipt.json',import.meta.url),'utf8'));
test('Anvisa CBPF petition joins source views without turning records into product authorizations',()=>{
  const {observations:[record],sourcePins:{index,detail,gazetteAnnex},boundaries,historicalApplicantOnly:history}=receipt;
  assert.equal(receipt.scope,'source-only-factual-observations');
  assert.equal(receipt.observations.length,1);
  for(const source of [index,detail]){
    assert.equal(source.physicalDataLines,source.strictlyParsedLines+source.quarantinedLines);
    assert.equal(source.quarantinedMatchedScope,0);
    assert.match(source.sha256,/^[a-f0-9]{64}$/);
  }
  assert.notEqual(index.sha256,detail.sha256);
  assert.equal(record.petitionDocumentIdAsShown,'32697053');
  assert.equal(record.establishmentCodeAsShown,'C006081');
  assert.deepEqual([record.indexPhysicalLine,record.detailPhysicalLine],[8377,11951]);
  assert.equal(record.gazettePublicationDate,gazetteAnnex.publicationDate);
  assert.equal(record.expiryAsShown,'11/04/2028 00:00:00');
  assert.equal(record.expiryDate,'2028-11-04');
  assert.equal(record.issuanceBasisAsShown,'RECONHECIMENTO DE OUTRAS AUTORIDADES');
  assert.equal(record.classFieldAsShownInDetail,'');
  assert.equal(gazetteAnnex.printedPage,124);
  assert.equal(boundaries.originalGazetteBytesPinned,false);
  assert.deepEqual(history.map(row=>[row.petitionDocumentIdAsShown,row.establishmentAsShown,row.establishmentCodeAsShown,row.statusAsShown]),[
    ['17895174','','','VENCIDO'],['25303043','','','VENCIDO']
  ]);
  assert.equal(boundaries.historicalRecordsResolvedToSite,false);
  assert.equal(boundaries.productRegistrationLinkAdmitted,false);
  assert.equal(boundaries.claimOfAnvisaOnsiteInspectionMade,false);
  assert.equal(boundaries.currentCertificateApplicabilityAsserted,false);
  assert.equal(boundaries.runtimeFindingsAdmitted,0);
});
