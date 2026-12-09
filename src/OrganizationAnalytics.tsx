import {useMemo,useState} from 'react';
import type {Claim,Release,Route} from './model';
import {selectOrganizationAnalytics,type CorporateObservation,type ObservationDate,type OrganizationReference} from './organization-analytics';
import {EvidenceRelationshipLinks} from './EvidenceRelationshipLinks';
import './organization-analytics.css';
import {StagoCorporateFootprint} from './StagoCorporateFootprint';
import {OrganizationProcurement} from './organization-procurement/OrganizationProcurement';
import {UsStagoFederalAwards} from './organization-procurement/UsStagoFederalAwards';
import {UsStagoVaBridge} from './organization-procurement/UsStagoVaBridge';
import {UsStagoNamedAwards} from './organization-procurement/UsStagoNamedAwards';
import {UsTcoagPrimeContracts} from './organization-procurement/UsTcoagPrimeContracts';
import {HemoSonicsFederalAwards} from './organization-procurement/HemoSonicsFederalAwards';
import {FranceStagoPublicAwards} from './organization-procurement/FranceStagoPublicAwards';

function EvidenceLink({row,place}:{row:OrganizationReference;place:string}){
  return <span className="org-analytics-evidence"><a data-finding-opener={`org-analytics:${place}:${row.claimId}`} href={row.href}>{row.title}</a>
    {row.outsideFilter&&<small>Outside current filters · opens documented scope</small>}</span>;
}

function DateLabel({date}:{date:ObservationDate}){
  return <><strong>{date.value??'Not stated'}{date.through?' to '+date.through:''}</strong>
    <small>{date.meaning}{date.precision==='not stated'?'':' · '+date.precision+' precision'}</small></>;
}

