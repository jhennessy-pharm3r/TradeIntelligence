import type {Claim,Source} from './model.ts';

// Independently reviewed factual allowlist. No raw source payload is shipped.
export const accessGudiD = {
  "03607450000030": {
    "di": "03607450000030",
    "b": "STA Coag Expert®",
    "model": "V8",
    "catalog": "87111",
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "57e84874-be8c-49d2-95c0-5a167427e574",
    "recordPublished": "2022-12-09",
    "publicVersionDate": "2022-12-19",
    "sha256": "4992c828bce7d148ed95b02f336ebe62a9c17d498d076937b8da8d6851cd7c48"
  },
  "03607450000047": {
    "di": "03607450000047",
    "b": "Coag.One server license",
    "model": "V8",
    "catalog": "86765",
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "25671578-699e-491f-8bb0-0eddaa3688eb",
    "recordPublished": "2022-12-09",
    "publicVersionDate": "2022-12-19",
    "sha256": "1fa75632a14f7be3b3997e4bbecbda196d68a9e2a7ffeeb005aa0a835a7ee674"
  },
  "03607450867657": {
    "di": "03607450867657",
    "b": "Coag.One server license",
    "model": "V7",
    "catalog": "86765",
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "9426bea3-7492-48c8-9f9d-a37a78e03b49",
    "recordPublished": "2022-12-09",
    "publicVersionDate": "2022-12-19",
    "sha256": "cf78c5567183327fe3ac6b3b5ccff904a7d6c64ed91390c96d07f0a1a1ae264c"
  },
  "03607450871111": {
    "di": "03607450871111",
    "b": "STA Coag Expert®",
    "model": "V7",
    "catalog": "87111",
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "aa92c69b-52aa-48df-a33b-7fd4db4000b3",
    "recordPublished": "2022-12-09",
    "publicVersionDate": "2022-12-19",
    "sha256": "35ccf2578027b4ccc59675ba8155563e919411801d39c55f194a86b3ed4013ea"
  }
} as const;

// Minimum public projection of the reviewed #85 receipt; the builder checks its exact derivation.
export const accessGudiDEquipment = {
  "03607450589900": {
    "di": "03607450589900",
    "b": "STA Compact Max®",
    "model": "58990",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "e3cceeea-2c45-4ce7-9b7b-feb99bb9ca4b",
    "recordPublished": "2016-09-15",
    "publicVersionDate": "2024-01-22",
    "publicVersionNumber": 5,
    "retrievedAt": "2026-12-02",
    "sha256": "675901a437e49da8ccb372df666eb7b0127993009dfcd7cf8e96a1e712420014"
  },
  "03607450590265": {
    "di": "03607450590265",
    "b": "STA R Max®",
    "model": "59026",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "d6ff690a-4515-4d03-93c8-3e084dcccd9f",
    "recordPublished": "2018-10-30",
    "publicVersionDate": "2023-08-02",
    "publicVersionNumber": 3,
    "retrievedAt": "2026-12-02",
    "sha256": "965094df748e7d50c6def9b3ecf3dac067cf304d44128ce526179e8e415584db"
  },
  "03607450590135": {
    "di": "03607450590135",
    "b": "STA R Max®",
    "model": "59013",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "c16c4828-7b0c-4239-8162-085c94c8c963",
    "recordPublished": "2016-09-15",
    "publicVersionDate": "2022-09-16",
    "publicVersionNumber": 4,
    "retrievedAt": "2026-12-02",
    "sha256": "0f648739ea88ff779cd2cfacba77a7a22b144d2ab34359ccf63887fc1e6f2093"
  },
  "03607450581041": {
    "di": "03607450581041",
    "b": "STA Satellite®",
    "model": "58104",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "9449a7e5-6de9-4029-899b-c844c0166d14",
    "recordPublished": "2016-09-15",
    "publicVersionDate": "2022-09-16",
    "publicVersionNumber": 4,
    "retrievedAt": "2026-12-02",
    "sha256": "ac09dab13b6210f21345d9421d2e31300249d9fba075d57ee62fceb81dcb5761"
  }
} as const;

