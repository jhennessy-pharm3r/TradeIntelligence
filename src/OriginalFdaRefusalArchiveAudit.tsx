import {useState} from 'react';
import type {Route} from './model.ts';
import later from '../lanes/g-2011-13-filed-fei/runtime.json';
import earlier from '../lanes/g-2002-06-filed-fei/runtime.json';
import middle from '../lanes/g-2007-10-filed-fei/runtime.json';
import fixed from '../lanes/g-2024-fixed-filed-fei/runtime.json';

const number=new Intl.NumberFormat('en-US');
const archives=[
  {period:'2002–2006',yearCount:'five',data:earlier},
  {period:'2007–2010',yearCount:'four',data:middle},
  {period:'2011–2013',yearCount:'three',data:later},
  {period:'2024–Oct 2026',yearCount:'three',data:fixed},
] as const;
type Period=(typeof archives)[number]['period'];

export function OriginalFdaRefusalArchiveAudit({route}:{route:Route}){
  if(route.page!=='trade'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='US'))return null;
  return <ArchiveDisclosure/>;
}

function ArchiveDisclosure(){
  const [period,setPeriod]=useState<Period>('2011–2013');
  const selected=archives.find(archive=>archive.period===period)??archives[2];
  const audit=selected.data;
  const control='control' in audit?audit.control:null;
  const isFixed='previouslyPublishedIrishControl' in audit;
  return <details>
    <summary>Original FDA Refusal Archives audit ({period})</summary>
    <p role="group" aria-label="Original archive period">
      {archives.map(({period:option})=><span key={option}>
        <button type="button" aria-pressed={period===option} onClick={()=>setPeriod(option)}>{option}</button>{' '}
      </span>)}
    </p>
    <p role="status">Selected original archive: <strong>{period}.</strong> Each period has its own cohort and totals.</p>
    <p>Two exact manufacturer FEI and name pairs were screened against one original U.S. FDA refusal archive. This fixed archive check has no country filter and does not change with your search.</p>
    <p><strong>{number.format(audit.rows)} unique source lines screened.</strong> Recorded refusal dates: <time dateTime={audit.archive.firstRefusalDate}>{audit.archive.firstRefusalDate}</time> to <time dateTime={audit.archive.lastRefusalDate}>{audit.archive.lastRefusalDate}</time>.</p>
    {isFixed&&<p><strong>Fixed file, not current or full October 2026 coverage.</strong> The latest recorded refusal date above is the cutoff for this check. Dates outside the file were not measured here.</p>}
    <ul aria-label="Original FDA refusal lines checked by year">{audit.years.map(({year,rows})=>
      <li key={year}>{year}{isFixed&&year===2026?' (through October 23)':''}: {number.format(rows)} source lines</li>)}</ul>
    <p>The two names below are from the later FDA <code>{audit.filed.member}</code> member, packaged <time dateTime={audit.filed.packaged}>{audit.filed.packaged}</time>. That is not a historical address or identity date.</p>
    <ul aria-label="Later FDA filed identities checked">{audit.filed.targets.map(t=>
      <li key={t.fei}>{t.name} · FEI {t.fei} · logical record {t.logicalRecord} (header included)</li>)}</ul>
    <p><strong>No exact match for either pair {isFixed?'in this fixed file':`in any of the ${selected.yearCount} years`}.</strong> There were also no same-FEI/different-name, same-name/different-FEI, or same-name/no-usable-FEI candidates for these exact names and FEIs. No historical address was joined.</p>
    {'unusableManufacturerFei' in audit&&<p><strong>{number.format(audit.unusableManufacturerFei)} source lines had no usable manufacturer FEI.</strong> A manufacturer FEI was zero or blank on those lines, so they cannot confirm or exclude an exact FEI/name match.</p>}
    {isFixed&&<p><strong>{number.format(audit.duplicateKeys)} duplicate source keys; {number.format(audit.unusableFeiRows)} unusable manufacturer FEIs.</strong> A usable FEI field is not independent proof of identity.</p>}
    {isFixed&&audit.previouslyPublishedIrishControl&&<p><strong>Previously published Irish refusal, control only.</strong> It was reproduced as a separate check, not a new refusal or one of the two screened identities.</p>}
    {control&&<p><strong>Existing Taverny refusal, control only.</strong> The separate <time dateTime={control.refusalDate}>{control.refusalDate}</time> row, data record {control.dataRow} (physical line {control.physicalLine} at the end of the record), reproduced the already published line. It is not a new refusal or one of the two screened identities.</p>}
    <p>This does not establish company-wide zero refusals, continuous historical identity, site operations, shipment counts, customs importer roles or a refusal rate. These exact period screens do not establish coverage in other archives.</p>
    <dl>
      <dt>Original archive member</dt><dd>{audit.archive.member} · CRC32 <code>{audit.archive.memberCrc32}</code></dd>
      <dt>Original ZIP SHA-256</dt><dd><code>{audit.archive.zipSha256}</code></dd>
      <dt>CSV member SHA-256</dt><dd><code>{audit.archive.memberSha256}</code></dd>
    </dl>
    <a href={audit.archive.url} target="_blank" rel="noreferrer">{isFixed?'Open official FDA rolling archive URL (file may differ; new tab)':'Open official FDA archive URL (new tab)'}</a>
  </details>;
}
