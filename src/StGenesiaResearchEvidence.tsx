import type {Route} from './model';
import {selectStGenesiaResearch,stGenesiaResearch as evidence} from './st-genesia-research';

const heading='st-genesia-research-title';
export function StGenesiaResearchEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 const state=selectStGenesiaResearch(route);
 if(!state)return null;
 const filter=(country:string)=>href({...route,jurisdiction:country});
 return <section className="ledger" aria-labelledby={heading}>
  <p className="kicker">ST GENESIA · SUPPORTING PRODUCT EVIDENCE</p>
  <h2 id={heading} tabIndex={-1}>ST Genesia research evidence</h2>
  <p>Studies name the analyzer family, not a catalogue variant. Study sites, author affiliations and planned studies are kept separate. These records do not verify a purchase, installation, ongoing routine use or shipment.</p>
  <div className="catalogue-reader">
   {state.iberia&&<article aria-labelledby="st-genesia-iberia-title">
    <h3 id="st-genesia-iberia-title">Published Spain and Portugal study</h3>
    <p>The authors report measurements across 12 laboratories. Section 2.1 names nine centers in Spain and three in Portugal. The funding statement reports Stago study reagents and technical support, not a sale or installation.</p>
    <p><a href={'https://pmc.ncbi.nlm.nih.gov/articles/'+evidence.iberia.pmcid+'/'} target="_blank" rel="noreferrer">Read the publication, §2.1 Study Design</a> · <a href={'https://doi.org/'+evidence.iberia.doi} target="_blank" rel="noreferrer">{evidence.iberia.doi}</a></p>
    {!state.country&&<p><a href={filter('ES')} data-finding-opener="st-genesia:iberia-es" data-finding-destination={heading}>Show the nine Spanish centers</a> · <a href={filter('PT')} data-finding-opener="st-genesia:iberia-pt" data-finding-destination={heading}>Show the three Portuguese centers</a></p>}
    {state.country&&<p><a href={filter('')} data-finding-opener={'st-genesia:iberia-all:'+state.country} data-finding-destination={heading}>Show the study in both countries</a></p>}
    <p>{state.centers.length} named research centers in view</p>
    <ul aria-label="Named research centers">{state.centers.map(x=><li key={x.centerAsNamed}>
     {x.centerAsNamed} {'locationAsNamed' in x?' · '+x.locationAsNamed:''}
    </li>)}</ul>
   </article>}
   {state.france&&<article aria-labelledby="st-genesia-france-title">
    <h3 id="st-genesia-france-title">Separate French registry record</h3>
    <p>The registry lists {evidence.france.listedSites[0].facility} as its one site and reports completion on <time dateTime={evidence.france.actualCompletionAsFiled}>{evidence.france.actualCompletionAsFiled}</time>. No results were posted in the checked snapshot. This is not the Spain and Portugal study.</p>
    <p><a href={'https://clinicaltrials.gov/study/'+evidence.france.nctId} target="_blank" rel="noreferrer">Open ClinicalTrials.gov record {evidence.france.nctId}</a></p>
   </article>}
   {state.uk&&<article aria-labelledby="st-genesia-uk-title">
    <h3 id="st-genesia-uk-title">UK research summary</h3>
    <p>The summary reports ST Genesia research use and names {evidence.uk.sampleCollectionSiteAsNamed} as the sample collection site. It does not name the analyzer location.</p>
    <p><a href="https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/inherited-antithrombin-deficiency-v2/" target="_blank" rel="noreferrer">Read HRA study IRAS {evidence.uk.key} · REC {evidence.uk.ethicsReference}</a></p>
   </article>}
   {state.publication&&<article aria-labelledby="st-genesia-affiliations-title">
    <h3 id="st-genesia-affiliations-title">Separate published study: affiliations, not analyzer sites</h3>
    <p>The paper reports a single-center study. Its affiliations name {evidence.publication.namedAffiliations.join(' and ')}, but do not identify where the analyzer was located.</p>
    <p><a href={'https://pubmed.ncbi.nlm.nih.gov/'+evidence.publication.pmid+'/'} target="_blank" rel="noreferrer">Open NLM publication {evidence.publication.pmid}</a></p>
   </article>}
   {state.swissPlanning&&<article aria-labelledby="st-genesia-swiss-title">
    <h3 id="st-genesia-swiss-title">Swiss planning-stage listing</h3>
    <p>Inselspital Bern’s obstetrics department names ST Genesia in a planning-stage entry. The listing does not verify a study start or completed work.</p>
    <p><a href="https://frauenheilkunde.insel.ch/de/studien-und-forschung/studien-geburtshilfe" target="_blank" rel="noreferrer">Open Inselspital obstetrics studies · Bewilligungs-Phase</a></p>
   </article>}
  </div>
 </section>;
}
