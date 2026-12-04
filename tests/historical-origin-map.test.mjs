import test from 'node:test';import assert from 'node:assert/strict';
import {selectHistory,parseHistory,summarizeHistory} from '../src/stago-history/model.ts';
import {historicalOriginProjection,schematicOriginSegments} from '../src/stago-history/origin-map-model.ts';
const project=hash=>historicalOriginProjection(summarizeHistory(selectHistory(parseHistory(hash))).by.origin);
test('all nine reported origins and exactly eight international reporting links use selected upstream weights',()=>{
 const p=project('#/trade');assert.equal(p.total,13239);assert.equal(p.rows.length,9);assert.equal(p.context.links.length,8);assert.equal(p.unmapped.length,0);
 assert.ok(!p.context.links.some(l=>l.origin==='US'));
 for(const l of p.context.links)assert.deepEqual(l.segments.at(-1).at(-1),p.context.reportingAnchor);
 const us=project('#/trade?at-stago-history-origin=US');assert.equal(us.rows.length,1);assert.equal(us.context.links.length,0);
 const fr=project('#/trade?at-stago-history-origin=FR&at-stago-history-year=2024');assert.equal(fr.rows.length,1);assert.deepEqual(fr.context.links.map(l=>l.origin),['FR']);
 assert.equal(project('#/trade?at-stago-history-origin=FR&at-stago-history-origin=US').rows.length,0);
 assert.equal(project('#/trade?at-stago-history-month=2026-11').rows.length,0);
});
test('schematic antimeridian segments avoid wraparound strokes and unreviewed anchors remain table-only',()=>{
 for(const [a,b] of [[[106,32],[-97,39]],[[-97,39],[106,32]],[[2,46],[-97,39]]]){
  const lines=schematicOriginSegments(a,b);assert.deepEqual(lines[0][0],a);assert.deepEqual(lines.at(-1).at(-1),b);
  for(const line of lines)for(let i=1;i<line.length;i++){assert.ok(Math.abs(line[i][0]-line[i-1][0])<=180);assert.ok(line[i].every(Number.isFinite));}
 }
 const p=historicalOriginProjection(new Map([['ZZ',3],['US',1]]));assert.equal(p.total,4);assert.deepEqual(p.unmapped,['ZZ']);assert.equal(p.context.links.length,0);
});
