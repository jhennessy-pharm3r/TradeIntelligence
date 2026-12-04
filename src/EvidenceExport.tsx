import type {Claim,Release,Route} from './model';
import {evidenceExportCsv,evidenceExportJson,evidenceExportRows} from './evidence-export';
import {evidenceRepositoryReceipt} from './analytics/evidence-repository-scope';
import './evidence-export.css';

export function EvidenceExport({release,route,visible,hash}:{release:Release;route:Route;visible:readonly Claim[];hash:string}){
  const rows=evidenceExportRows(release,route,visible);
  const download=(format:'csv'|'json')=>{
    if(!rows.length||hash!==location.hash)return;
    const text=format==='csv'?evidenceExportCsv(rows):evidenceExportJson(release.releaseId,rows,evidenceRepositoryReceipt(hash));
    const file=new Blob([text],{type:format==='csv'?'text/csv;charset=utf-8':'application/json;charset=utf-8'});
    const url=URL.createObjectURL(file);
    const link=document.createElement('a');
    link.href=url;
    link.download='pharm3r-evidence-'+release.releaseId+'.'+format;
    document.body.append(link);
    try{link.click();}finally{
      link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  };
  return <section className="ledger evidence-export" aria-labelledby="evidence-export-title">
    <p className="kicker">PUBLIC RECORD METADATA</p>
    <h2 id="evidence-export-title">Download evidence in view</h2>
    <p>Download published findings matching your search, evidence jurisdiction, record dates and source access. Each row is a documented finding with its source and locator, not a copy of a source document.</p>
    <p role="status">{rows.length?rows.length+' '+(rows.length===1?'finding':'findings')+' available to download.':'No findings match this view. No files are available to download.'}</p>
    <div className="evidence-export-actions">
      <button type="button" disabled={!rows.length} onClick={()=>download('csv')}>Download CSV</button>
      <button type="button" disabled={!rows.length} onClick={()=>download('json')}>Download JSON</button>
    </div>
  </section>;
}
