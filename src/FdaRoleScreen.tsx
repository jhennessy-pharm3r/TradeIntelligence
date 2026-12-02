import {useState, type FormEvent} from 'react';
import {dataset, screen} from '../lanes/f/engine.mjs';
import './fda-role-screen.css';
import {AdministrativeEvidenceScreen} from './AdministrativeEvidenceScreen';

const roles: Record<string,string>={
  initial_importer:'Initial importer',
  import_facilitator_only:'Import facilitator only',
  wholesale_distributor_only:'Wholesale distributor only',
  repackager_or_relabeler:'Repackager or relabeler'
};
const commonLabels: Record<string,string>={
  jurisdiction:'Assessment jurisdiction',
  establishmentCountry:'Establishment country',
  date:'Activity date',
  deviceKind:'Device type',
  heldOrOfferedForCommercialSale:'Is the device held or offered for commercial sale?',
  solelyInternalOrInvestigational:'Is the activity solely internal or investigational?',
  role:'Establishment role',
  roleDisclosed:'Is this role explicitly disclosed in the evidence?',
  oneRoleOnly:'Does this scenario involve only this one role?',
  exceptionReview:'Exception review'
};
const roleLabels: Record<string,string>={
  foreignManufacturer:'Is the device from a foreign manufacturer?',
  usOwnerConsigneeOrRecipient:'Is the actor a U.S. owner, consignee or recipient of the device?',
  furthersMarketingToFinalSeller:'Does the actor further marketing to the final seller or distributor to the user?',
  repackagesOrChangesContainerWrapperLabel:'Does the actor repackage or change the container, wrapper or labeling?',
  initiatesOrDevelopsSpecifications:'Does the actor initiate or develop device specifications?',
  usedByForeignEstablishmentToFacilitateImport:'Does the foreign establishment use this actor to facilitate import?',
  isCarrier:'Is the actor a carrier?',
  distributesFromOriginalPlaceOfManufacture:'Does this activity distribute the device from its original place of manufacture?',
  distributesToFinalSeller:'Does the actor distribute to the person making the final delivery or sale to the user?',
  actsAsInitialImporter:'Does the actor also act as the initial importer?',
  manufacturesDevice:'Does the actor also manufacture the device?',
  processesDevice:'Does the actor also process the device?',
  repackagesOrRelabels:'Does the actor repackage or relabel the device?',
  forFurtherDistribution:'Is the repackaging or relabeling performed for further distribution?'
};
const notAssessedReasons: Record<string,string>={
  date_outside_verified_snapshot:'The requested date is outside the verified snapshot.',
  role_not_modeled:'This role is not included in the pilot.',
  unrecognized_role_fact:'At least one role fact is not included in the pilot.'
};
const checkLabels: Record<string,string>={
  establishment_registration:'Establishment registration',
  listing_information:'Device listing information',
  device_names_on_request:'Device names on FDA request'
};
const signalLabels={
  potential_requirement:'Potential requirement',
  manufacturer_information_path:'Manufacturer information pathway',
  not_triggered_by_modeled_role_alone:'Not triggered by this modeled role alone'
};
const yesNo = [['true','Yes'],['false','No']] as const;
const normalize=(v?:string)=>v==='true'?true:v==='false'?false:v||undefined;
const answerLabel=(name:string)=>name.startsWith('roleFacts.')
  ? roleLabels[name.slice('roleFacts.'.length)]??name
  : commonLabels[name]??name;

