import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessmentJurisdictionKey as key,assessmentJurisdictionOptions,readAssessmentJurisdiction as read,
  retainAssessmentJurisdictionHref as retain,resetAssessmentJurisdictionHref as reset,selectAssessmentJurisdictionHref as select,
} from '../src/assessment-jurisdiction-scope.ts';
import {jurisdictions} from '../src/regulatory-source-register.ts';
import {regulatorySourceRows} from '../src/regulatory-source-register-data.ts';
import {publicWorkspaceUrl} from '../src/public-workspaces.ts';
import {readGlobalNetwork} from '../src/global-network-route.ts';

const route='#/regulation';
const filter=(value)=>route+'?'+key+'='+value;
const exact=(jurisdiction)=>({status:'exact',jurisdiction,assessment:'not-assessed'});
const blocked=(reason)=>({status:'blocked',reason});

test('assessment context exactly matches reviewed source jurisdictions, never an assessed rule',()=>{
  const options=assessmentJurisdictionOptions();
  assert.deepEqual(options,Object.entries(jurisdictions).map(([code,label])=>({code,label})));
  assert.deepEqual(options.map(o=>o.code).sort(),[...new Set(regulatorySourceRows.map(r=>r.jurisdiction))].sort());
  for(const {code} of options)assert.deepEqual(read(filter(code)),exact(code));
  assert.deepEqual(read(route),{status:'absent'});
  assert.deepEqual(read(route+'?country=CA&geo=GB'),{status:'absent'});
  assert.deepEqual(read(route+'?country=CA&geo=GB&'+key+'=EU'),exact('EU'));
});

test('invalid, conflicting or malformed assessment inputs cannot widen',()=>{
  for(const value of ['','us','Us','+US','US+','NA','DE','ZZ','__proto__','constructor','US%0A','US%00']){
    assert.deepEqual(read(filter(value)),blocked('invalid'),value);
  }
  for(const raw of [route+'?'+key.toUpperCase()+'=US',route+'?Assessment-jurisdiction=US']){
    assert.deepEqual(read(raw),blocked('invalid'));
  }
  for(const duplicate of [key+'=US',key+'=CA',key.toUpperCase()+'=CA','%61'+key.slice(1)+'=US']){
    assert.deepEqual(read(filter('US')+'&'+duplicate),blocked('conflicting'),duplicate);
  }
  assert.deepEqual(read(route+'?%61'+key.slice(1)+'=%55%53'),exact('US'));
  for(const raw of [filter('%E0%A4'),filter('US')+'?country=CA',filter('US')+'#foo',filter('US')+'&q=%GG',route+'?%=US']){
    assert.deepEqual(read(raw),blocked('malformed'),raw);
  }
});

test('select and retained scope preserve only the intended existing context',()=>{
  const before=route+'?country=CA&geo=GB&q=local%20search&at-rex-material=historical-anti-xa-factor';
  const picked=select(before,'US');
  assert.equal(picked,before+'&'+key+'=US');
  assert.equal(select(picked,'US'),picked);
  assert.equal(select(picked,'EU'),before+'&'+key+'=EU');
  assert.equal(select(before,'eu'),null);
  assert.equal(select(before,['EU']),null);
  assert.equal(select(filter('eu'),'US'),null);
  assert.equal(select(filter('US')+'&'+key+'=CA','US'),null);

  const clean=route+'?country=GB&at-rex-view=source';
  assert.equal(retain(clean,picked),clean+'&'+key+'=US');
  assert.equal(retain(clean,before),clean);
  assert.equal(retain(filter('US'),picked),filter('US'));
  assert.equal(retain(filter('EU'),picked),null);
  assert.equal(retain(filter('US'),before),null);
  assert.equal(retain(filter('eu'),picked),null);
  assert.equal(retain(clean,filter('eu')),null);
  assert.equal(retain(clean,picked+'&'+key+'=US'),null);
});

test('intentional reset never edits issuer, geography, or other reader controls',()=>{
  const base=route+'?country=US&geo=CA&q=original%20bytes&q=literal+space';
  assert.equal(reset(base),base);
  assert.equal(reset(filter('US')),route);
  assert.equal(reset(base+'&'+key+'=EU'),base);
  assert.equal(reset(base+'&'+key+'=EU&'+key.toUpperCase()+'=CA'),base);
  assert.equal(reset(base+'&'+key+'=%GG'),base);
  assert.equal(reset(base+'&'+key+'=US&other=%GG'),null);
  assert.equal(reset(base+'&'+key+'=US?unknown=CA'),null);
});

test('public workspaces and strict network routes cannot acquire this assessment selector',()=>{
  for(const other of ['#/global-network','#/overview','#/material-assessment','#/regulatory-sources','#/organization','#/trade',
    '#regulation','#/regulation/record','#/REGULATION','https://outside.example/#/regulation','//outside.example/#/regulation']){
    const untrusted=other+'?'+key+'=US';
    assert.equal(read(untrusted),null);
    assert.equal(select(untrusted,'US'),null);
    assert.equal(reset(untrusted),null);
    assert.equal(retain(untrusted,filter('US')),null);
    assert.equal(retain(route,untrusted),null);
  }
  assert.equal(publicWorkspaceUrl('https://publisher.example/path?private=1'+filter('US'),'material-assessment'),
    'https://publisher.example/path#/material-assessment');
  assert.deepEqual(readGlobalNetwork('#/global-network?'+key+'=US'),{status:'blocked'});
});
