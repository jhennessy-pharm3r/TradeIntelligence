import type {ReactNode} from 'react';
import type {Claim,Route} from './model';
import {corporateKinds,type CorporateKind} from './partner-policy';
import './product-passports.css';
import {ThrombinoscopeAcquisition} from './ThrombinoscopeAcquisition';
import {thrombinoscopeAcquisition} from './thrombinoscope-acquisition';

export function OrganizationStructure({claims,route,renderLink}:{claims:Claim[];route:Route;renderLink:(claim:Claim)=>ReactNode}){
  const categories=Object.entries(corporateKinds).map(([kind,label])=>({
    label,kind:kind as CorporateKind,
    rows:claims.filter(c=>c.corporateProfile?.kind===kind),
  }));
  const roles=claims.filter(c=>c.roleProfile?.affiliation==='stago-group');
  const acquisition=thrombinoscopeAcquisition(route);
  if(!categories.some(c=>c.rows.length)&&!roles.length&&!acquisition)return null;
  return <section className="passport-section" aria-labelledby="organization-structure-title">
    <header className="passport-header"><div><p className="kicker">CORPORATE STRUCTURE</p><h2 id="organization-structure-title">Group structure and history</h2>
    <p>Acquisitions, mergers, subsidiaries and historical names are separate evidence types. A historical event is not proof of today’s ownership.</p></div></header>
    <div className="passport-grid">{categories.filter(c=>c.rows.length).map(category=><article className="passport" key={category.kind} aria-label={category.label}>
      <h3>{category.label}</h3>{category.kind==='ownership-history'&&<p>Negotiation, competition authorization, and a reported purchase are different milestones. None establishes the exact legal closing date or immediate parent.</p>}<ul>{category.rows.map(c=><li key={c.id}>{renderLink(c)}<small>{c.corporateProfile?.date??'Date not stated'}{c.corporateProfile?.through?' to '+c.corporateProfile.through:''}</small></li>)}</ul>
    </article>)}
    {acquisition&&<ThrombinoscopeAcquisition evidence={acquisition}/>}
    {!!roles.length&&<article className="passport" aria-label="Group product roles"><h3>Group product roles</h3><ul>{roles.map(c=><li key={c.id}>{renderLink(c)}<small>{c.grain} · REF {c.relatedKey}</small></li>)}</ul></article>}
    </div>
  </section>;
}

export function FunctionalRoleDetails({claim,affiliationLink,asOf}:{claim:Claim;affiliationLink?:ReactNode;asOf:string}){
  const role=claim.roleProfile;
  if(!role)return null;
  const observedLabel={filing:'Filing date',letter:'Letter date','source-update':'Source page last updated'}[role.observedAs];
  return <section className="catalogue-reader" aria-labelledby="functional-role-title">
    <h4 id="functional-role-title">Documented role and affiliation</h4>
    <dl><dt>Actor</dt><dd>{role.actor}</dd>{role.counterparty&&<><dt>Named counterparty</dt><dd>{role.counterparty}</dd></>}
    <dt>{observedLabel}</dt><dd>{role.observedOn??'Not stated'}</dd>
    <dt>Term starts</dt><dd>{role.validFrom??'Not established'}</dd>
    <dt>Term ends</dt><dd>{role.validUntil??'Not established'}{role.validUntil&&role.validUntil<asOf?' (past term)':''}</dd>
    <dt>Trading Partners classification</dt><dd><strong>{role.affiliationSubject}:</strong> {role.affiliation==='stago-group'?'Stago group entity, not an external partner':role.affiliation==='external-verified'?'Verified external entity':'External affiliation not verified; evidence retained without a partner listing'}</dd></dl>
    {affiliationLink&&<p>See the separate affiliation evidence: {affiliationLink}</p>}
    <p>A product role or named counterparty does not establish a shipment, customs importer or a current contract.</p>
  </section>;
}
