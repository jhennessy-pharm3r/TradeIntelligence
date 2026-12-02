import type {ReactNode} from 'react';

export function ProcurementDate({value}:{value:string}){
  return <time dateTime={value}>{value}</time>;
}

type Metadata={label:string;value:ReactNode};
type Audit={summary:string;captured:string;sha256:string;url:string;linkLabel:string};

export function ProcurementRecord({id,title,fields,children,audit}:{
  id:string;title:string;fields:Metadata[];children?:ReactNode;audit:Audit;
}){
  return <article className="catalogue-reader" aria-labelledby={id}>
    <h4 id={id}>{title}</h4>
    <dl>{fields.map(field=><RecordField key={field.label} {...field}/>)}</dl>
    {children}
    <details>
      <summary>{audit.summary}</summary>
      <p>Original checked on <ProcurementDate value={audit.captured}/>. Capture SHA-256: <code>{audit.sha256}</code>.</p>
      <a href={audit.url} target="_blank" rel="noreferrer">{audit.linkLabel}</a>
    </details>
  </article>;
}
function RecordField({label,value}:Metadata){
  return <><dt>{label}</dt><dd>{value}</dd></>;
}
