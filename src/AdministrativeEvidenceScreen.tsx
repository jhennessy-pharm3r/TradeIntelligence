import {useState, type FormEvent} from 'react';
import {administrativeDateCoverage, administrativeOriginalIssuance, dataset, screenAdministrative, type Citation, type DateVersion, type EvidenceState, type Status} from '../lanes/f-administrative/screen.mjs';
import './fda-role-screen.css';

const stateLabels: Record<EvidenceState,string> = {
  'unknown':'Missing / unknown',
  'reported-present':'Reported available for review',
  'different-record':'Only a different kind of record is available',
  'conflicting':'Records conflict',
};
const headings: Record<Status,string> = {
  'not-assessed':'Scenario not assessed',
  'evidence-conflict':'Resolve conflicting evidence',
  'evidence-incomplete':'Evidence is incomplete',
  'reported-complete-for-review':'Selected evidence reported available',
  'specialist-only':'Specialist review only',
};
const labels: Record<string,string> = {
  topicId:'Evidence topic', jurisdiction:'Jurisdiction', date:'Scenario date',
  scope:'Scenario scope', unsupportedInput:'Unrecognized answers or evidence fields',
};
const sources = new Map(dataset.sources.map(source => [source.id, source]));

function SourceDetails({sourceId, locator, summary, version}: Citation & {version:DateVersion}){
  const observed=version.kind==='editorial-observation'&&version.sourceId===sourceId?version.observation:null;
  const contextOnly=version.kind==='editorial-observation'&&!observed;
  const source = sources.get(sourceId);
  if (!source) return null;
  return <li>
    {summary&&<><span>{summary}</span><br/></>}
    <span>{source.publisher} · {locator}</span>
    <br/><span>{observed?`eCFR text observed on ${observed.observedOn}.`:
      `${contextOnly?'FDA context only, not used to date the selected rule text. ':''}Captured ${source.capturedOn}.`}
    {source.displayedVintage&&' Agency page date: '+source.displayedVintage+'.'}</span>
    <br/><a href={observed?.auditUrl??source.url} target="_blank" rel="noreferrer">{source.title} (new tab)</a>
  </li>;
}

