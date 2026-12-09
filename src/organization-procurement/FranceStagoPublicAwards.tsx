import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import evidence from '../../lanes/j-i-fr-stago-decp-award-scope/original-receipt-narrow.json' with {type:'json'};
import earlier from '../../lanes/j-i-fr-stago-decp-award-scope/legacy-receipt-narrow.json' with {type:'json'};
import related from '../../lanes/j-i-fr-stago-decp-award-scope/related-holder-receipt.json' with {type:'json'};

const relatedKey=(r:{buyerIdentifier:string;contractId:string})=>r.buyerIdentifier+' '+r.contractId;
const shared=new Map(related.biocareSharedBuyerAwardKeys.map(r=>[relatedKey(r),r]));
const all=[...evidence.administrativeRecords.map(r=>({...r,archive:false,bioOnly:false,sharesBioCare:shared.has(relatedKey(r))})),
  ...earlier.administrativeRecords.map(r=>({...r,archive:true,bioOnly:false,sharesBioCare:false})),
  ...related.biocareSeparatePotentialAdditions.map(r=>({
    buyerIdentifier:r.buyerIdentifier,contractId:r.contractId,scopeNote:r.scope,archive:false,bioOnly:true,sharesBioCare:false,
    reportedRows:[{notified:r.notificationAsFiled,datasetPublished:r.publicationAsFiled,reportedAmountCents:r.amountReportedCents,durationMonths:null,modificationId:null}],
  })),
];
const indexQuery='french public awards';
const archiveQuery='earlier french public awards';
const bioCareQuery='stago biocare public awards';
const normalize=(q:string)=>q.trim().normalize('NFKC').toLowerCase();
const eur=new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR'});
const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const labelDate=(value:string)=>dateFormat.format(new Date(value+'T00:00:00Z'));
const government='https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/';
const publicDataset='https://data.economie.gouv.fr/explore/assets/decp-2022-marches-valides/';
const licence='https://www.data.gouv.fr/pages/legal/licences/etalab-2-0';
function queryFor(id:string,buyer:string,archive:boolean){
  const where='id = '+JSON.stringify(id)+' AND acheteur_id = '+JSON.stringify(buyer);
  return government+(archive?earlier.dataset:evidence.dataset)+'/records?'+new URLSearchParams({where,select:'id,acheteur_id,objet,codecpv,datenotification,datepublicationdonnees,montant,dureemois,idmodification,montantmodification,titulaire_id_1,titulaire_typeidentifiant_1,titulaire_id_2,titulaire_typeidentifiant_2',limit:'10'}).toString();
}

