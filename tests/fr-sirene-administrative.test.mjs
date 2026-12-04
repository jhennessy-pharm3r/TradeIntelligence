import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const read=(path)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const projection=read('../src/fr-sirene-administrative.runtime.json');

for(const [i,key] of ['diagdev','healthcare'].entries())test('French administrative projection is bounded to the approved '+key+' receipt',()=>{
  const r=read('../lanes/c02-fr-'+key+'-sirene/receipt.json'),u=r.legalUnit,p=projection[i];
  const fields=u.dateAndOppositionFieldsAsSupplied??u.updateFieldsAsSupplied;
  assert.deepEqual(p,{
    schemaVersion:r.schemaVersion,capturedOnUtc:r.capturedOnUtc,dataset:r.dataset,apiAccessTerms:r.apiTerms??r.apiAccessTerms,licenceUrl:r.licence,
    establishmentUpdateTimestampFromMatchingRecords:Object.hasOwn(r,'establishmentUpdateTimestampFromMatchingRecords')?
      r.establishmentUpdateTimestampFromMatchingRecords:r.establishmentUpdateTimestampFromMatchingRecord,
    legalUnit:{
      siren:u.siren,name:u.legalName,opposition_diffusion_commerciale:u.opposition_diffusion_commerciale??fields.opposition_diffusion_commerciale,
      registryEstablishments:r.establishmentCoverage?.sourceReportedCount??u.registryEstablishments,
      administrativelyOpen:r.establishmentCoverage?.administrativelyOpen??u.administrativelyOpen,
      administrativelyClosed:r.establishmentCoverage?.administrativelyClosed??u.administrativelyClosed,
      updateFieldsAsSupplied:{date_mise_a_jour:fields.date_mise_a_jour,date_mise_a_jour_insee:fields.date_mise_a_jour_insee,date_mise_a_jour_rne:fields.date_mise_a_jour_rne},
    },
    establishments:r.establishments.map(e=>({siret:e.siret,registryRole:({'registered-seat':'seat','non-seat':'non-seat',seat:'seat'})[e.roleAsFiled??e.registryRole],
      registryCreationDate:e.registryCreationDate,administrativeState:e.administrativeStatusAtCapture??e.administrativeState,registryClosureDate:e.registryClosureDate})),
    originals:r.originals.map(({requestKey,locator,sha256,bytes})=>({requestKey,locator,sha256,bytes})),
  });
});
