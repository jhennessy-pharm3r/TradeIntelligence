import {useEffect,useId,useState} from 'react';
import {emptyEvidenceRepositoryScope,hasEvidenceRepositoryScope,repositoryAccessOptions,writeEvidenceRepositoryScope,
  type EvidenceRepositoryScope} from './evidence-repository-scope';

export function EvidenceRepositoryScopeControls({scope}:{scope:EvidenceRepositoryScope|null}){
  const description=useId();
  const {from,through,access}=scope??emptyEvidenceRepositoryScope;
  const [draft,setDraft]=useState<EvidenceRepositoryScope>({from,through,access});
  const [notice,setNotice]=useState(false);
  useEffect(()=>{setDraft({from,through,access});setNotice(false);},[from,through,access]);
  const apply=(next:EvidenceRepositoryScope)=>{
    const target=writeEvidenceRepositoryScope(location.hash,next);
    if(target===null){setNotice(true);return;}
    setNotice(false);
    if(target!==location.hash)location.hash=target;
  };
  if(!scope)return <div className="notice" role="alert">
    <p>This Evidence link has invalid or conflicting filters. No published records or downloads are shown.</p>
    <a data-evidence-repository-reset="explicit" href="#/evidence">Reset this Evidence link to show all published records</a>
  </div>;
  return <form className="evidence-repository-scope" aria-label="Published repository filters" aria-describedby={description}
    onSubmit={event=>{event.preventDefault();apply(draft);}}>
    <fieldset>
      <legend>Filter published records and downloads</legend>
      <div className="evidence-repository-scope-fields">
        <label>Record date from<input type="date" value={draft.from} onChange={e=>setDraft({...draft,from:e.currentTarget.value})}/></label>
        <label>Record date through<input type="date" value={draft.through} onChange={e=>setDraft({...draft,through:e.currentTarget.value})}/></label>
        <label><span id={description+'-access'}>Source access</span><select aria-labelledby={description+'-access'} value={draft.access}
          onChange={e=>setDraft({...draft,access:e.currentTarget.value as EvidenceRepositoryScope['access']})}>
          <option value="">All access methods</option>
          {repositoryAccessOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>
        <button type="submit">Apply repository filters</button>
        {hasEvidenceRepositoryScope(scope)&&<button type="button" onClick={event=>{
          if(event.detail===0)event.currentTarget.form?.querySelector<HTMLElement>('button[type="submit"]')?.focus();
          setDraft(emptyEvidenceRepositoryScope);apply(emptyEvidenceRepositoryScope);
        }}>Clear repository filters</button>}
      </div>
      <p id={description}>Record date comes from the finding, not the date we checked its source. A reported year or month must fit entirely within the date range. Undated findings stay visible unless you set a date limit.</p>
      {notice&&<p role="alert">Check the dates. The start must be on or before the end.</p>}
    </fieldset>
  </form>;
}