export function FranceStagoPublicAwards({route}:{route:Route}){
  const hash=useAnalyticalHash();
  if(route.page!=='organization'||route.record||(route.jurisdiction&&route.jurisdiction!=='FR'))return null;
  const query=normalize(route.q);
  const browse=!query&&route.jurisdiction==='FR';
  const bioCareIndex=query===bioCareQuery;
  const index=query===indexQuery||query===archiveQuery||bioCareIndex;
  const indexIsArchive=query===archiveQuery;
  const found=index?all.filter(r=>bioCareIndex?(r.sharesBioCare||r.bioOnly):(!r.bioOnly&&r.archive===indexIsArchive)):all.filter(r=>normalize(r.contractId)===query||normalize(r.buyerIdentifier+' '+r.contractId)===query);
  if(!browse&&!found.length)return null;
  const grouped=[...new Set(found.map(r=>r.buyerIdentifier))].map(buyer=>({buyer,rows:found.filter(r=>r.buyerIdentifier===buyer)})).sort((a,b)=>b.rows.length-a.rows.length||a.buyer.localeCompare(b.buyer));
  function href(term:string){
    const params=new URLSearchParams(hash.split('?',2)[1]);
    for(const key of ['at-org-procurement','at-us-stago-award','at-us-va-bridge'])params.delete(key);
    params.set('q',term);params.set('country','FR');
    return '#/organization?'+params.toString();
  }
  if(browse)return <aside className="org-procurement org-procurement-administrative" aria-label="French public procurement sources">
    <a href={href(indexQuery)} data-finding-opener="fr-decp:browse" data-finding-destination="fr-stago-decp-title">Browse French public award records for Diagnostica Stago</a>
    <p><a href={href(bioCareQuery)} data-finding-opener="fr-decp:biocare-browse" data-finding-destination="fr-stago-decp-title">Browse French awards naming Stago BioCare</a></p>
  </aside>;
  const title=bioCareIndex||found.every(r=>r.bioOnly)?'French public award records naming Stago BioCare':'French public award records for Diagnostica Stago';
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby="fr-stago-decp-title">
    <h3 id="fr-stago-decp-title" tabIndex={-1}>{title}</h3>
    <p>{bioCareIndex?'Stago BioCare appears as a holder under SIRET 84102571100018. A listing is not proof of sole-holder status or ownership.':found.every(r=>r.bioOnly)?'This award lists Stago BioCare in holder position 1 (SIRET 84102571100018). It does not establish a sole supplier or an operating site.':<>France’s procurement register names Diagnostica Stago as the holder in the first holder field (SIRET {evidence.exactHolderSiret}). This field does not establish that it was the only holder.</>}</p>
    {index?(bioCareIndex?<p>Seven exact cases name Stago BioCare. Four already appear in the Diagnostica Stago index, and two are separate records. <a href={href('DECP 2026F00222')} data-finding-opener="fr-decp:biocare-existing" data-finding-destination="org-procurement-administrative">Open the previously reviewed DECP case 2026F00222</a>.</p>:
      indexIsArchive?<><p>Earlier reporting schema: {earlier.validRows} source rows describe {earlier.uniqueBuyerAwardKeys} buyer-and-contract keys across {earlier.buyerIdentifiers} buyer identifiers. No exact key repeats the later schema.</p>
      <p><a href={href(indexQuery)} data-finding-opener="fr-decp:current-index" data-finding-destination="fr-stago-decp-title">Open the newer French award index</a></p></>:
      <><p>{evidence.validRows} source rows describe {evidence.uniqueBuyerAwardKeys} buyer-and-contract keys across {evidence.buyerIdentifiers} buyer identifiers. Three other keys remain outside this view because the publisher excluded their rows from its conforming dataset.</p>
      <p><a href={href(archiveQuery)} data-finding-opener="fr-decp:archive-index" data-finding-destination="fr-stago-decp-title">Browse the earlier reporting schema</a></p></>):
      <p><a href={href(found.every(r=>r.archive)?archiveQuery:found.every(r=>r.bioOnly)?bioCareQuery:indexQuery)} data-finding-opener="fr-decp:back-link" data-finding-destination="fr-stago-decp-title">Open the French award index</a></p>}
    {index?grouped.map(({buyer,rows})=><details key={buyer} data-restore-finding-disclosure>
      <summary>Buyer ID {buyer} · {rows.length} {rows.length===1?'record':'records'}</summary>
      <ul>{rows.map(r=>{
        const key=r.buyerIdentifier+' '+r.contractId;
        return <li key={key}><a href={href(key)} data-finding-opener={'fr-decp:'+key} data-finding-destination="fr-stago-decp-title">{r.contractId}</a></li>;
      })}</ul>
    </details>):found.map(r=>{
      const key=r.buyerIdentifier+' '+r.contractId;
      return <article key={key} aria-label={'French record '+r.contractId+' for buyer '+r.buyerIdentifier}>
       <h4>{r.contractId} · Buyer ID {r.buyerIdentifier}</h4>
       {r.archive&&<p>Earlier reporting schema · 2019 rules</p>}
       {r.sharesBioCare&&<p>Same register record: Diagnostica Stago, holder position 1 (30515140900136); Stago BioCare, holder position 2 (84102571100018). Count this award once.</p>}
       {'scopeNote' in r&&<p>{r.scopeNote}</p>}
       {r.reportedRows.map(row=><dl key={row.datasetPublished+'-'+row.reportedAmountCents}>
         <dt>Notification as filed</dt><dd><time dateTime={row.notified}>{labelDate(row.notified)}</time></dd>
         <dt>Published in the register</dt><dd><time dateTime={row.datasetPublished}>{labelDate(row.datasetPublished)}</time></dd>
         <dt>Amount reported</dt><dd>{eur.format(row.reportedAmountCents/100)}; not an amount paid.</dd>
         {row.durationMonths!==null&&<><dt>Duration as filed</dt><dd>{row.durationMonths} months</dd></>}
         {row.modificationId&&<><dt>Modification field as filed</dt><dd>{row.modificationId}</dd></>}
       </dl>)}
       <p><a href={queryFor(r.contractId,r.buyerIdentifier,r.archive)} target="_blank" rel="noreferrer">Original public register entries for this buyer and contract (new tab)</a></p>
      </article>;
    })}
    <p>Source: <a href={publicDataset}>French Ministry of the Economy, DAJ</a>, <a href={licence}>Open Licence 2.0</a>. These records do not verify payment, installation, shipment, current performance or an exact product identifier.</p>
  </aside>;
}
