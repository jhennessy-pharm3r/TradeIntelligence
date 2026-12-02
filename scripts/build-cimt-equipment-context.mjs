import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const source='lanes/k-i-ca-cimt-bilateral-equipment/receipt.json';
const target='src/analytics/cimt-equipment.runtime.json';
const sourceSha256='a3e63760eeb17633358446058282339dc624783257421bafe10d893e05b2fce4';
const bytes=readFileSync(source);
if(createHash('sha256').update(bytes).digest('hex')!==sourceSha256)throw Error('Reviewed CIMT receipt digest mismatch');
const receipt=JSON.parse(bytes);
const {scope}=receipt;
const projection={
  snapshot:{
    publisher:receipt.publisher,capturedOnUtc:receipt.capturedOnUtc,licence:receipt.licence,
    sourceSha256,reportingArea:scope.reportingArea,originRole:scope.originRole,
    valueUnit:scope.valueUnit,valuation:scope.valuation,derivation:scope.derivation,
    origins:scope.origins,categories:scope.publishedHs6Descriptions,counts:receipt.counts,
  },
  archives:receipt.sourceArchives.map(archive=>({
    referenceYear:archive.referenceYear,href:archive.originalUrl,bytes:archive.bytes,sha256:archive.sha256,
    httpLastModifiedUtcAtCapture:archive.httpLastModifiedUtcAtCapture,dictionaryCodeDateAsPrinted:archive.dictionaryCodeDateAsPrinted,
    members:archive.members.filter(member=>/\/ODPFN01[45]_\d{6}N\.csv$/.test(member.path)).map(({path,sha256})=>({path,sha256})),
  })),
  metadata:receipt.metadataOriginals.map(({url,sha256})=>({url,sha256})),
  months:receipt.months.map(({month,reportedOrigin,productCode,valueCad})=>({month,reportedOrigin,productCode,valueCad})),
  years:receipt.years.map(({year,reportedOrigin,productCode,monthsObserved,valueCad})=>({year,reportedOrigin,productCode,monthsObserved,valueCad})),
};
const serialized=JSON.stringify(projection,null,2)+'\n';
if(process.argv.includes('--check')){
  if(serialized!==readFileSync(target,'utf8'))throw Error('CIMT runtime projection drift');
}else writeFileSync(target,serialized);
