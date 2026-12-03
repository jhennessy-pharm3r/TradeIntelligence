import us from '../../lanes/f-administrative/dated-reference.json' with {type:'json'};
import canada from '../../lanes/j-f-ca-licence-reader/runtime.json' with {type:'json'};

export const materialAssessmentVersion='public-material-evidence.v1';
export const referenceDate='2025-09-04';
const publicSourceUrl='https://www.gov.uk/government/publications/recycling-assessment-methodology-materials-and-outputs/recycling-assessment-methodology-assessing-materials';
const sourceKey='uk-defra-ordinary-packaging-examples';
const allowedPublisher='Department for Environment, Food & Rural Affairs';
const allowedTitle='Recyclability assessment methodology: assessing materials';
const allowedLicence='https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
const rawHash='ba91d8d3cbfe284e27d2a917a3c8c3fbd0ff33e14c358cc049c5eb5ee1c0c5b3';

export type MaterialClass='paperboard'|'polymer'|'glass'|'metal';
export type PublicMaterialSource={
  sourceId:string; title:string; publisher:string; publisherJurisdiction:string;
  url:string; sourceUpdatedDate:string; dateBasis:string;
  access:{kind:string;sha256:string;matchingBytes:boolean};
  reuse:{title:string;url:string;basis:string;attribution:string;separateLicenceOriginal:string};
};
export type PublicMaterialExample={
  materialId:string;canonicalName:string;abbreviation:string|null;materialClass:MaterialClass;packagingFamily:string;
  associationKind:'generic-published-example';evidenceStatus:'documented-reference';sourceId:string;
  locator:{section:string;anchor:string};sourceUpdatedDate:string;exactProductAssociation:null;
  regulatoryAssessment:'not-assessed';limit:string;
};

const examplesPolicy={
  'corrugated-cardboard':['Corrugated cardboard',null,'paperboard','Shipping packaging','classification','Paper and board: Classification'],
  'pet':['Polyethylene terephthalate','PET','polymer','Packaging bottles','plastic-rigids-reprocessing','Plastic (rigids): reprocessing'],
  'glass':['Glass',null,'glass','Bottles and jars','glass-classification','Glass: classification'],
  'aluminium':['Aluminium',null,'metal','Food tins','aluminium-classification','Aluminium: classification'],
  'steel':['Steel',null,'metal','Food tins','steel-classification','Steel: classification'],
} as const;
type MaterialId=keyof typeof examplesPolicy;

export type MaterialRecord={
  id:MaterialId;name:string;abbreviation:string|null;family:string;materialClass:MaterialClass;
  evidence:'known'|'unknown'|'conflicting';witness:Witness|null;
};
type Witness={id:string;publisher:string;title:string;locator:string;url:string;date:string;dateKind:string;scope:string};
type Input={jurisdiction:unknown;topic:unknown;date:unknown};
export type Jurisdiction='GB'|'US'|'CA';
export type Topic='material-reference'|'product-link'|'device-record'|'customs-record'|'specialist-only';
type Scenario={jurisdiction:Jurisdiction;topic:Topic;date:string};

export const jurisdictions=[['GB','United Kingdom'],['US','United States'],['CA','Canada']] as const;
export const topics=[
  ['material-reference','Published material example'],['product-link','Exact product association'],
  ['device-record','Ordinary device records'],['customs-record','Ordinary customs records'],
  ['specialist-only','Specialist topics · not assessed'],
] as const;
export type Outcome='documented-reference'|'source-context-only'|'insufficient'|'outside-scope'|'conflicting'|'not-assessed';
export const outcomeLabels:Record<Outcome,string>={
  'documented-reference':'Documented reference','source-context-only':'Source context only',
  'insufficient':'Insufficient evidence','outside-scope':'Outside source scope',
  'conflicting':'Evidence conflict','not-assessed':'Not assessed',
};

