import type {Ft900Comparison,Ft900ComparisonMode} from './trade-analytics';
import './trade-analytical-visuals.css';

const number=new Intl.NumberFormat('en-US');
const formatMonth=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const formatDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const monthLabel=(month:string)=>formatMonth.format(new Date(month+'-01T00:00:00Z'));
const dateLabel=(date:string)=>formatDate.format(new Date(date+'T00:00:00Z'));

export function TradeVintageComparison({view,mode,setMode}:{
  view:Ft900Comparison|undefined;mode:Ft900ComparisonMode;setMode:(mode:Ft900ComparisonMode)=>void;
}){
  const heading=mode==='same-period'?'The selected month in two issues':'Two first-published monthly values';
  return <div className="trade-analysis">
    <fieldset className="trade-analysis-controls">
      <legend>View monthly figures as published</legend>
      <label><input type="radio" name="trade-ft900-view" checked={mode==='first-prints'}
        onChange={()=>setMode('first-prints')}/> Compare original issues</label>
      <label><input type="radio" name="trade-ft900-view" checked={mode==='same-period'}
        onChange={()=>setMode('same-period')}/> Same month across releases</label>
    </fieldset>
    {!view?<p role="status">No verified comparison for this pair. Only available source issues are shown below.</p>:
      <figure className="trade-value-chart" aria-labelledby="trade-comparison-title">
        <figcaption id="trade-comparison-title"><strong>{heading}</strong><span>Millions of U.S. dollars · seasonally adjusted · Census basis</span></figcaption>
        <ul role="list" aria-label="Exact monthly values">
          {view.prints.map((print,index)=><li key={print.issueMonth}>
            <div className="trade-value-line">
              <strong>{print.label}</strong><span>{number.format(print.value)}</span>
            </div>
            <div className="trade-value-track" aria-hidden="true">
              <span data-index={index} style={{inlineSize:(print.value/view.axisMaximum*100)+'%'}}/>
            </div>
            <small>{monthLabel(print.issueMonth)} issue · <time dateTime={print.publicationDate}>{dateLabel(print.publicationDate)}</time>
              {print.origin==='published-comparator'?(print.revisedMarkerPrinted?' · printed revision marker (R)':' · no revision marker printed'):' · first print'}</small>
          </li>)}
        </ul>
        <div className="trade-value-axis" aria-hidden="true"><span>0</span><span>{number.format(view.axisMaximum)}</span></div>
        <p>{mode==='first-prints'
          ?'Two different months as first published. This is not a revised series or a change calculation.'
          :'Compare the selected statistical month’s first print with the value published in the next issue. No printed marker does not prove the value is unchanged.'}</p>
      </figure>}
  </div>;
}
