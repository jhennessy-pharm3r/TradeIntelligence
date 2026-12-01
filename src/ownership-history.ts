import projection from '../lanes/b-parent/observations.json' with {type:'json'};
import type {Claim,Source} from './model.ts';

export const ownershipClaims = projection.claims as Claim[];
export const ownershipSources = projection.sources as Source[];
export const ownershipPrefix = 'org-stago-ownership-';
export const ownershipClaimIds = new Set(ownershipClaims.map(c=>c.id));
export const ownershipSourceIds = new Set(ownershipSources.map(s=>s.id));