export const dateOptions=[
  [referenceDate,'4 Sep 2025 · UK source update'],['2026-11-27','27 Nov 2026 · US observed text'],
  [canada.captureDateUtc,'2 Dec 2026 · CA reference capture'],
] as const;
const versionDays=new Set<string>(dateOptions.map(item=>item[0]));
const referenceLimit='Generic packaging example only. No exact product, organization, site, market or trade link is documented.';
const adminLimit='A dated administrative source was reviewed. It does not establish how any requirement applies to this example.';

function approvedSource(source:PublicMaterialSource|undefined){
  return source?.sourceId===sourceKey&&source.url===publicSourceUrl&&source.title===allowedTitle&&source.publisher===allowedPublisher&&
    source.publisherJurisdiction==='GB'&&source.sourceUpdatedDate===referenceDate&&source.dateBasis==='visible publisher update, not effective date'&&
    source.access?.kind==='original-bytes'&&source.access.sha256===rawHash&&source.access.matchingBytes===true&&
    source.reuse?.title==='Open Government Licence v3.0'&&source.reuse.url===allowedLicence&&
    source.reuse.separateLicenceOriginal==='not-retained-http-403';
}
export function preparePublicMaterials(examples:readonly PublicMaterialExample[],source?:PublicMaterialSource):MaterialRecord[]{
  if(!approvedSource(source))return [];
  const records:MaterialRecord[]=[];
  for(const key of Object.keys(examplesPolicy) as MaterialId[]){
    const sameId=examples.filter(item=>item?.materialId===key);
    if(!sameId.length)continue;
    const [name,abbr,kind,family,anchor,section]=examplesPolicy[key];
    const valid=(item:PublicMaterialExample)=>item.canonicalName===name&&item.abbreviation===abbr&&item.materialClass===kind&&
      item.packagingFamily===family&&item.locator?.anchor===anchor&&item.locator.section===section&&item.sourceId===sourceKey&&
      item.sourceUpdatedDate===referenceDate&&item.associationKind==='generic-published-example'&&item.evidenceStatus==='documented-reference'&&
      item.exactProductAssociation===null&&item.regulatoryAssessment==='not-assessed';
    const exact=sameId.filter(valid).length;
    // No unpinned or contradictory field is emitted, including locator, limit, or claimed affiliation.
    const evidence=exact===sameId.length?'known':exact===0?'unknown':'conflicting';
    const witness:Witness|null=evidence==='known'?{
      id:sourceKey,publisher:allowedPublisher,title:allowedTitle,locator:section,url:publicSourceUrl+'#'+anchor,
      date:referenceDate,dateKind:'Publisher update, not effective date',scope:referenceLimit,
    }:null;
    records.push({id:key,name,abbreviation:abbr,family,materialClass:kind,evidence,witness});
  }
  return records;
}

function scenario(input:Input):Scenario|null{
  const jurisdiction=jurisdictions.find(([key])=>key===input.jurisdiction)?.[0];
  const topic=topics.find(([key])=>key===input.topic)?.[0];
  return jurisdiction&&topic&&typeof input.date==='string'&&versionDays.has(input.date)?{jurisdiction,topic,date:input.date}:null;
}

function ordinarySource(s:Scenario):Witness[]{
  if(s.jurisdiction==='US'&&(s.topic==='device-record'||s.topic==='customs-record')){
    const ids=s.topic==='device-record'?['fda-registration','fda-510k']:['cbp-invoice'];
    return us.records.filter(item=>ids.includes(item.topicId)).flatMap(record=>{
      const observation=record.observations.find(o=>o.observedOn===s.date);
      return observation?[{
        id:record.sourceId,publisher:'U.S. Electronic Code of Federal Regulations',title:record.annualEdition.locator,
        locator:record.annualEdition.locator,url:observation.auditUrl,date:observation.observedOn,
        dateKind:'Exact editorial text observation, not an effective interval',scope:adminLimit,
      }]:[];
    });
  }
  if(s.jurisdiction==='CA'&&s.topic==='device-record'&&s.date===canada.captureDateUtc){
    return canada.audit.filter(item=>item.key==='law-s26.html'||item.key==='law-s44.html').map(item=>({
      id:item.key==='law-s26.html'?'ca-mdr-s26':'ca-mdr-s44',publisher:item.publisher,title:'Canadian device and establishment licence record types',
      locator:item.locator,url:item.url,date:canada.captureDateUtc,dateKind:'Reference capture, not validity or effective date',scope:adminLimit,
    }));
  }
  return [];
}

