import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {selectAtlasCohort} from '../src/atlas/geographic-atlas-model.ts';
import {atlasEvidenceHref,atlasWorkspacePermalink,canReviewAtlasFilingContext,readAtlasFilingContext,writeAtlasFilingContext,writeAtlasLocation} from '../src/atlas/atlas-location.ts';
import {validateRelease} from '../src/model.ts';

test('Trade Atlas origin review is opt-in, local to refusal reporting, and excluded from public share links',()=>{
  const base='#/trade?country=US&at-atlas-view=workspace';
  const mode=writeAtlasFilingContext(base,true);
  assert.equal(mode,base+'&at-atlas-filing-context=reported-origin');
  assert.ok(readAtlasFilingContext(mode));
  for(const invalid of [mode.replace('trade','organization'),mode+'&at-atlas-filing-context=reported-origin',
    mode+'&at-atlas-layer=company-trade',mode+'&at-atlas-layer=refusal-jurisdiction&at-atlas-layer=company-trade',mode.replace('reported-origin','allowed'),
    base+'&at-atlas-layer=refusal-jurisdiction&at-atlas-layer=refusal-jurisdiction',mode+'&q=old?q=new&at-stago-history-origin=IE',
    base+'&country=IE',mode+'&q=%FF']){
    assert.equal(canReviewAtlasFilingContext(invalid),false,invalid);
    assert.equal(readAtlasFilingContext(invalid),false,invalid);
    assert.equal(writeAtlasFilingContext(invalid,true),invalid);
    assert.equal(writeAtlasFilingContext(invalid,false),invalid);
  }
  const filtered=base+'&q=Confirmed%20input%2bvalue&at-atlas-search=Ireland%2FUS&at-stago-history-origin=IE';
  assert.equal(writeAtlasFilingContext(filtered,true),filtered+'&at-atlas-filing-context=reported-origin');
  assert.equal(writeAtlasFilingContext(writeAtlasFilingContext(filtered,true),false),filtered);
  assert.equal(writeAtlasFilingContext(mode,false),base);
  assert.equal(readAtlasFilingContext(writeAtlasLocation(mode,'trade',{layer:'filed-address'})),false);
  const copy=atlasWorkspacePermalink('https://example.com/?private=control'+mode,'');
  assert.match(copy,/#\/trade.*at-atlas-view=workspace/);
  assert.doesNotMatch(copy,/filing-context|private=control/);
});

test('origin review uses only exact original jurisdiction rows; there is no origin geometry or paired row',()=>{
  const release=validateRelease(JSON.parse(readFileSync('public/data/release.json','utf8')));
  const route={page:'trade',q:'',jurisdiction:'US',record:''};
  const layer=selectAtlasCohort(release,route,'').find(x=>x.id==='refusal-jurisdiction');
  assert.deepEqual(layer.rows.map(x=>[x.id,x.country,x.point??null]),[
    ['fda-refusal-line-ee838b169652dd678ca0','US',null],['fda-refusal-line-ca5a98fe036e92e7ea23','US',null]
  ]);
  assert.ok(layer.rows.every(row=>row.limit.startsWith('No origin, destination')));
  for(const row of layer.rows){
    const linked=atlasEvidenceHref(row.href,'US','#/trade?at-atlas-view=workspace&at-atlas-filing-context=reported-origin','refusal-jurisdiction');
    assert.ok(linked.includes('record='+row.id));
    assert.ok(readAtlasFilingContext(linked));
  }
  assert.equal(selectAtlasCohort(release,{...route,jurisdiction:'IE'},'').find(x=>x.id==='refusal-jurisdiction').state,'outside-filter');
});
