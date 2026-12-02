import {useState,type FormEvent} from 'react';
import {assessMdelDateWitness,instrumentCommencement,mdelDateScope,mdelDateTimeline,
  mdelDateWitnesses,mdelQuestionDays,type MdelDateResult} from './ca-mdel-date-provenance';
import './ca-mdel-date-evidence.css';

const dayLabel=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const dayText=(day:string)=>dayLabel.format(new Date(day+'T00:00:00Z'));
const DateValue=({day}:{day:string})=><time dateTime={day}>{dayText(day)}</time>;

const messages:Record<MdelDateResult,{title:string;body:string}>={
  'published-boundary':{title:'Published instrument boundary',body:'The final Gazette instrument documents its commencement on '+dayText(instrumentCommencement)+'. This is not a finding about what law or licence applies on the scenario day.'},
  'issue-index-only':{title:'Publication evidence only',body:'The issue index establishes publication and identifies the instrument. It does not establish the commencement clock on its own.'},
  'superseded-bulletin':{title:'Superseded bulletin date',body:'Health Canada explicitly corrected the earlier bulletin’s date. Do not use that bulletin as the operative date witness.'},
  'earlier-bulletin-only':{title:'Earlier bulletin only',body:'The agency bulletin is evidence of what it reported at the time. It is not the final instrument and cannot establish its commencement date.'},
  'correction-only':{title:'Agency corroboration only',body:'The correction confirms the date Health Canada reported. Use the final Gazette instrument for the operative date witness.'},
  'wrong-record-grain':{title:'Wrong record type',body:'MDALL describes device records. It cannot answer a date question about this establishment-licence amendment.'},
  'insufficient':{title:'Insufficient evidence',body:'Choose a known record type, a reviewed source and a scenario day when that source had been published. An unknown or unreviewed date remains unknown.'},
};

export function CaMdelDateEvidence(){
  const [kind,setKind]=useState('');
  const [witness,setWitness]=useState('');
  const [day,setDay]=useState('');
  const [result,setResult]=useState<MdelDateResult>();
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setResult(assessMdelDateWitness(kind,witness,day));
  };
  return <section className="ca-mdel-date" aria-labelledby="ca-mdel-date-title">
    <p className="kicker">CANADA · ESTABLISHMENT-LICENCE DATE EVIDENCE</p>
    <h3 id="ca-mdel-date-title">Why the Gazette and bulletin dates differ</h3>
    <p className="ca-mdel-date-lead"><strong><DateValue day={instrumentCommencement}/></strong> is the commencement date documented by <strong>{mdelDateScope.id}</strong>, not an individual licence date.</p>
    <ol className="ca-mdel-date-timeline" aria-label="Four dated sources">
      {mdelDateTimeline.map(source=><li key={source.id}>
        <DateValue day={source.day}/>
        <h4>{source.kind}</h4>
        <p>{source.text}</p>
        <a href={source.url} target="_blank" rel="noreferrer" aria-label={'Audit '+source.publisher+' source: '+source.kind+' (new tab)'}>{source.publisher} source <span aria-hidden="true">↗</span></a>
      </li>)}
    </ol>
    <details className="ca-mdel-date-question">
      <summary>Try a hypothetical source-date question</summary>
      <p>Use fixed example dates only. The scenario checks evidence about this one amendment, not requirements, applicability, licence status or compliance.</p>
      <form onSubmit={submit}>
        <div className="ca-mdel-date-inputs">
          <label>Record type <select value={kind} onChange={event=>{setKind(event.target.value);setResult(undefined);}}>
            <option value="">Unknown</option><option value="establishment-record">MDEL · Establishment</option><option value="device-record">MDALL · Device</option>
          </select></label>
          <label>Source witness <select value={witness} onChange={event=>{setWitness(event.target.value);setResult(undefined);}}>
            <option value="">Unknown or unreviewed</option>
            {mdelDateWitnesses.map(({key,label})=><option key={key} value={key}>{label}</option>)}
          </select></label>
          <label>Scenario day <select value={day} onChange={event=>{setDay(event.target.value);setResult(undefined);}}>
            <option value="">Unknown or other date</option>
            {mdelQuestionDays.map(option=><option key={option} value={option}>{dayText(option)}</option>)}
          </select></label>
        </div>
        <button type="submit">Check date witness</button>
      </form>
      <div role="status" className="ca-mdel-date-result">
        {result&&<><strong>{messages[result].title}</strong><p>{messages[result].body}</p></>}
      </div>
    </details>
    <p className="ca-mdel-date-note">Source snapshot: <DateValue day={mdelDateScope.capturedOn}/> UTC. Factual summaries only; no original page text or records reproduced. <a href={mdelDateScope.lawRights} target="_blank" rel="noreferrer">Federal law reuse terms (new tab)</a> · <a href={mdelDateScope.siteRights} target="_blank" rel="noreferrer">Canada.ca terms (new tab)</a>.</p>
  </section>;
}