export function OrganizationAnalytics({release,route,visible,hrefFor}:{
  release:Release;route:Route;visible:readonly Claim[];hrefFor?:(target:Route)=>string
}){
  // Timeline ordering is local; the verified evidence model depends only on the page scope.
  const view=useMemo(()=>selectOrganizationAnalytics(release,route,visible,hrefFor),[release,route,visible,hrefFor]);
  const [newestFirst,setNewestFirst]=useState(false);
  if(!view)return null;
  const {dated,undated,bands,affiliationObservations,addresses,roles,reciprocal}=view;
  const datedRows=newestFirst?dated.slice().reverse():dated;
  const years=dated.flatMap(row=>[row.date.value,row.date.through].flatMap(d=>d?[Number(d.slice(0,4))]:[]));
  const firstYear=years.length?Math.min(...years):0,lastYear=years.length?Math.max(...years):0;
  const left=(d:string)=>firstYear===lastYear?50:(Number(d.slice(0,4))-firstYear)/(lastYear-firstYear)*100;
  const max=Math.max(1,...bands.map(b=>b.count));
  return <section className="org-analytics" aria-labelledby="org-analytics-title">
    <header className="org-analytics-intro">
      <p className="kicker">ORGANIZATION ANALYTICS</p>
      <h2 id="org-analytics-title">What is documented about the group?</h2>
      <p>Corporate records, reported group roles and address evidence answer different questions. This is not a count of companies or operating sites.</p>
    </header>
    <div className="org-analytics-summary" aria-label="Organization evidence scope">
      <div><strong>{dated.length}</strong><span>Dated corporate records</span></div>
      <div><strong>{undated.length}</strong><span>Corporate records with no stated date</span></div>
      <div><strong>{addresses.length}</strong><span>Company-reported address records</span></div>
    </div>
    <p className="org-analytics-limit"><strong>Current direct legal parent: {view.currentDirectLegalParent.status}.</strong> Reported subsidiaries, affiliation, dated ownership events and product roles are not a verified legal hierarchy. A physical operating-site count is {view.physicalSiteCount.status}.</p>
    <div className="org-analytics-panels">
      <section aria-labelledby="org-analytics-timeline">
        <h3 id="org-analytics-timeline">Corporate evidence timeline</h3>
        <p>Markers use the reported year only. The table gives the actual date precision; a reported period is not continuous ownership.</p>
        {!!dated.length&&<div className="org-analytics-time-visual" aria-hidden="true">
          <div className="org-analytics-axis"><span>{firstYear}</span>{lastYear!==firstYear&&<span>{lastYear}</span>}</div>
          {datedRows.map(row=>{
            const start=left(row.date.value!);
            const end=row.date.through?left(row.date.through):start;
            return <div key={row.claimId} className="org-analytics-track">
              {end>start&&<i className="org-analytics-duration" style={{left:start+'%',width:(end-start)+'%'}}/>}
              <i className={`org-analytics-point org-analytics-${row.date.precision}`} style={{left:start+'%'}}/>
            </div>;
          })}
          <p className="org-analytics-date-key">○ Year · □ Month · ◇ Day · line = reported span</p>
        </div>}
        {(dated.length+undated.length)>0?<div className="org-analytics-table-wrap" role="region" aria-label="Corporate records table" tabIndex={0}>
          <table><caption>Corporate records in view</caption><thead><tr><th scope="col" aria-sort={newestFirst?'descending':'ascending'}>
            <button type="button" onClick={()=>setNewestFirst(!newestFirst)}>Date {newestFirst?'↓':'↑'}</button></th>
            <th scope="col">Observation and source</th></tr></thead>
            <tbody>{[...datedRows,...undated].map(row=><CorporateRow key={row.claimId} row={row}/>)}</tbody>
          </table>
        </div>:<p className="org-analytics-empty">No reviewed corporate records match these filters. This does not establish absence of corporate history.</p>}
      </section>
      <aside aria-labelledby="org-analytics-grains">
        <h3 id="org-analytics-grains">Types of corporate evidence</h3>
        <p>Each record contributes once in this view. Groups below count evidence records, not related entities.</p>
        {!!bands.length&&<ul className="org-analytics-bands" aria-label="Corporate observations by type">{bands.map(b=><li key={b.kind}>
          <span>{b.label}</span><strong>{b.count}</strong><span className="org-analytics-meter" aria-hidden="true"><i style={{width:(b.count/max*100)+'%'}}/></span>
        </li>)}</ul>}
        {!bands.length&&<p className="org-analytics-empty">No type breakdown for these filters.</p>}
      </aside>
    </div>
    <StagoCorporateFootprint release={release} route={route}/>
    <OrganizationProcurement route={route}/>
    <UsStagoFederalAwards route={route}/>
    <UsStagoVaBridge route={route}/>
    <UsStagoNamedAwards route={route}/>
    <UsTcoagPrimeContracts route={route}/>
    <HemoSonicsFederalAwards route={route}/>
    <FranceStagoPublicAwards route={route}/>
    <section className="org-analytics-relationships" aria-labelledby="org-analytics-relationships">
      <h3 id="org-analytics-relationships">Reported affiliations and address relationships</h3>
      <p>Links pair only the exact records already connected in release evidence. An address observation is not a verified site or ownership edge. External companies require separately verified status and are not listed here.</p>
      <div className="org-analytics-cohorts">
        <section aria-labelledby="org-analytics-affiliations">
          <h4 id="org-analytics-affiliations">Subsidiary and affiliation observations</h4>
          {affiliationObservations.length?<ul>{affiliationObservations.map(row=><li key={row.claimId}><EvidenceLink row={row} place="affiliations"/>
            <small>{row.typeLabel} · <DateLabel date={row.date}/></small>
            <EvidenceRelationshipLinks links={reciprocal.get(row.claimId)??[]} originId={row.claimId}/></li>)}</ul>:<p className="org-analytics-empty">No reviewed affiliation records in this view.</p>}
        </section>
        <section aria-labelledby="org-analytics-addresses">
          <h4 id="org-analytics-addresses">Company-reported address observations</h4>
          {addresses.length?<ul>{addresses.map(row=><li key={row.claimId}><EvidenceLink row={row} place="addresses"/><small>{row.source.publisher} · {row.source.locator}</small>
            <p>{row.finding}</p><EvidenceRelationshipLinks links={reciprocal.get(row.claimId)??[]} originId={row.claimId}/></li>)}</ul>:<p className="org-analytics-empty">No company-reported address records in this view. This is not an absence of facilities.</p>}
        </section>
        <section aria-labelledby="org-analytics-roles">
          <h4 id="org-analytics-roles">Documented group roles</h4>
          {roles.length?<ul>{roles.map(row=><li key={row.claimId}><EvidenceLink row={row} place="roles"/>
            <small>{row.roleLabel} · <DateLabel date={row.observed}/> · {row.source.publisher}</small>
            <p>Separate affiliation evidence: <EvidenceLink row={row.affiliation} place={'role-affiliation-'+row.claimId}/></p>
            {row.address&&<p>Exact related address record: <EvidenceLink row={row.address} place={'role-address-'+row.claimId}/></p>}
            {!row.address&&<p>No exact address reference in this role record.</p>}
          </li>)}</ul>:<p className="org-analytics-empty">No reviewed group roles match this view.</p>}
        </section>
      </div>
    </section>
  </section>;
}

function CorporateRow({row}:{row:CorporateObservation}){
  return <tr><td><DateLabel date={row.date}/></td>
    <td><EvidenceLink row={row} place="timeline"/><small>{row.typeLabel} · {row.source.publisher} · {row.source.locator}</small></td></tr>;
}
