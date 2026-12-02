import type {Claim,Route,Source} from './model';
import {hemosonicsCompletion} from './hemosonics-completion';

const DateValue=({date}:{date:string})=><time dateTime={date}>{date}</time>;

export function HemoSonicsCompletion({route,claim,source}:{route:Route;claim:Claim;source:Source}){
  const evidence=hemosonicsCompletion(route,claim,source);
  if(!evidence)return null;
  const {releaseAnchor:{year},statement,advisor}=evidence;
  return <section className="catalogue-reader" aria-labelledby="hemosonics-completion-title">
    <h4 id="hemosonics-completion-title">HemoSonics: dated completion statement</h4>
    <p><strong>Supporting source evidence.</strong> On <DateValue date={statement.announcedOn}/>, {statement.publisher} reported that {statement.groupAsNamed} said it had completed the acquisition of {statement.targetAsNamed}.</p>
    <dl>
      <dt>Existing Stago milestone</dt><dd>{year} (year only)</dd>
      <dt>Company statement date</dt><dd><DateValue date={statement.announcedOn}/> (announcement date)</dd>
      <dt>Exact legal closing or effective date</dt><dd>{statement.exactLegalClosingDate??'Not established'}</dd>
      <dt>Exact legal buyer vehicle</dt><dd>{statement.exactLegalBuyerVehicle??'Not established'}</dd>
      <dt>Location in the company source</dt><dd>{statement.locator}</dd>
    </dl>
    <p>{advisor.publisher} hosts a copy of the same dated announcement, not a second acquisition or independent legal closing confirmation. The year-only milestone is unchanged. These sources do not establish a direct parent, ownership percentage, current owner, operations or a site.</p>
    <details>
      <summary>Audit the completion statement sources</summary>
      <ul>
        <li><a href={statement.url} target="_blank" rel="noreferrer">Open the HemoSonics company statement (new tab)</a>
          <p>Two exact HTML captures of the same source fields. The page rendered differently across the two checks.</p>
          <ul>{statement.captures.map(capture=><li key={capture.sha256}>
            Captured <DateValue date={capture.capturedAtUtc}/> · SHA-256: <code>{capture.sha256}</code>
          </li>)}</ul>
        </li>
        <li><a href={advisor.url+'#page='+advisor.physicalPage} target="_blank" rel="noreferrer">Open the adviser’s hosted announcement, page {advisor.physicalPage} (new tab)</a>
          <p>{advisor.locator}. Captured <DateValue date={advisor.capture.capturedAtUtc}/> · SHA-256: <code>{advisor.capture.sha256}</code></p>
        </li>
      </ul>
      <p>Only attributed facts and source locations are shown. The original documents are not reproduced here.</p>
    </details>
  </section>;
}
