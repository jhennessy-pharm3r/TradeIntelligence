import {selectClaimMetric} from './intelligence-metrics.ts';
import {selectFacilityEvidence} from './fda-facility-evidence.ts';
import {summarizeEvidence, type Claim,type Route,type Topic} from './model.ts';

type Answer={summary:string;metric:string};
const n=(value:number,singular:string,plural:string)=>value+' '+(value===1?singular:plural);
const noMatch='No matches in this evidence view';

// Only count identifiers at their documented grain. Supplemental reads never
// modify the canonical evidence, source, or CSV counters.
export function executiveQuestionCohorts(visible:Claim[],route:Route):Record<Topic,Answer>{
  const scoped=!!(route.q||route.jurisdiction);
  const of=(topic:Topic)=>visible.filter(row=>row.topic===topic);
  const organization=of('organization');
  const exactFeis=new Set(selectFacilityEvidence({...route,page:'organization',record:''})
    .filter(row=>row.kind==='facility').map(row=>row.fei)).size;
  const products=of('products');
  const refs=selectClaimMetric('catalogue-ref-strings',products).value;
  const partnerCount=selectClaimMetric('qualifying-external-roles',visible).value;
  const assessments=of('regulation');
  const {refusalLines,sources}=summarizeEvidence(visible);
  return {
    organization:exactFeis?{
      summary:'Inspect exact FDA filed address records and separate evidence of group ownership. An FDA establishment ID does not establish a currently operating site.',
      metric:n(exactFeis,'filed FDA establishment ID','filed FDA establishment IDs'),
    }:{
      summary:organization.length?'Inspect corporate and facility findings in this view. They do not establish a complete operating footprint.':
        'No organization evidence matches this view. That does not show an entity or site is absent.',
      metric:organization.length?n(organization.length,'organization finding','organization findings'):noMatch,
    },
    products:refs?{
      summary:'Browse catalogue passports and their source editions. A reference string is not a unique product, market authorization or documented formulation.',
      metric:n(refs,'documented catalogue REF string','documented catalogue REF strings'),
    }:{
      summary:products.length?'Read applicable regulatory, device identity or product records. They do not establish catalogue or sales coverage.':
        'No matching published product evidence in this view. Product, market and material coverage is incomplete.',
      metric:products.length?n(products.length,'product evidence record','product evidence records'):noMatch,
    },
    trade:{
      summary:refusalLines?'Read the FDA’s reported manufacturer and source lines. Shipment volumes, routes and refusal rates are not measured.':
        'No matching FDA refusal lines in this view. Archive coverage remains incomplete; this does not show an absence of shipments or refusals.',
      metric:refusalLines?n(refusalLines,'FDA refusal line','FDA refusal lines'):noMatch,
    },
    partners:{
      summary:partnerCount?'Review documented external commercial roles, distinct from group entities and unclassified role evidence.':
        'No verified external partner is shown. An importer or manufacturer role alone does not establish legal independence.',
      metric:partnerCount?n(partnerCount,'verified external role','verified external roles'):'Not assessed',
    },
    regulation:{
      summary:assessments.length?'Read the published regulatory findings and check their scope before applying them to a transaction.':
        'No company-specific assessment is published in this view. The separate hypothetical U.S. evidence check cannot determine compliance.',
      metric:assessments.length?n(assessments.length,'regulatory evidence record','regulatory evidence records'):'Not assessed',
    },
    evidence:{
      summary:scoped?'Inspect the sources contributing to the filtered findings. Source references do not measure coverage of the enterprise.':
        'Inspect the source facts, dates and limits behind the published findings. Supplemental readers remain separate.',
      metric:sources?n(sources,'contributing public source','contributing public sources'):noMatch,
    },
  };
}
