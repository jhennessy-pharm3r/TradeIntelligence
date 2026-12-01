import assert from 'node:assert/strict';
import test from 'node:test';
import {screenUdiLabeler,udiQuestions,udiScreenSources,udiSnapshot} from '../src/udi-labeler-screen.ts';

const ordinary={date:udiSnapshot,market:'us-interstate',presentation:'device-label',role:'final-label',applicability:'ordinary-assumed'};

test('blank or incomplete answers never produce guidance for the real record',()=>{
  const empty=screenUdiLabeler({});
  assert.equal(empty.status,'not-assessed');
  assert.deepEqual(empty.missing,Object.keys(udiQuestions));
  for(const key of Object.keys(ordinary)){
    for(const value of ['',undefined]){
      const result=screenUdiLabeler({...ordinary,[key]:value});
      assert.equal(result.status,'not-assessed');
      assert.deepEqual(result.missing,[key]);
    }
  }
  for(const extraneous of [{labeler:'DIAGNOSTICA STAGO'}, {recordDate:'2022-12-19'}, {primaryDi:'03607450867657'}])
    assert.equal(screenUdiLabeler({...ordinary,...extraneous}).status,'not-assessed');
});
test('outside-date, role, presentation and exceptions never become applicability decisions',()=>{
  const unreviewed=[
    {date:'2026-11-26'}, {date:'2026-12-01'}, {date:'2022-12-19'}, {date:'not-a-date'},
    {market:'other'}, {presentation:'other'}, {presentation:'standalone-software'}, {presentation:'shipping-container'},
    {role:'manufacturer-only'}, {role:'contacts-only'}, {applicability:'possible'},
    {applicability:'claimed-exception'}, {applicability:null}
  ];
  for(const change of unreviewed) assert.equal(screenUdiLabeler({...ordinary,...change}).status,'not-assessed');
  const contacts=screenUdiLabeler({...ordinary,role:'contacts-only'});
  assert.match(contacts.unresolved[0],/does not make the actor a labeler on that basis/);
});
test('exact-date explicit assumptions show separate label or package only',()=>{
  assert.deepEqual(screenUdiLabeler(ordinary),{status:'conditional-reference',presentation:'device label'});
  assert.deepEqual(screenUdiLabeler({...ordinary,presentation:'device-package'}),
    {status:'conditional-reference',presentation:'device package'});
  assert.equal(udiScreenSources.length,6);
  assert(udiScreenSources.every(s=>/^https:\/\/www\.(ecfr|fda)\.gov\//.test(s.url)&&
    /^[a-f0-9]{64}$/.test(s.sha256)&&s.bytes>0));
  assert(udiScreenSources.filter(s=>s.kind==='dated-regulation').every(s=>s.url.includes('/on/'+udiSnapshot+'/')));
});
