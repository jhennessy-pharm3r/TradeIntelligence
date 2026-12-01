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
export type UdiScope = {brand:string; model:string; catalogNumber:string; labeler:string; issuingAgency:string; publicRecordKey:string; publicVersionDate:string};
export const udiId = (di:string) => 'gudid-'+di;
export const udiUrl = (di:string) => 'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di;
export const udiLocator = 'Lookup API: gudid.device, Primary identifier and public record fields';
export function udiScope(row: typeof accessGudiD[keyof typeof accessGudiD]):UdiScope {
  return {brand:row.b,model:row.model,catalogNumber:row.catalog,labeler:row.labeler,issuingAgency:row.agency,
    publicRecordKey:row.recordKey,publicVersionDate:row.publicVersionDate};
}