type Options=ReadonlyArray<readonly [string,string]>;
function Answer({label,value,options,change}:{label:string;value:string;options:Options;change:(next:string)=>void}){
  return <label>{label}<select autoComplete="off" value={value} onChange={e=>change(e.target.value)}>
    <option value="">Unknown / not entered</option>
    {options.map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></label>;
}

export function FdaRoleScreen(){
  const [common,setCommon]=useState<Record<string,string>>({});
  const [facts,setFacts]=useState<Record<string,string>>({});
  const [result,setResult]=useState<ReturnType<typeof screen>>();
  const active=dataset.regulatory_rules.find(r=>r.role===common.role);
  const activeKeys=Object.keys(active?.conditions??{});
  const choose=(k:string,v:string)=>{
    setCommon(prev=>({...prev,...(k==='role'?{roleDisclosed:'',oneRoleOnly:'',exceptionReview:''}:{}),[k]:v}));
    if(k==='role')setFacts({});
    setResult(undefined);
  };
  const fact=(k:string,v:string)=>{setFacts(prev=>({...prev,[k]:v}));setResult(undefined);};
  const commonField=(k:string,options:Options)=><Answer label={commonLabels[k]} value={common[k]??''} options={options} change={v=>choose(k,v)}/>;
  const submit=(ev:FormEvent<HTMLFormElement>)=>{
    ev.preventDefault();
    setResult(screen({
      ...Object.fromEntries(Object.entries(common).map(([k,v])=>[k,normalize(v)])),
      roleFacts:Object.fromEntries(activeKeys.map(k=>[k,normalize(facts[k])])),
    }));
  };
  return <><AdministrativeEvidenceScreen/><section className="ledger fda-screen" aria-labelledby="fda-screen-title">
    <p className="kicker">OPTIONAL SCENARIO TOOL</p>
    <h2 id="fda-screen-title">FDA device role screening</h2>
    <p>Explore establishment registration and listing for an ordinary U.S. medical device activity. This separate tool does not assess Stago, a specific product, or a shipment.</p>
    <p className="snapshot-note"><strong>Verified date only:</strong> <time dateTime={dataset.snapshotDate}>{dataset.snapshotDate}</time>. Other dates are not assessed. Evidence search and country filters do not fill in answers.</p>
    <details>
      <summary>Open scenario screen</summary>
      <form onSubmit={submit} autoComplete="off">
        <fieldset><legend>Scenario and disclosed role</legend><div className="screen-grid">
          {commonField('jurisdiction',[['US','United States'],['other','Another jurisdiction']])}
          {commonField('establishmentCountry',[['US','United States'],['other','Outside the United States']])}
          <label>{commonLabels.date}<input type="date" autoComplete="off" value={common.date??''} onChange={e=>choose('date',e.target.value)}/></label>
          {commonField('deviceKind',[['ordinary_human_use_medical_device','Ordinary human-use medical device'],['other','Different or unsupported device type']])}
          {commonField('heldOrOfferedForCommercialSale',yesNo)}
          {commonField('solelyInternalOrInvestigational',yesNo)}
          {commonField('role',[...Object.entries(roles),['other','Other or overlapping role']])}
          {commonField('roleDisclosed',yesNo)}
          {commonField('oneRoleOnly',yesNo)}
          {commonField('exceptionReview',[['no_exception_identified_under_supplied_facts','Reviewed: no exception identified'],['possible_exception','An exception may apply']])}
        </div></fieldset>
        {active&&<fieldset><legend>Facts for {roles[active.role].toLowerCase()}</legend><div className="screen-grid">
          {activeKeys.map(key=><Answer key={key} label={roleLabels[key]??key} value={facts[key]??''} options={yesNo} change={v=>fact(key,v)}/>)}
        </div></fieldset>}
        <div className="screen-actions"><button type="submit">Screen this scenario</button><button type="button" onClick={()=>{setCommon({});setFacts({});setResult(undefined);}}>Reset answers</button></div>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {result&&<div className="detail screen-result">
          {result.status==='not_assessed'?<>
            <h3>Not assessed</h3><p>The available answers do not support a result within this pilot.</p>
            {!!result.missingInputs.length&&<><strong>Missing or unconfirmed answers</strong><ul>{result.missingInputs.map(id=><li key={id}>{answerLabel(id)}</li>)}</ul></>}
            {!!result.outsideModeledConditions.length&&<><strong>Outside the modeled conditions</strong><ul>{result.outsideModeledConditions.map(id=><li key={id}>{notAssessedReasons[id]??answerLabel(id)}</li>)}</ul></>}
          </>:<>
            <h3>Conditional screening result</h3>
            <p>Based only on the answers supplied for {result.snapshotDate}.</p>
            <ul>{result.checks.map(c=><li key={c.key}><strong>{checkLabels[c.key]??c.key}: {signalLabels[c.signal]}</strong><br/>{c.explanation}</li>)}</ul>
            {result.caveat&&<p>{result.caveat}</p>}
            <h4>Public sources</h4>
            <ul>{result.citations.map(c=><li key={c.source_id}><a href={c.url} target="_blank" rel="noreferrer">{c.title} (new tab)</a> · {c.locator} · {c.vintage}</li>)}</ul>
          </>}
          <p>{result.disclaimer}</p>
        </div>}
      </div>
    </details>
  </section></>;
}
