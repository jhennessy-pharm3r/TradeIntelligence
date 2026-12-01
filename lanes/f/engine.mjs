import dataset from './rules.json' with {type:'json'};
export {dataset};
const byRole=new Map(dataset.regulatory_rules.map(row=>[row.role,row]));
const docs=new Map(dataset.source_documents.map(row=>[row.id,row]));
const dateString=x=>typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
  && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const notice='Conditional source screening only. It does not verify compliance, authorization, actual registration/listing, or any shipment.';
function evidence(refs){return refs.map(({source_id,locator})=>{
  const {title,url,vintage}=docs.get(source_id);
  return {source_id,title,url,vintage,locator};
});}

export function screen(input){
  const x=object(input)?input:{};
  const facts=object(x.roleFacts)?x.roleFacts:{};
  const missing=new Set();
  const exclusions=new Set();
  const rule=byRole.get(x.role);
  const expect=(field,actual,expected)=>{
    if(actual===undefined||actual===null||actual==='unknown'||actual==='')missing.add(field);
    else if(actual!==expected)exclusions.add(field);
  };
  expect('jurisdiction',x.jurisdiction,'US');
  expect('establishmentCountry',x.establishmentCountry,'US');
  if(!dateString(x.date))missing.add('date');
  else if(x.date!==dataset.snapshotDate)exclusions.add('date_outside_verified_snapshot');
  expect('deviceKind',x.deviceKind,'ordinary_human_use_medical_device');
  expect('heldOrOfferedForCommercialSale',x.heldOrOfferedForCommercialSale,true);
  expect('solelyInternalOrInvestigational',x.solelyInternalOrInvestigational,false);
  expect('roleDisclosed',x.roleDisclosed,true);
  expect('oneRoleOnly',x.oneRoleOnly,true);
  expect('exceptionReview',x.exceptionReview,'no_exception_identified_under_supplied_facts');
  if(!x.role||x.role==='unknown')missing.add('role');
  else if(!rule)exclusions.add('role_not_modeled');
  if(rule){
    for(const key of Object.keys(facts))if(!Object.hasOwn(rule.conditions,key))exclusions.add('unrecognized_role_fact');
    for(const [key,value] of Object.entries(rule.conditions))expect('roleFacts.'+key,facts[key],value);
  }
  if(missing.size||exclusions.size||!rule)return {
    status:'not_assessed', snapshotDate:dataset.snapshotDate, missingInputs:[...missing],
    outsideModeledConditions:[...exclusions], checks:[], citations:[], disclaimer:notice
  };
  return {
    status:'conditional', snapshotDate:dataset.snapshotDate, ruleId:rule.id,
    missingInputs:[], outsideModeledConditions:[], checks:structuredClone(rule.checks),
    citations:evidence([...rule.citations,{source_id:'f-cfr-807-39',locator:'§ 807.39'}]),
    caveat:'A registration number is not FDA approval. Do not infer the role from a refusal, FEI, catalogue, customs role or manufacturer declaration alone.',
    disclaimer:notice
  };
}

