import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {scopedLotNotices} from '../src/eof-invima-lot-notices.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/f-h-i-j-eof-invima-lots/receipt.json');
const runtime=load('../lanes/f-h-i-j-eof-invima-reader/runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const view=s=>scopedLotNotices(parseRoute('#/'+s));

test('runtime allowlist carries only the two independently checked notice rows and four official audit pins',()=>{
  const {greece:g,colombia:c}=receipt.projection;
  const pin=file=>{
    const {url,sha256}=receipt.sources[file];return {url,sha256};
  };
  assert.deepEqual(runtime,{
    retrievedOn:receipt.retrievedOn,
    greece:{
      jurisdiction:g.jurisdiction,publisher:g.publisher,actionType:g.actionType,id:g.decisionNumberAsPrinted,
      decisionDate:g.decisionDate,postingDate:g.postingDate,printedLabel:g.printedProductLabel,lot:g.printedLot,
      distributor:g.reportedDistributor.nameAsPrinted,pdf:{...pin(g.decisionLocator.file),physicalPage:g.decisionLocator.physicalPage},
      posting:pin(g.postingLocator.file),
    },
    colombia:{
      jurisdiction:c.jurisdiction,publisher:c.publisher,actionType:c.actionType,id:c.alertNumberAsPrinted,
      pdfIssueDate:c.pdfIssueDate,webPublicationDate:c.webPublicationDate,printedLabel:c.printedProductLabel,lot:c.printedLot,
      ref:c.productReferenceFromSource,importers:c.marketStatement.attributedToListedImporters,
      reportedMeaning:c.marketStatement.reportedMeaning,
      pdf:{...pin(c.alertFieldsLocator.file),physicalPage:c.alertFieldsLocator.physicalPage,statementPages:c.marketStatement.pdfLocator.physicalPages},
      posting:pin(c.webLocator.file),
    },
  });
  const {swiss,...historicalPair}=view('regulation');
  assert.deepEqual(historicalPair,{...runtime,sharedPrintedLot:'272955'});
  assert.equal(swiss.jurisdiction,'CH');
  assert.ok(!Object.hasOwn(runtime.greece,'ref'));
  assert.equal(runtime.colombia.ref,'00597');
});

test('query and issuer filters intersect, and shared lot appears only with two matching rows',()=>{
  assert.equal(view('regulation?q=272955').sharedPrintedLot,'272955');
  assert.deepEqual(view('regulation?q=89087').greece,runtime.greece);
  assert.equal(view('regulation?q=89087').colombia,undefined);
  assert.deepEqual(view('regulation?q=00597').colombia,runtime.colombia);
  assert.equal(view('regulation?q=00597').greece,undefined);
  assert.equal(view('regulation?q=00597&country=GR').colombia,undefined);
  assert.equal(view('regulation?q=00597&country=GR').greece,undefined);
  assert.equal(view('regulation?q=272955&country=CO').sharedPrintedLot,undefined);
  assert.equal(view('regulation?q=annAr&country=CO').colombia.id,'254-2026');
  assert.equal(view('regulation?q=MAGIRAS&country=GR').greece.id,'89087');
  assert.equal(view('regulation?q=not%20been%20marketed').colombia,undefined);
});

test('support does not bind outside Regulation or to a canonical record, source or export selection',()=>{
  for(const route of ['overview','products','organization','trade','partners','evidence','regulation?country=US','regulation?record=eof-89087']){
    assert.equal(view(route),undefined,route);
  }
  for(const id of [runtime.greece.id,runtime.colombia.id,runtime.colombia.lot]){
    assert.deepEqual(selectClaims(release,parseRoute('#/evidence?q='+id)),[]);
    assert.ok(!release.claims.some(c=>c.originalId===id));
  }
  const urls=[runtime.greece.pdf.url,runtime.greece.posting.url,runtime.colombia.pdf.url,runtime.colombia.posting.url];
  assert.ok(!release.sources.some(s=>urls.includes(s.url)));
});
