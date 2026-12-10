import type {Route} from '../model';
import data from './uic-stago-star-max.json';

const {award,filingRows}=data;
const norm=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const buyerQueries=new Set(['uic','university of illinois chicago','university of illinois at chicago','university of illinois system']);
const modelQueries=new Set(['star max','sta-r max','sta r max','stago star max']);
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const df=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'});
const date=(iso:string)=><time dateTime={iso}>{df.format(new Date(iso))}</time>;

export function UicStagoStarMax({route,href}:{route:Route;href:(target:Route)=>string}){
  const isOrg=route.page==='organization';
  if((!isOrg&&route.page!=='products')||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
  const q=norm(route.q);
  const target=(page:'products'|'organization',query:string)=>href({...route,page,q:query,jurisdiction:'US'});
  if(isOrg&&!q&&route.jurisdiction==='US')return <p><a href={target('organization',award.id)}>Review the University of Illinois Chicago STAR Max supplies award</a></p>;
  const buyer=buyerQueries.has(q),showAward=q===norm(award.id)||(isOrg?buyer:modelQueries.has(q));
  const rows=isOrg?filingRows.filter(row=>buyer||q===norm(row.id)):[];
  if(!showAward&&!rows.length)return null;
  return <section className="ledger" aria-labelledby="uic-stago-title">
    <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="uic-stago-title">University of Illinois: Stago procurement</h2>
    {showAward&&<article className="catalogue-reader" aria-labelledby="uic-stago-award">
      <h3 id="uic-stago-award">{award.id} · STAR Max supplies and reagents</h3>
      <p>{award.buyer} named {award.vendor} in its {date(award.noticeDate)} exempt purchase award notice. The award covers supplies and reagents for <strong>{award.printedInstrumentCount} {award.printedModel} analyzers</strong>, not a purchase of two analyzers.</p>
      <dl><dt>Estimated award amount</dt><dd>{money.format(award.estimateCents/100)}</dd>
        <dt>Estimated period</dt><dd>{date(award.estimatedStart)} to {date(award.estimatedEnd)}</dd>
        <dt>Renewals in the notice</dt><dd>None listed</dd>
      </dl>
      <p>The notice says state approval can delay the award. It does not verify a signed agreement, exact variant, installation, delivery or spending.</p>
      <p><a href={award.source} target="_blank" rel="noreferrer">Illinois Higher Ed Bulletin award notice (new tab)</a> · {isOrg?<a href={target('products',award.id)}>Review the named model in Product 360</a>:<a href={target('organization',award.id)}>Review the award in Organization</a>}</p>
    </article>}
    {isOrg&&!buyer&&<p><a href={target('organization','University of Illinois System')}>Compare the separate University of Illinois System filings</a></p>}
    {!!rows.length&&<article className="catalogue-reader" aria-labelledby="uic-stago-filings">
      <h3 id="uic-stago-filings">Separate University of Illinois System filing rows</h3>
      <p>These rows are not joined to {award.id}. A similar amount is not a matching contract ID. The dates below are the report’s two date columns; the amounts are not payments.</p>
      <ul aria-label="Exact University of Illinois System filing rows">{rows.map(row=><li key={row.id}>
        <strong>{row.id}</strong> · {row.category} · {money.format(row.amountCents/100)} · {date(row.date1)} / {date(row.date2)} · <a href={row.source} target="_blank" rel="noreferrer">{row.report}, PDF page {row.page} (new tab)</a>
      </li>)}</ul>
      {!buyer&&<p><a href={target('organization',award.id)}>Review the separate {award.id} notice</a></p>}
    </article>}
  </section>;
}
