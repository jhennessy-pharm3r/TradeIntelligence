import runtime from './fr-ban-address.runtime.json' with {type:'json'};
import fda from '../../lanes/c-fda-identity/registration-identity-receipt.json' with {type:'json'};
import {frSireneEvidence} from '../fr-sirene-establishments.ts';
import {facilityArchive,selectFacilityEvidence} from '../fda-facility-evidence.ts';
import {mdallReleaseWithSameCompanyWitness} from '../mapped-business-address.ts';
import {routeHref,type Route} from '../model.ts';
import type {AtlasRow} from './geographic-atlas-model.ts';

export const frenchSirenePointId='fr-sirene-30515140900136';
export const frenchFeiPointId='fda-facility-3001573851';
export const frenchAuthority=runtime.publisher;
export const frenchAuthorityTerms=runtime.licenceUrl;
export const frenchAuthorityCatalogue=runtime.catalogue;
const sirene='30515140900136',fei='3001573851';
const sourceScope={
  [frenchSirenePointId]:{addressId:'3ad1218a-8c0e-48de-a720-19f7a94287a6',interopKey:'92004_9117_00003',row:13010,commune:'92004'},
  [frenchFeiPointId]:{addressId:'6b73d7e4-c9a9-4439-bd3d-84d7a2fb6d62',interopKey:'92036_5178_00125',row:115696,commune:'92036'},
} as const;

const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

type FrancePoint=(typeof runtime.rows)[number];
const matchesKey=(p:FrancePoint, id:keyof typeof sourceScope)=>{
  const s=sourceScope[id];
  return p.nativeAddressId===s.addressId&&p.interopKey===s.interopKey&&p.row===s.row&&p.communeCode===s.commune&&
    p.type==='entrée'&&p.certifiedByCommune&&p.suffix===''&&p.horizontalAccuracyMetres===null&&
    p.sourceCRS==='EPSG:2154'&&p.displayCRS==='EPSG:4326'&&p.longitude>2.15&&p.longitude<2.55&&p.latitude>48.75&&p.latitude<49.15&&
    runtime.sourceSha256==='41eb49253616f517bee31a333b8e4caaf232d1045eea33f1b0ca16690bcb336d';
};
const exactPoint=(id:keyof typeof sourceScope)=>{
  const rows=runtime.rows.filter(r=>r.id===id&&matchesKey(r,id));
  return rows.length===1?rows[0]:undefined;
};

function display(point:FrancePoint, origin:Route, anchor:string, name:string, limit:string):AtlasRow{
  const label=point.number+' '+point.street+', '+point.locale;
  return {
    id:point.id,country:'FR',label,role:'Mapped business address · not an operating site',
    grain:point.id===frenchSirenePointId?'One commune-certified civic entrance matched to an exact registered seat':
      'One commune-certified civic entrance matched to an exact FDA-filed address',
    publisher:runtime.publisher,date:point.sourceUpdatedOn,dateLabel:'Address row last-known data update',
    limit:limit+' Measured positional accuracy, occupancy, operations, site extent and hazard are unknown.',
    href:routeHref(origin),locator:`BAN department 92, CSV-BAL ${runtime.edition}, logical row ${point.row} (header included) · ${point.interopKey} · ${anchor}`,
    searchAliases:[point.anchorId,point.nativeAddressId,point.interopKey,name,point.locale],
    point:{id:point.id,label,latitude:point.latitude,longitude:point.longitude,publisher:runtime.publisher,minimumFocusZoom:11},
  };
}

export function frBanAtlasRows(route:Route,releaseHash:string):AtlasRow[]{
  if(route.record||releaseHash!==mdallReleaseWithSameCompanyWitness)return [];
  const rows:AtlasRow[]=[];
  if(!route.jurisdiction||route.jurisdiction==='FR'){
    const point=exactPoint(frenchSirenePointId);
    const scope:Route={page:'organization',q:sirene,jurisdiction:'FR',record:''};
    const view=frSireneEvidence({...scope,q:route.q});
    const match=view?.rows.filter(x=>x.row.siret===sirene);
    if(point&&point.anchorId===sirene&&match?.length===1&&view?.legalUnit.siren==='305151409'&&
      view.legalUnit.legalName==='DIAGNOSTICA STAGO'&&match[0].row.registryType==='registered_seat'&&
      match[0].source.queryKey===sirene&&match[0].source.sha256===point.anchorSha256&&
      match[0].source.sourceLocator===point.anchorLocator&&normalize(match[0].row.registryMunicipalityLabel)===normalize(point.locale)){
      rows.push(display(point,scope,'SIRET '+sirene+' · registered seat record','DIAGNOSTICA STAGO',
        'The civic key matches the registered-address witness; it is not the separate Insee statistical estimate or a site survey.'));
    }
  }
  if(!route.jurisdiction||route.jurisdiction==='US'){
    const point=exactPoint(frenchFeiPointId);
    const origin:Route={page:'organization',q:'',jurisdiction:'US',record:frenchFeiPointId};
    const hit=selectFacilityEvidence({...origin,q:route.q}).filter(x=>x.kind==='facility'&&x.id===origin.record);
    const witnesses=fda.projection.rows.filter(r=>r.fei===fei&&r.registration_key==='79431'&&r.registration_number==='8043723'&&
      r.address_type_as_filed==='F'&&r.country==='FR'&&r.logical_record_including_header===29207);
    const field=hit[0], witness=witnesses[0];
    if(point&&point.anchorId===fei&&field?.kind==='facility'&&hit.length===1&&witnesses.length===1&&
      facilityArchive.sha256===point.anchorSha256&&facilityArchive.member==='Registration.txt'&&
      point.anchorLocator==='Registration.txt · logical record 29207 including header'&&field.fei===fei&&
      field.locator==='Registration.txt, record 29207 (header included)'&&field.name==='Diagnostica Stago - Gennevilliers'&&
      witness.address_line_1==='125 avenue Louis Roche'&&witness.address_line_2===''&&
      witness.locality_as_filed==='Gennevilliers Hauts-de-Seine'&&witness.postal_code_as_filed==='92230'){
      rows.push(display(point,origin,'FDA FEI '+fei+' · registration key 79431',field.name,
        'The blank-suffix civic key matches that filed address only. No French SIRET, separate building, or operating-site equivalence is inferred.'));
    }
  }
  return rows;
}