export function AdministrativeEvidenceScreen(){
  const [answers,setAnswers] = useState({topicId:'',jurisdiction:'',scope:'',date:''});
  const [facts,setFacts] = useState<Record<string,string>>({});
  const [result,setResult] = useState<ReturnType<typeof screenAdministrative>>();
  const topic = dataset.topics.find(t => t.id===answers.topicId);
  const versions=administrativeDateCoverage(answers.topicId);
  function change(key:keyof typeof answers,value:string){
    setAnswers(a => key==='topicId'?{...a,topicId:value,date:''}:{...a,[key]:value});
    if(key==='topicId')setFacts({});
    setResult(undefined);
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    setResult(screenAdministrative({...answers,facts}));
  }
  const originalIssuance=result?.version?administrativeOriginalIssuance(result.topicId):undefined;
  const resultTopic = dataset.topics.find(t => t.id===result?.topicId);
  const issues = [...new Set([...(result?.missing??[]),...(result?.outside??[])])];
  return <section className="ledger fda-screen" aria-labelledby="admin-evidence-screen-title">
    <p className="kicker">U.S. ADMINISTRATIVE REFERENCE</p>
    <h2 id="admin-evidence-screen-title">What does the evidence establish?</h2>
    <p>Check which records are available for a hypothetical ordinary, nonhazardous medical device. The screen never uses Stago records, searches or filters as answers. No answers are sent or saved.</p>
    <details>
      <summary>Open the administrative evidence screen</summary>
      <form onSubmit={submit} autoComplete="off">
        <fieldset><legend>Hypothetical scenario only</legend><div className="screen-grid">
          <label>Evidence topic<select value={answers.topicId} onChange={e=>change('topicId',e.target.value)}>
            <option value="">Select an evidence topic</option>
            {dataset.topics.map(t=><option key={t.id} value={t.id}>{t.authority}: {t.label}</option>)}
          </select></label>
          <label>Jurisdiction<select value={answers.jurisdiction} onChange={e=>change('jurisdiction',e.target.value)}>
            <option value="">Unknown / not entered</option>
            <option value="US">United States</option><option value="other">Outside the United States</option>
          </select></label>
          <label>Scenario scope<select value={answers.scope} onChange={e=>change('scope',e.target.value)}>
            <option value="">Unknown / not entered</option>
            <option value="hypothetical-ordinary-nonhazardous-device">Hypothetical ordinary, nonhazardous medical device</option>
            <option value="other">Actual product, different scope or scope unknown</option>
          </select></label>
          <label>Scenario date<input type="date" value={answers.date} onChange={e=>change('date',e.target.value)}/></label>
        </div></fieldset>
        {topic&&<>
          <p>{topic.scope}</p>
          <p data-admin-date-coverage>Covered dates only: {versions.map(v=>v.date).join(', ')}.
            {versions[0]?.kind==='editorial-observation'?' These are separate checks of the regulation text, not a continuous legal effective period.':' The agency-page capture day is not an effective date.'}</p>
          <fieldset><legend>Evidence in this hypothetical scenario</legend><div className="screen-grid">
            {topic.checks.map(c=><label key={c.id}>{c.label}
              <select value={facts[c.id]??'unknown'} onChange={e=>{const value=e.target.value;setFacts(previous=>({...previous,[c.id]:value}));setResult(undefined);}}>
                {Object.entries(stateLabels).map(([value,name])=><option key={value} value={value}>{name}</option>)}
              </select>
            </label>)}
          </div></fieldset>
        </>}
        <div className="screen-actions">
          <button type="submit">Review evidence gaps</button>
          <button type="button" onClick={()=>{setAnswers({topicId:'',jurisdiction:'',scope:'',date:''});setFacts({});setResult(undefined);}}>Reset evidence answers</button>
        </div>
      </form>
      <div aria-live="polite">
        {result&&<div className="detail screen-result">
          <h3>{headings[result.status]}</h3>
          {issues.length>0&&<ul aria-label="Missing or unsupported scenario inputs">{issues.map(issue=><li key={issue}>{labels[issue]}{issue==='date'&&topic?' (choose a covered date for this topic)':''}</li>)}</ul>}
          {resultTopic&&result.version&&result.checks.length>0&&<>
            {result.version.kind==='editorial-observation'?<div aria-label="Matched source version">
              <p>Matched text on <time dateTime={result.version.date}>{result.version.date}</time> (eCFR editorial observation).
                A continuous effective interval for the reviewed text has not been verified.</p>
              <details>
                <summary>Audit this source version</summary>
                <dl><dt>Retrieved</dt><dd>{result.version.capturedOn}</dd>
                  <dt>Original XML bytes</dt><dd>{result.version.observation.byteCount.toLocaleString('en-US')}</dd>
                  <dt>Original SHA-256</dt><dd style={{overflowWrap:'anywhere'}}>{result.version.observation.sha256}</dd></dl>
                <a href={result.version.observation.originalUrl} target="_blank" rel="noreferrer">Dated eCFR original XML (new tab)</a>
                {result.version.annualEdition&&<p>Independently matched against the official CFR annual edition revised as of {result.version.annualEdition.editionDate}.
                  {' '}<a href={result.version.annualEdition.url} target="_blank" rel="noreferrer">GovInfo annual edition (new tab)</a> · {result.version.annualEdition.locator}.
                  {' '}This revision date is not an effective or publication day of the provision.</p>}
                {originalIssuance&&<p>The original FDA rule was published <time dateTime={originalIssuance.publishedOn}>{originalIssuance.publishedOn}</time>.
                  It stated an effective date of <time dateTime={originalIssuance.statedEffectiveOn}>{originalIssuance.statedEffectiveOn}</time>.
                  That date belongs to the original issuance, not a verified effective interval for the text reviewed here.
                  {' '}<a href={originalIssuance.url} target="_blank" rel="noreferrer">Federal Register original (new tab)</a> · {originalIssuance.dateLocator}; {originalIssuance.sectionLocator}.</p>}
                {!originalIssuance&&<p>The provision’s original effective date has not been verified in this checklist.</p>}
              </details>
            </div>:<p>Agency reference captured <time dateTime={result.version.date}>{result.version.date}</time>. Not a regulation-version date.</p>}
            <p>The result reflects only your hypothetical answers. It does not verify the records or decide compliance, authorization, classification, duties, permits or any shipment.</p>
            <ul aria-label="Selected evidence checks">
              {result.checks.map(r=>{
                const check=resultTopic.checks.find(c=>c.id===r.id);
                return check&&<li key={r.id}><strong>{check.label}: {stateLabels[r.state]}</strong><p>{check.boundary}</p>
                  <ul>{check.citations.map(c=><SourceDetails key={c.sourceId+c.locator} version={result.version!} {...c}/>)}</ul>
                </li>;
              })}
            </ul>
          </>}
        </div>}
      </div>
    </details>
    <details className="screen-result">
      <summary>Topics reserved for specialist review</summary>
      <p>No applicability, classification, transport, permit or trade-restriction assessment is made for these topics. The links identify authorities; a qualified specialist must determine the relevant authority and scope.</p>
      <ul>{dataset.referrals.map(r=>{
        const source=sources.get(r.sourceId);
        return source&&<li key={r.id}>
          <strong>{r.label}: Not assessed</strong> · <a href={source.url} target="_blank" rel="noreferrer">{source.publisher} overview (new tab)</a>
          <br/><span>{r.locator} · Captured <time dateTime={source.capturedOn}>{source.capturedOn}</time></span>
        </li>;
      })}</ul>
    </details>
  </section>;
}
