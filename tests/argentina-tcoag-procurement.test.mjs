import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {selectArgentinaTcoagProcurement as select} from '../src/argentina-tcoag-procurement.ts';
import {test} from 'node:test';

const r=(page,q,jurisdiction='',record='')=>({page,q,jurisdiction,record});
test('shared Buenos Aires reader retains jurisdiction, exact acts, and separate instrument records',()=>{
  for(const page of ['products','organization']){
    const view=select(r(page,'Destiny Plus'));
    assert.equal(view.illia.proceedings.length,5);
    assert.equal(view.argerich.loan.destinyPlusSerial,null);
    assert.equal(select(r(page,'Destiny Plus','BR')),undefined);
    assert.equal(select(r(page,'','AR')).illia.proceedings.length,5);
    assert.equal(select(r(page,'unknown','AR')),undefined);
    assert.equal(select(r(page,'118/HQ/24','AR')),undefined);
    assert.equal(select(r(page,'428-1609-LPU18','AR')).illia.proceedings.length,1);
    const related=select(r(page,'2/HQ/21','AR'));
    assert.equal(related.illia.proceedings.length,1);
    assert.equal(related.illia.proceedings[0].actId,'14/HQ/21');
    assert.equal(related.illia.proceedings[0].relatedAward.amountMinor,133422400);
    assert.match(related.illia.proceedings[0].relatedAward.url,/20210219\.pdf#page=142$/);
    assert.equal(related.argerich,null);
    assert.equal(select(r(page,'PLUS-15H11414','AR')).argerich,null);
    assert.equal(select(r(page,'16H30202','AR')).illia,null);
  }
  assert.equal(select(r('evidence','Destiny Plus','AR')),undefined);
  assert.equal(select(r('products','Destiny Plus','AR','a-canonical-record')),undefined);
  execFileSync(process.execPath,['scripts/project-buenos-aires-tcoag.mjs','--check']);
});
