import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseRoute,validateRelease} from '../src/model.ts';
import {frBanAtlasRows,frenchSirenePointId,frenchFeiPointId} from '../src/atlas/fr-ban-address-atlas.ts';
import {selectAtlasCohort} from '../src/atlas/geographic-atlas-model.ts';
import {atlasEvidenceHref,atlasFrenchSourceId,atlasFrenchSourceUrl,atlasWorkspacePermalink,isAtlasSireneWitness,readAtlasWorkspace,writeAtlasWorkspace} from '../src/atlas/atlas-location.ts';
import runtime from '../src/atlas/fr-ban-address.runtime.json' with {type:'json'};

const bytes=readFileSync('public/data/release.json'), release=validateRelease(JSON.parse(bytes)), releaseHash=createHash('sha256').update(bytes).digest('hex');
const ids=rows=>rows.map(r=>r.id);
const locate=(route,geo)=>selectAtlasCohort(release,parseRoute(route),geo,releaseHash).find(l=>l.id==='mapped-business-address').inCountry;

test('strict address witnesses keep namespace and source jurisdiction separate from France geography',()=>{
  const all=frBanAtlasRows(parseRoute('#/organization'),releaseHash);
  assert.deepEqual(ids(all),[frenchSirenePointId,frenchFeiPointId]);
  assert.deepEqual(ids(locate('#/organization','FR')),ids(all));
  assert.deepEqual(ids(locate('#/organization?country=US','FR')),[frenchFeiPointId]);
  assert.deepEqual(ids(locate('#/organization?country=FR','FR')),[frenchSirenePointId]);
  assert.deepEqual(ids(locate('#/organization?country=US','DE')),['fda-facility-3003943960']);
  assert.deepEqual(ids(locate('#/organization?country=FR','DE')),[]);
  assert.equal(all[0].href,'#/organization?q=30515140900136&country=FR');
  assert.equal(all[1].href,'#/organization?country=US&record=fda-facility-3001573851');
  assert.equal(all[0].date,'2024-07-01');
  assert.equal(all[1].date,'2024-06-18');
  assert.ok(all.every(r=>r.role.includes('not an operating site')&&r.limit.includes('Measured positional accuracy')));
  assert.deepEqual(frBanAtlasRows(parseRoute('#/organization?q=30515140900128'),releaseHash),[]);
  assert.deepEqual(frBanAtlasRows(parseRoute('#/organization?q=3003565434'),releaseHash),[]);
  assert.deepEqual(frBanAtlasRows(parseRoute('#/organization'), '0'.repeat(64)),[]);
  assert.equal(runtime.rows.length,2);
  assert.match(runtime.sourceSha256,/^41eb4925/);
});
test('exact French drill and public permalink reject foreign country, unsupported IDs and analyst searches',()=>{
  const origin='#/organization?q=ANALYST&geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-search=CASE&at-atlas-address=';
  const selected=origin+frenchSirenePointId;
  const dest=atlasEvidenceHref('#/organization?q=30515140900136&country=FR','FR',selected,'mapped-business-address');
  assert.equal(dest,'#/organization?q=30515140900136&country=FR&at-atlas-sirene=30515140900136');
  assert.ok(isAtlasSireneWitness(dest));
  assert.ok(!isAtlasSireneWitness(dest+'&q=RAW'));
  assert.ok(!isAtlasSireneWitness(dest.replace('country=FR','country=US')));
  assert.ok(!isAtlasSireneWitness(dest+'&at-atlas-view=workspace'));
  assert.equal(readAtlasWorkspace(selected).address,frenchSirenePointId);
  assert.equal(readAtlasWorkspace(selected+'&at-atlas-address='+frenchFeiPointId).address,'');
  assert.equal(readAtlasWorkspace(writeAtlasWorkspace(selected,{address:'30515140900128'})).address,'');
  const publicHost='https://example.test/TradeIntelligence/';
  assert.equal(atlasFrenchSourceUrl(publicHost+'?outer=SECRET'+selected,dest),publicHost+dest);
  const fda=atlasEvidenceHref('#/organization?q=RAW&country=US&record='+frenchFeiPointId,'FR',selected,'mapped-business-address');
  assert.equal(fda,'#/organization?country=US&record='+frenchFeiPointId+'&geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
  assert.equal(atlasFrenchSourceId(fda),frenchFeiPointId);
  assert.equal(atlasFrenchSourceUrl(publicHost+'?outer=SECRET'+selected,fda),publicHost+fda);
  assert.equal(atlasFrenchSourceUrl(publicHost,fda+'&at-atlas-search=SECRET'),'');
  const p=atlasWorkspacePermalink(publicHost+selected,frenchSirenePointId);
  assert.equal(p,publicHost+'#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address='+frenchSirenePointId);
  assert.ok(!atlasWorkspacePermalink(publicHost+selected.replace('geo=FR','geo=DE'),frenchSirenePointId).includes(frenchSirenePointId));
});

test('the two runtime coordinate tuples are generated only from the exact landed BAN receipt',()=>{
  const original=readFileSync('lanes/c-i-fr-ban-address/receipt.json');
  assert.equal(createHash('sha256').update(original).digest('hex'),'47cf1bbe502cada924c5702ee0206fd209bae8496b3c0abf816752bf242075c4');
  const receipt=JSON.parse(original);
  assert.equal(runtime.sourceSha256,receipt.source.sha256);
  assert.equal(runtime.edition,receipt.source.edition);
  assert.equal(runtime.licenceUrl,receipt.source.licenceUrl);
  assert.equal(runtime.rows.length,receipt.observations.length);
  for(const p of runtime.rows){
    const record=receipt.observations.find(x=>x.anchor.id===p.anchorId);
    assert.ok(record);const {banAddress,anchor}=record;
    assert.deepEqual([p.longitude,p.latitude],[Number(banAddress.wgs84.longitude),Number(banAddress.wgs84.latitude)]);
    assert.deepEqual([p.nativeAddressId,p.interopKey,p.row],[banAddress.nativeAddressId,banAddress.interopKey,banAddress.logicalRowIncludingHeader]);
    assert.deepEqual([p.anchorSha256,p.anchorLocator],[anchor.source.sha256,anchor.source.locator]);
    assert.equal(p.horizontalAccuracyMetres,null);
    assert.equal(p.sourceCRS,banAddress.projected.crs);
    assert.equal(p.displayCRS,banAddress.wgs84.crs);
  }
  assert.doesNotMatch(JSON.stringify(runtime),/cad_parcelles|30515140900078|30515140900128|3003565434|rawBody/i);
});
