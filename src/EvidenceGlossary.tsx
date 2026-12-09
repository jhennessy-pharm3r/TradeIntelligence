import {routeHref,type Route} from './model';
import {sourcePolicy} from './source-policy';
import './evidence-glossary.css';

const reading = {
  refusals:'https://www.fda.gov/industry/fda-import-process/import-refusals',
  fei:'https://www.accessdata.fda.gov/scripts/feiportal/index.cfm?action=common.faq',
  listing:'https://www.fda.gov/medical-devices/consumers-medical-devices/are-there-fda-registered-or-fda-certified-medical-devices-how-do-i-know-what-fda-approved',
  udi:'https://www.fda.gov/medical-devices/unique-device-identification-system-udi-system/udi-basics',
  tariff:'https://www.usitc.gov/harmonized_tariff_information/hts/archive/list',
};
const notes=[
  {term:'FDA refusal line vs. a shipment',
    text:'One refusal line is one reported FDA record at the entry-line level. Counting lines does not count physical shipments, shipped quantity, or admitted entries. Without a comparable denominator, the app does not calculate refusal rates.',
    href:reading.refusals,label:'FDA: Import Refusals'},
  {term:'FDA Establishment Identifier (FEI) vs. a site',
    text:'An FEI identifies a firm or establishment in FDA’s systems. This app uses a dated address record to establish the address as reported. The identifier alone is not a physical site, coordinate, proof of activity, or corporate owner.',
    href:reading.fei,label:'FDA: FEI Portal FAQ'},
  {term:'Establishment registration, device listing and authorization',
    text:'Registration records identify an establishment as filed; listing records describe devices as filed. Neither proves approval, clearance, or authorization. A separately published 510(k) decision applies to its named submission; it does not establish a shipment, manufacturing activity, or current availability.',
    href:reading.listing,label:'FDA: Registration or listing is not authorization'},
  {term:'Manufacturer or device owner vs. an external partner',
    text:'A product filing can name a manufacturer or device owner for its own scope. That role does not prove either company ownership or trade. Trading Partners requires separate evidence that a legal entity is outside the Stago group for the applicable period; group entities and unknown affiliations are not counted.',
    href:sourcePolicy.get('vn-declaration-632785'),label:'Vietnam Ministry of Health: example device declaration'},
  {term:'UDI device identifier (DI) vs. catalogue reference (REF)',
    text:'The DI portion of a UDI identifies a labeler and a specific device version or model. A REF is the catalogue identifier as shown in a source edition. One REF can be reported on multiple DI records; one does not establish the other without a source match.',
    href:reading.udi,label:'FDA: UDI Basics'},
  {term:'Original bytes vs. an indexed record',
    text:'Original bytes checked means a file was retrieved and its SHA-256 fingerprint recorded for that version. Official indexed record means fields or page text were reviewed through an official index, without a verified original file. A first-party record can be reviewed without a file fingerprint. None of these labels establishes a right to redistribute the source.',
  },
  {term:'Historical tariff reference vs. a company match',
    text:'The reference shows selected statistical codes and published text from dated U.S. tariff schedule editions. The lookup has its own filters, does not link codes to Stago products or shipments, and does not state current duties or what is owed.',
    href:reading.tariff,label:'USITC: official historical tariff schedule archive'},
] as const;

export function EvidenceGlossary({route}:{route:Route}){
  const returnHref=routeHref({...route,page:'overview',record:''});
  return <section className="ledger evidence-glossary" aria-labelledby="evidence-glossary-title">
    <p className="kicker">EVIDENCE GUIDE</p>
    <h2 id="evidence-glossary-title">How to read the data</h2>
    <p>These definitions stay available even when the current filters match no records. They explain the evidence, not what is legally required.</p>
    <details>
      <summary>How the executive metrics are counted</summary>
      <dl>
        <dt>Documented findings</dt><dd>One count per published finding in the current search and jurisdiction view. A finding is what its cited source reports, not everything the source might imply.</dd>
        <dt>Public source records</dt><dd>One count per distinct source linked from those findings. Several findings can refer to one source.</dd>
        <dt>FDA refusal lines</dt><dd>Only findings labeled FDA refusal line in the current view. Not a total for shipments or a refusal rate.</dd>
        <dt>Archive coverage and separate readers</dt><dd>FDA archive coverage is based on the reviewed source groups and is not filtered. Supplemental reference and source readers are not added to the executive counts.</dd>
        <dt>Not assessed or no matches</dt><dd>Outside published coverage or the current filters. Neither means zero activity, no obligation, or compliance.</dd>
      </dl>
    </details>
    <details>
      <summary>Glossary: evidence types and limits</summary>
      <dl>{notes.map(note=><div key={note.term}>
        <dt>{note.term}</dt>
        <dd>{note.text}{'href' in note&&note.href&&<><br/><a href={note.href} target="_blank" rel="noreferrer">{note.label} (new tab)</a></>}</dd>
      </div>)}</dl>
    </details>
    <details>
      <summary>Why evidence may be missing</summary>
      <dl>
        <dt>National archive unavailable</dt>
        <dd>The Trade page names the FDA refusal archive periods unavailable for the pinned release. It reports narrower searches separately; they do not fill the national gaps. If a national file was recovered later, see the separate check under All or U.S. evidence. A missing archive is not evidence of zero refusals or shipments. <a href={routeHref({...route,page:'trade',record:''})}>Read FDA archive coverage</a>.</dd>
        <dt>External affiliation not verified</dt>
        <dd>A source can document a role without proving that the named company was outside the Stago group at the time. A published role remains a finding, but it does not count as a verified external partner. <a href={routeHref({...route,page:'partners',record:''})}>View Trading Partners</a>.</dd>
        <dt>Public source, reuse not verified</dt>
        <dd>Being able to read a source, verify its file or follow a link does not confirm that we can republish its contents. Material held out for that reason adds no published finding or source to the counts.</dd>
      </dl>
    </details>
    <p><a href={returnHref}>Back to Executive brief</a></p>
  </section>;
}
