import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {quantraJapanNotifications as evidence,quantraJapanSources,selectQuantraJapanNotifications as select} from '../src/quantra-japan-notifications.ts';

test('Japan notification reader keeps one analyzer, two cartridges, roles and QPlus recall separate',()=>{
 const scope=(q,country='JP',page='products')=>select(parseRoute('#/'+page+'?country='+country+'&q='+encodeURIComponent(q)));
 assert.deepEqual(scope('Quantra'),['analyzer','qstat','qplus']);
 assert.deepEqual(scope(evidence.qstat.number),['qstat']);
 assert.deepEqual(scope(evidence.analyzer.number),['analyzer']);
 assert.deepEqual(scope(evidence.qplus.number),['qplus']);
 assert.deepEqual(scope('QStat','JP','regulation'),['qstat']);
 assert.deepEqual(scope('HS-001'),['analyzer']);
 assert.deepEqual(scope('KT-0010'),['qplus']);
 assert.deepEqual(scope('KT-0022'),['qstat']);
 for(const q of ['3000000028','13B1X001610000024','13B1X0016100025','UMIN000047657','13B1X0016100002',''])assert.deepEqual(scope(q),[],q);
 assert.deepEqual(scope('QStat','US'),[]);
 assert.deepEqual(scope('QStat','JP','trade'),[]);
 assert.match(quantraJapanSources.analyzerIdentifier,/AD_Quantra_v6_202606.pdf#page=1$/);
 assert.equal(quantraJapanSources.specifications,'https://www.heiwa-bussan.co.jp/quantra/');
 assert.match(quantraJapanSources.qstatRoles,/000026_A_01_09#page=2$/);
 assert.match(quantraJapanSources.qplusIdentifier,/000025_A_01_09#page=1$/);
});