export type EvidenceRow={material:MaterialRecord;scenario:Scenario|null;outcome:Outcome;summary:string;missing:readonly string[];
  context:readonly Witness[];regulatoryAssessment:'not-assessed';effectiveFrom:null;effectiveThrough:null};
export function evaluateMaterialEvidence(material:MaterialRecord,input:Input):EvidenceRow{
  const s=scenario(input);
  const base={material,scenario:s,regulatoryAssessment:'not-assessed',effectiveFrom:null,effectiveThrough:null} as const;
  function result(outcome:Outcome,summary:string,missing:readonly string[]=[],context:readonly Witness[]=[]):EvidenceRow{
    return {...base,outcome,summary,missing,context};
  }
  if(!s)return result('insufficient','Select a reviewed jurisdiction, topic and dated source sample.',['Supported scenario selections']);
  if(s.topic==='specialist-only')return result('not-assessed','Specialist topics are outside this public evidence tool.',['Separate qualified review']);
  if(material.evidence==='conflicting')return result('conflicting','Conflicting source identity has not been resolved.',['Consistent exact source identity']);
  if(material.evidence!=='known'||!material.witness)return result('insufficient','No exact admitted material witness is available.',['Exact public material witness']);
  if(s.topic==='material-reference'){
    if(s.jurisdiction!=='GB')return result('outside-scope','This witness is a UK publisher example, not proof of another jurisdiction’s record or market.',
      ['Source from selected jurisdiction']);
    if(s.date!==material.witness.date)return result('insufficient','The selected date is not the publisher update shown on this witness.',
      ['Exact dated material source']);
    return result('documented-reference',referenceLimit);
  }
  if(s.topic==='product-link')return result('insufficient','A generic example cannot confirm a link to an exact product.',
    ['Exact public product or variant identifier','Original source at the same product and material grain']);
  const context=ordinarySource(s);
  if(context.length)return result('source-context-only',adminLimit,['Exact matched product and record evidence','Independent qualified review'],context);
  return result('not-assessed','No reviewed ordinary administrative source matches this jurisdiction, topic and date.',
    ['Reviewed source at this exact jurisdiction, topic and date']);
}

export function publicAssessmentExport(rows:readonly EvidenceRow[]){
  return rows.map(r=>({
    schema:materialAssessmentVersion,material_id:r.material.id,material_name:r.material.name,
    documented_family:r.material.evidence==='known'?r.material.family:null,
    material_evidence_state:r.material.evidence,product_association:null,
    scenario_jurisdiction:r.scenario?.jurisdiction??null,scenario_topic:r.scenario?.topic??null,scenario_day:r.scenario?.date??null,
    outcome:r.outcome,regulatory_assessment:r.regulatoryAssessment,scope:r.summary,missing_inputs:r.missing.join(' | '),
    material_source:r.material.witness?.url??null,material_locator:r.material.witness?.locator??null,
    material_source_date:r.material.witness?.date??null,material_source_date_kind:r.material.witness?.dateKind??null,
    context_ids:r.context.map(x=>x.id).join(' | '),context_urls:r.context.map(x=>x.url).join(' | '),
    context_locators:r.context.map(x=>x.locator).join(' | '),context_date_kinds:r.context.map(x=>x.dateKind).join(' | '),
    effective_from:r.effectiveFrom,effective_through:r.effectiveThrough,
  }));
}

export function publicAssessmentCsv(rows:readonly EvidenceRow[]){
  const projected=publicAssessmentExport(rows);
  if(!projected.length)return '';
  function field(value:unknown){
    let text=value==null?'':String(value);
    if(/^[\s']*[=+@\-\t\r\n]/u.test(text))text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }
  return [Object.keys(projected[0]).map(field).join(','),...projected.map(r=>Object.values(r).map(field).join(','))].join('\r\n')+'\r\n';
}
