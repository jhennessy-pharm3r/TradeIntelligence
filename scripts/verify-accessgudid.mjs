import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {accessGudiD,udiUrl} from '../src/udi-policy.ts';

const dir=process.argv[2];
if (!dir) throw Error('Pass a directory of independently downloaded {DI}.json originals');
for(const row of Object.values(accessGudiD)){
 const bytes=readFileSync(join(dir,row.di+'.json'));
 const got=createHash('sha256').update(bytes).digest('hex');
 if(got!==row.sha256) throw Error('Original bytes changed; review source '+udiUrl(row.di));
 const d=JSON.parse(bytes).gudid.device;
 const ids=d.identifiers.identifier.filter(i=>i.deviceIdType==='Primary');
 if(ids.length!==1||ids[0].deviceId!==row.di||ids[0].deviceIdIssuingAgency!==row.agency||
    d.brandName!==row.b||d.catalogNumber!==row.catalog||d.companyName!==row.labeler||d.versionModelNumber!==row.model||
    d.publicDeviceRecordKey!==row.recordKey||d.devicePublishDate.slice(0,10)!==row.recordPublished||
    d.publicVersionDate.slice(0,10)!==row.publicVersionDate||d.deviceRecordStatus!=='Published'){
    throw Error('Original identity does not match reviewed public fields: '+row.di);
 }
 console.log('Verified',row.di,row.catalog,row.model,got);
}
