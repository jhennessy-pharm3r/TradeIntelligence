import {facilityArchive,selectFacilityEvidence} from '../fda-facility-evidence.ts';
import {selectMappedBusinessAddress} from '../mapped-business-address.ts';
import {routeHref,type Route} from '../model.ts';
import type {AtlasRow} from './geographic-atlas-model.ts';
import {frBanAtlasRows,frenchSirenePointId,frenchFeiPointId} from './fr-ban-address-atlas.ts';
import projection from './lemgo-display.runtime.json' with {type:'json'};

export const admittedAddressId=projection.id;
export const mappedAddressGeography={
  [admittedAddressId]:'DE',[frenchSirenePointId]:'FR',[frenchFeiPointId]:'FR',
} as const;
export const allowedMappedAddress=(id:string):string=>Object.hasOwn(mappedAddressGeography,id)?id:'';
export const mappedAddressCountry=(id:string)=>allowedMappedAddress(id)?mappedAddressGeography[id as keyof typeof mappedAddressGeography]:undefined;

export type AtlasPoint={
  id:string;label:string;latitude:number;longitude:number;publisher:string;minimumFocusZoom?:number;
};

function lemgoRows(route:Route,releaseHash:string):AtlasRow[]{
  const org={...route,page:'organization' as const,record:''};
  const anchor=selectFacilityEvidence(org).find(r=>r.id===projection.id);
  if(!anchor)return [];
  const detail={...org,jurisdiction:'US',record:anchor.id};
  const r=selectMappedBusinessAddress(detail,anchor,facilityArchive.sha256,releaseHash);
  if(!r||r.sourceCountry!==projection.country||
    r.point.oid!==projection.oid||r.source.archiveSHA256!==projection.sourceArchiveSHA256||
    r.point.crs!==projection.sourceCRS||r.point.easting!==projection.easting||r.point.northing!==projection.northing||
    r.point.horizontalAccuracyMetres!==null||projection.horizontalAccuracyMetres!==null)return [];
  const label=`${r.street} ${r.houseNumber}, ${r.municipality}`;
  return [{
    id:anchor.id,country:projection.country,label,role:'Mapped business address · not an operating site',
    grain:'One public official class A house-number point for one exact business address',
    publisher:r.source.publisher,date:r.source.secondaryDatasetRevision,dateLabel:'ALKIS secondary dataset revision',
    limit:'Class A is a house-number point within the publisher’s mapped building geometry. The display transformation is not field verification. Measured positional accuracy, occupancy, operations, site extent and hazard are unknown.',
    href:routeHref(detail),locator:`${r.source.member}, data record ${r.point.record.toLocaleString('en-US')} · ${r.point.oid} · FDA FEI ${anchor.fei}`,
    searchAliases:[anchor.fei,r.point.oid,r.municipality,r.street+' '+r.houseNumber,anchor.kind==='facility'?anchor.name:''],
    point:{id:anchor.id,label,latitude:projection.latitude,longitude:projection.longitude,publisher:r.source.publisher},
  }];
}

export function mappedAddressAtlasRows(route:Route,releaseHash:string):AtlasRow[]{
  return [...lemgoRows(route,releaseHash),...frBanAtlasRows(route,releaseHash)];
}
