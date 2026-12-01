export const corporateKinds = {
  'ownership-history':'Stago Group ownership milestones',
  acquisition:'Acquisitions',
  merger:'Mergers',
  subsidiary:'Subsidiaries',
  'group-affiliation':'Other group affiliations',
  'historical-name':'Historical names',
  'distribution-history':'Distribution history',
  'market-operations':'Market operations',
} as const;
export type CorporateKind = keyof typeof corporateKinds;
export type CorporateProfile = {kind:CorporateKind; date:string|null; through:string|null};

export const roleActors = {
  'tcoag-de':'Tcoag Deutschland GmbH','stago-fr':'Diagnostica Stago S.A.S.',
  'sd-innovation':'SD Innovation S.A.S.','medigroup-vn':'Medigroup Vietnam Co., Ltd.',
} as const;
export const rolePolicy = {
  'partner-tcoag-makes-00801': {
    relationshipId:'lemgo-makes-00801', actorId:'tcoag-de', counterpartyId:null,
    affiliation:'stago-group', affiliationEntityId:'tcoag-de', affiliationClaimId:'org-tcoag-de', sourceId:'vn-declaration-632785', ref:'00801', jurisdiction:'VN', observedAs:'filing', observedOn:'2026-04-29', validFrom:null, validUntil:null,
  },
  'partner-stago-owns-device-00801': {
    relationshipId:'stago-device-owner-00801', actorId:'stago-fr', counterpartyId:null,
    affiliation:'stago-group', affiliationEntityId:'stago-fr', affiliationClaimId:'org-stago-fr', sourceId:'vn-declaration-632785', ref:'00801', jurisdiction:'VN', observedAs:'filing', observedOn:'2026-04-29', validFrom:null, validUntil:null,
  },
  'partner-sd-makes-58832': {
    relationshipId:'frouard-makes-58832', actorId:'sd-innovation', counterpartyId:null,
    affiliation:'unverified', affiliationEntityId:'sd-innovation', affiliationClaimId:null, sourceId:'vn-declaration-651213', ref:'58832', jurisdiction:'VN', observedAs:'filing', observedOn:'2026-05-26', validFrom:null, validUntil:null,
  },
  'partner-stago-distributes-aggregometer': {
    relationshipId:'stago-distributes-sd-aggregometer', actorId:'stago-fr', counterpartyId:'sd-innovation',
    affiliation:'unverified', affiliationEntityId:'sd-innovation', affiliationClaimId:null, sourceId:'sd-aggregometer', ref:'', jurisdiction:null, observedAs:'source-update', observedOn:'2019-08-01', validFrom:null, validUntil:null,
  },
  'role-medigroup-authorization-2024': {
    relationshipId:'medigroup-authorization-2024', actorId:'medigroup-vn', counterpartyId:'stago-fr',
    affiliation:'unverified', affiliationEntityId:'medigroup-vn', affiliationClaimId:null, sourceId:'vn-annex-70516871', ref:'', jurisdiction:'VN', observedAs:'letter', observedOn:'2024-10-25', validFrom:null, validUntil:'2025-12-31',
  },
  'role-medigroup-submits-00801': {
    relationshipId:'medigroup-00801-2026', actorId:'medigroup-vn', counterpartyId:null,
    affiliation:'unverified', affiliationEntityId:'medigroup-vn', affiliationClaimId:null, sourceId:'vn-declaration-632785', ref:'00801', jurisdiction:'VN', observedAs:'filing', observedOn:'2026-04-29', validFrom:null, validUntil:null,
  },
} as const;
export type Affiliation = 'stago-group'|'unverified'|'external-verified';
export type RoleProfile = {
  actor:string; counterparty:string|null; affiliation:Affiliation; affiliationSubject:string; affiliationClaimId:string|null;
  observedOn:string|null; observedAs:'filing'|'source-update'|'letter'; validFrom:string|null; validUntil:string|null;
};
// An external listing needs separately reviewed, positively documented non-group status.
// No current role rows meet that test; a distinct name, registration number or commercial role is insufficient.
export const roleTopic = (affiliation:Affiliation) =>
  affiliation==='stago-group'?'organization':affiliation==='external-verified'?'partners':'evidence';

export const corporatePolicy = {
  'stago-former-us-name':{kind:'historical-name',date:'1985',through:'2000',sourceId:'stago-history-us'},
  'org-stago-us':{kind:'subsidiary',date:'1985',through:null,sourceId:'stago-history-us'},
  'org-biocytex':{kind:'acquisition',date:'1994',through:null,sourceId:'stago-ato'},
  'org-synapse':{kind:'acquisition',date:'2009',through:null,sourceId:'stago-ato'},
  'org-hemosonics':{kind:'acquisition',date:'2017',through:null,sourceId:'stago-ato'},
  'org-dsrv':{kind:'group-affiliation',date:null,through:null,sourceId:'stago-group'},
  'org-agro-bio':{kind:'group-affiliation',date:null,through:null,sourceId:'stago-group'},
  'org-trinity-coagulation-assets':{kind:'acquisition',date:'2010-04',through:null,sourceId:'sec-trinity-2013',jurisdiction:null,locator:'Form 20-F, Item 10, p. 49, coagulation product line divestiture'},
  'org-stago-fr':{kind:'group-affiliation',date:null,through:null,sourceId:'stago-group'},
  'org-tcoag-de':{kind:'subsidiary',date:null,through:null,sourceId:'tcoag-subsidiaries'},
  'org-tcoag-ie':{kind:'group-affiliation',date:'2010',through:null,sourceId:'stago-milestones'},
  'org-stago-instruments-merger':{kind:'merger',date:'2007-04-30',through:null,sourceId:'legifrance-17ve00250'},
} as const;
