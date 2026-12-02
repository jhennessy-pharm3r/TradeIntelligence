import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/f-h-i-j-eof-invima-lots/receipt.json');
const liveData=load('../public/data/release.json');
const {greece,colombia,comparison}=receipt.projection;

test('two scoped, attributed notice types keep the published lot and source dates separate',()=>{
  assert.deepEqual([greece.jurisdiction,greece.actionType,greece.decisionNumberAsPrinted,greece.decisionDate,greece.postingDate],
    ['GR','recall decision','89087','2026-07-17','2026-07-20']);
  assert.deepEqual([colombia.jurisdiction,colombia.actionType,colombia.alertNumberAsPrinted,colombia.pdfIssueDate,colombia.webPublicationDate],
    ['CO','health alert','254-2026','2026-08-20','2026-08-20']);
  assert.equal(greece.printedProductLabel,'Kits STA- C.K. Prest');
  assert.equal(colombia.printedProductLabel,'STA® - C.K. PREST® 5');
  assert.equal(greece.printedLot,colombia.printedLot);
  assert.equal(comparison.samePrintedLot,'272955');
  assert.equal(comparison.combinedEventEstablished,false);
  assert.equal(greece.productReferenceFromSource,null);
  assert.equal(colombia.productReferenceFromSource,'00597');
  assert.equal(greece.reportedDistributor.nameAsPrinted,'MAGIRAS DIAGNOSTICS S.A.');
  assert.deepEqual(Object.keys(colombia.marketStatement),['attributedToListedImporters','scope','reportedMeaning','pdfLocator']);
  assert.deepEqual(colombia.marketStatement.pdfLocator.physicalPages,[1,2]);
  assert.equal(colombia.marketStatement.scope,'Colombia');
  assert.match(colombia.marketStatement.reportedMeaning,/importers indicated/);
});

test('originals only survive as official pins with no release entries, no raw content',()=>{
  assert.equal(receipt.reuse.originalDocumentReuseLicenceAsserted,false);
  assert.deepEqual(Object.values(receipt.sources).map(x=>x.bytes),[401842,143318,1140015,116404]);
  for(const v of Object.values(receipt.sources)){
    assert.ok(['www.eof.gr','www.invima.gov.co'].includes(new URL(v.url).hostname));
    assert.match(v.sha256,/^[a-f0-9]{64}$/);
    assert.ok(!liveData.sources.some(s=>s.url===v.url));
  }
  const web=receipt.sources['invima.html'];
  assert.equal(web.additionalExactCaptures.length,1);
  assert.match(web.normalizedBody.sha256,/^[a-f0-9]{64}$/);
  assert.ok(!liveData.claims.some(c=>['89087','254-2026','272955'].includes(c.originalId)));
  assert.deepEqual(Object.keys(greece),['jurisdiction','publisher','actionType','decisionNumberAsPrinted','decisionDate',
    'postingDate','postingTimestampAsShown','printedProductLabel','printedLot','productReferenceFromSource','reportedDistributor',
    'decisionLocator','postingLocator']);
  assert.deepEqual(Object.keys(colombia),['jurisdiction','publisher','actionType','alertNumberAsPrinted','pdfIssueDate',
    'webPublicationDateAsShown','webPublicationDate','printedProductLabel','printedLot','productReferenceFromSource',
    'marketStatement','alertFieldsLocator','webLocator']);
});
