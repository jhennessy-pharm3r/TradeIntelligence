import type {Route} from './model.ts';
import audit from '../lanes/g-2011-13-filed-fei/runtime.json';

const number=new Intl.NumberFormat('en-US');

export function OriginalFdaRefusalArchiveAudit({route}:{route:Route}){
  if(route.page!=='trade'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='US'))return null;
  return <details>
    <summary>Original FDA Refusal Archives audit (2011–2013)</summary>
    <p>Two exact manufacturer FEI and name pairs were screened against one original U.S. FDA refusal archive. This fixed archive check has no country filter and does not change with your search.</p>
    <p><strong>{number.format(audit.rows)} unique source lines screened.</strong> Recorded refusal dates: <time dateTime={audit.archive.firstRefusalDate}>{audit.archive.firstRefusalDate}</time> to <time dateTime={audit.archive.lastRefusalDate}>{audit.archive.lastRefusalDate}</time>.</p>
    <ul aria-label="Original FDA refusal lines checked by year">{audit.years.map(({year,rows})=>
      <li key={year}>{year}: {number.format(rows)} source lines</li>)}</ul>
    <p>The two names below are from the later FDA <code>{audit.filed.member}</code> member, packaged <time dateTime={audit.filed.packaged}>{audit.filed.packaged}</time>. That is not a historical address or identity date.</p>
    <ul aria-label="Later FDA filed identities checked">{audit.filed.targets.map(t=>
      <li key={t.fei}>{t.name} · FEI {t.fei} · logical record {t.logicalRecord} (header included)</li>)}</ul>
    <p><strong>No exact match for either pair in any of the three years.</strong> There were also no same-FEI/different-name, same-name/different-FEI, or same-name/no-usable-FEI candidates for these exact names and FEIs. No historical address was joined.</p>
    <p><strong>Existing Taverny refusal, control only.</strong> The separate <time dateTime={audit.control.refusalDate}>{audit.control.refusalDate}</time> row, data record {audit.control.dataRow} (physical line {audit.control.physicalLine} at the end of the record), reproduced the already published line. It is not a new refusal or one of the two screened identities.</p>
    <p>This does not establish company-wide zero refusals, continuous historical identity, site operations, shipment counts, customs importer roles or a refusal rate. It does not resolve either missing national archive.</p>
    <dl>
      <dt>Original archive member</dt><dd>{audit.archive.member} · CRC32 <code>{audit.archive.memberCrc32}</code></dd>
      <dt>Original ZIP SHA-256</dt><dd><code>{audit.archive.zipSha256}</code></dd>
      <dt>CSV member SHA-256</dt><dd><code>{audit.archive.memberSha256}</code></dd>
    </dl>
    <a href={audit.archive.url} target="_blank" rel="noreferrer">Open official FDA archive URL (new tab)</a>
  </details>;
}
