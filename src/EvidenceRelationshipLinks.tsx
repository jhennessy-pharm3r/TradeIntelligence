import type {ReciprocalEvidenceLink} from './organization-analytics';

export function EvidenceRelationshipLinks({links,originId}:{
  links:readonly ReciprocalEvidenceLink[];originId:string;
}){
  if(!links.length)return null;
  return <div aria-label="Related source evidence">
    {links.map(link=><p key={link.claimId}>
      <strong>Separate reported role:</strong>{' '}
      <a data-finding-opener={'organization-reciprocal:'+originId+':'+link.claimId} href={link.href}>{link.title}</a>.
      <small>{link.source.publisher} · {link.source.locator}. This release links the filing to this separate {link.assertion}.</small>
      <small>{link.outsideFilter?'Outside current filters · opens the exact filing.':'Open the exact filing without your search terms.'} This link does not establish current ownership, a verified site, or an external partner.</small>
    </p>)}
  </div>;
}