export const equipmentReceiptPin = {
  commit:'0fb84ea7fb6e3c8b3e9b431e5d286f937a1acbe2',
  path:'lanes/d-i-accessgudid-equipment/receipt.json',
  sha256:'e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf',
} as const;
// Independent reviewed #111 identity cohort. Source option text is literal, not a configuration finding.
export const accessGudiDOptions = {
  "03607450589894": {
    "di": "03607450589894",
    "b": "STA Compact Max® (with cap piercing option)",
    "model": "58989",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "475d4cc6-524d-44c8-9970-0592ae27b50e",
    "recordPublished": "2016-09-15",
    "publicVersionDate": "2024-01-22",
    "publicVersionNumber": 5,
    "retrievedAt": "2026-12-02",
    "sha256": "174d013aa2e42d351214c1d35e1643340dd537a204693ba2b45906eca200850d"
  },
  "03607450590104": {
    "di": "03607450590104",
    "b": "STA R Max® (with cap piercing option)",
    "model": "59010",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "dcdcf756-fcf4-436d-9c2a-bf5031712dae",
    "recordPublished": "2016-09-15",
    "publicVersionDate": "2022-09-16",
    "publicVersionNumber": 4,
    "retrievedAt": "2026-12-02",
    "sha256": "78cb493f26f260240ba7901fd42b5f44cacc711332576ac7eb431a00ef5629cd"
  },
  "03607450590272": {
    "di": "03607450590272",
    "b": "STA R Max® (with cap piercing option)",
    "model": "59027",
    "catalog": null,
    "labeler": "DIAGNOSTICA STAGO",
    "agency": "GS1",
    "recordKey": "88533a1f-4c25-42b9-b2f0-8723bafad02a",
    "recordPublished": "2018-10-30",
    "publicVersionDate": "2023-08-02",
    "publicVersionNumber": 3,
    "retrievedAt": "2026-12-02",
    "sha256": "b4e18dc9bcf56e5cbb1a3023041b110d6042282eff8e412f52ba12e67fd1473c"
  }
} as const;

export const equipmentOptionReceiptPin = {
  commit:'d6b473a7df707305c2bc76778c5527e453aa23e4',
  path:'lanes/d-i-accessgudid-options/receipt.json',
  sha256:'e7e67439e67d32a77794544d38b4a4529d3c51bd4dd4235813e3844247fe56d2',
} as const;
export const udiReceiptPins=[equipmentReceiptPin,equipmentOptionReceiptPin] as const;
export const udiRecords = [...Object.values(accessGudiD),...Object.values(accessGudiDEquipment),...Object.values(accessGudiDOptions)];
type UdiRecord = {
  di:string; b:string; model:string; catalog:string|null; labeler:string; agency:string;
  recordKey:string; recordPublished:string; publicVersionDate:string; publicVersionNumber?:number;
  retrievedAt?:string; sha256:string;
};
export type UdiScope = {
  brand:string; model:string; catalogNumber:string|null; labeler:string; issuingAgency:string;
  publicRecordKey:string; publicVersionDate:string; publicVersionNumber?:number;
};
export const udiPrefix = 'gudid-';
export const udiId = (di:string) => udiPrefix+di;
export const udiUrl = (di:string) => 'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di;
export const udiRecordKeyUrl = (key:string) => 'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+key;
export const udiLocator = 'Lookup API: gudid.device, Primary identifier and public record fields';
export const udiPublisher = 'NLM AccessGUDID (FDA GUDID)';
export function udiScope(row:UdiRecord):UdiScope {
  return {brand:row.b,model:row.model,catalogNumber:row.catalog,labeler:row.labeler,issuingAgency:row.agency,
    publicRecordKey:row.recordKey,publicVersionDate:row.publicVersionDate,
    ...(row.publicVersionNumber===undefined?{}:{publicVersionNumber:row.publicVersionNumber})};
}
export function udiSource(row:UdiRecord):Source {
  return {id:udiId(row.di),title:'AccessGUDID primary DI '+row.di,publisher:udiPublisher,url:udiUrl(row.di),
    retrievedAt:row.retrievedAt??'2026-12-01',sha256:row.sha256,rights:'link-only',accessMethod:'original-bytes'};
}
export function udiClaim(row:UdiRecord):Claim {
  const id=udiId(row.di);
  const title=row.b+' '+row.model;
  const finding=row.catalog===null
    ?row.labeler+' reported '+row.b+', version or model '+row.model+', with primary DI '+row.di+'. The source catalogue number field is empty.'
    :row.labeler+' reported catalogue number '+row.catalog+' for '+title+' with primary DI '+row.di+'.';
  return {id,title,topic:'products',jurisdiction:'US',date:row.recordPublished,status:'documented',
    grain:'AccessGUDID primary DI',finding,
    limit:'A labeler-submitted U.S. identifier record is not a purchase, a shipment, a manufacturing site, a material or formulation claim, a premarket decision, or proof of current availability.',
    sourceId:id,locator:udiLocator,originalId:row.di,relatedKey:row.catalog??'',facilityClaimId:'',udiScope:udiScope(row)};
}
