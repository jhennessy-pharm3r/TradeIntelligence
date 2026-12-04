import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evidenceCoverageJourney,evidenceViewHref,readEvidenceView} from '../src/analytics/evidence-register.ts';
import {parseRoute} from '../src/model.ts';

const publishedJurisdictions=['US','FR'];
const rows=[{id:'verified-fixture',cells:{publisher:'Approved issuer',source_class:'Original bytes verified'}}];
const journey=hash=>evidenceCoverageJourney(hash,publishedJurisdictions,rows);

test('Evidence coverage shortcut retains raw applied scope and returns to the originating register only',()=>{
  const published='#/evidence?q=FEI%202245451&country=US&at-published-evidence-page=2';
  const sources='#/evidence?q=Tcoag&country=US&at-evidence-sources-search=FDA&at-view=sources';
  for(const [hash,origin] of [[published,'published'],[sources,'sources']]){
    const jump=journey(hash);
    assert.equal(jump?.action,'inspect');
    assert.match(jump.href,new RegExp('at-view=coverage&at-coverage-return='+origin+'$'));
    const returned=journey(jump.href);
    assert.equal(returned?.action,'return');
    assert.equal(returned?.owner,origin);
    assert.equal(returned?.href,hash);
    const route=parseRoute(jump.href);
    const detail=evidenceViewHref(route,jump.href,'coverage','hk-mdacs-2026-12-02',journey(jump.href));
    assert.equal(readEvidenceView(detail),'coverage');
    assert.match(detail,/at-coverage-return=/);
    assert.equal(journey(detail)?.owner,origin);
    assert.doesNotMatch(journey(detail)?.href??'',/at-coverage-gap=/);
    assert.doesNotMatch(evidenceViewHref(route,detail,'held'),/at-coverage-return=/);
    assert.doesNotMatch(evidenceViewHref(route,detail,'sources'),/at-coverage-return=/);
  }
  assert.equal(journey('#/evidence?at-view=coverage'),null);
  assert.equal(journey('#/evidence?at-view=held'),null);
});

test('Evidence coverage shortcut does not repair malformed or conflicting view, filter or origin values',()=>{
  for(const hash of [
    '#/other?at-view=sources',
    '#/evidence?at-view=sources&%61t-view=published',
    '#/evidence?q=selected&%71=other',
    '#/evidence?q=unsafe?tail&country=US',
    '#/evidence?q=%ff&country=US',
    '#/evidence?country=US&country=FR',
    '#/evidence?country=us',
    '#/evidence?country=ZZ',
    '#/evidence?country=CA',
    '#/evidence?country=',
    '#/evidence?%51=LOCAL-CASE-PROBE',
    '#/evidence?q='+('x'.repeat(161)),
    '#/evidence?q='+('%20'.repeat(159))+'ok',
    '#/evidence?at-view=sources&at-evidence-sources-search='+('x'.repeat(161)),
    '#/evidence?at-published-evidence-search=%00',

    '#/evidence?record=exact&at-view=sources',
    '#/evidence?at-view=coverage&at-coverage-return=held',
    '#/evidence?at-view=coverage&at-coverage-return=sources&at-coverage-return=published',
    '#/evidence?at-view=sources&at-coverage-return=published',
    '#/evidence?at-view=coverage&at-coverage-return=https%3A%2F%2Fexample.com',
  ])assert.equal(journey(hash),null,hash);
});

test('Only the owning Evidence table controls and valid shared filters cross the Coverage boundary',()=>{
  const owned='q=Tcoag&country=US&at-evidence-sources-search=FDA&at-evidence-sources-sort=publisher&at-evidence-sources-direction=asc&at-evidence-sources-size=10';
  const unwanted='private-unrelated=LOCAL_ARBITRARY&at-stago-history-origin=LOCAL_OTHER&at-published-evidence-search=LOCAL_FINDINGS&at-evidence-sources-private=LOCAL_UNKNOWN&at-evidence-coverage-gaps-search=LOCAL_COVERAGE';
  const start='#/evidence?'+owned+'&at-view=sources&'+unwanted;
  const opened=journey(start)?.href;
  assert.equal(opened,'#/evidence?'+owned+'&at-view=coverage&at-coverage-return=sources');
  // An edit to Coverage belongs only to Coverage, including its exact detail.
  const changed=opened+'&at-evidence-coverage-gaps-search=LOCAL_COVERAGE';
  const route=parseRoute(changed);
  const detail=evidenceViewHref(route,changed,'coverage','hk-mdacs-2026-12-02',journey(changed));
  assert.match(detail,/at-evidence-coverage-gaps-search=LOCAL_COVERAGE/);
  assert.equal(journey(detail)?.href,'#/evidence?'+owned+'&at-view=sources');
  assert.doesNotMatch(evidenceViewHref(route,detail,'sources'),/LOCAL_COVERAGE|at-coverage-return/);
  assert.doesNotMatch(evidenceViewHref(route,detail,'published'),/at-evidence-sources-|LOCAL_COVERAGE|at-coverage-return/);
  assert.doesNotMatch(evidenceViewHref(parseRoute(start),start,'coverage'),/LOCAL_COVERAGE|LOCAL_UNKNOWN|LOCAL_OTHER/);
  const findings=journey('#/evidence?at-published-evidence-page=2&'+unwanted);
  assert.equal(findings?.href,'#/evidence?at-published-evidence-page=2&at-published-evidence-search=LOCAL_FINDINGS&at-view=coverage&at-coverage-return=published');
});

test('Journey serializes only controls the owning table actually applies from that release scope',()=>{
  const bad="at-evidence-sources-sort=%00LOCAL_INVALID_SORT&at-evidence-sources-direction=sideways&at-evidence-sources-f-publisher=LOCAL_INVALID_FACET&at-evidence-sources-size=LOCAL_BAD_SIZE&at-evidence-sources-page=LOCAL_BAD_PAGE&at-evidence-sources-columns=source,publisher,LOCAL_BAD_COLUMN";
  const prefix='#/evidence?q=Tcoag&country=US';
  const hostile=prefix+'&at-view=sources&'+bad;
  const open=journey(hostile);
  assert.equal(open?.href,prefix+'&at-evidence-sources-columns=source%2Cpublisher&at-view=coverage&at-coverage-return=sources');
  assert.doesNotMatch(evidenceViewHref(parseRoute(hostile),hostile,'coverage','',open),/LOCAL|sideways|%00/);
  const from=prefix+'&at-view=coverage&at-coverage-return=sources&'+bad;
  const returned=journey(from);
  assert.equal(returned?.href,prefix+'&at-evidence-sources-columns=source%2Cpublisher&at-view=sources');
  assert.doesNotMatch(evidenceViewHref(parseRoute(from),from,'coverage','hk-mdacs-2026-12-02',returned),/LOCAL|sideways|%00/);
  assert.doesNotMatch(evidenceViewHref(parseRoute(from),from,'sources','',returned),/LOCAL|sideways|%00/);
  const valid='at-evidence-sources-sort=publisher&at-evidence-sources-direction=desc&at-evidence-sources-f-publisher=%22Approved%20issuer%22&at-evidence-sources-size=10';
  assert.equal(journey(prefix+'&'+valid+'&at-view=sources')?.href,prefix+'&'+valid+'&at-view=coverage&at-coverage-return=sources');
  const invalidDirection=prefix+'&at-view=sources&at-evidence-sources-sort=publisher&at-evidence-sources-direction=LOCAL_DIRECTION';
  assert.doesNotMatch(journey(invalidDirection)?.href??'',/at-evidence-sources-sort|LOCAL_DIRECTION/);
});
