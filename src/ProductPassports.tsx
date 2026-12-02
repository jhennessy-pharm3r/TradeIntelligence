import React from 'react';
import {selectClaims, type Release, type Route, type Claim} from './model';
import {catalogueLabel} from './catalogue-policy';
import './product-passports.css';
import {AccessGudidDestiny} from './AccessGudidDestiny';
import {CanadaCatalogueModule} from './CanadaCatalogueModule';
import {canadaCatalogueModule} from './ca-catalogue-module';

export function ProductPassports({release,route,renderLink}:{release:Release;route:Route;renderLink:(claim:Claim,label?:string)=>React.ReactNode}){
  const inView=selectClaims(release,{...route,page:'overview'});
  const catalogue=release.claims.filter(c=>c.catalogueScope);
  const groups=[...new Set(catalogue.map(c=>c.relatedKey))].sort().map(ref=>({
    ref,
    title:catalogue.find(c=>c.relatedKey===ref)!.title,
    rows:inView.filter(c=>c.relatedKey===ref&&(!!c.catalogueScope||!!c.roleProfile||!!c.insertScope))
  })).filter(group=>group.rows.length);
  return <><section className="passport-section" aria-labelledby="passports-title">
    <header className="passport-header"><div><p className="kicker">PRODUCT PASSPORTS</p><h2 id="passports-title">Explore catalogue references</h2><p>Find the source behind each product or trading role. The evidence shown respects your search and jurisdiction filters.</p></div></header>
    {groups.length?<div className="passport-grid">{groups.map(g=>{
      const canada=canadaCatalogueModule(route,g.ref,g.rows);
      return <article key={g.ref} className="passport" aria-label={'Catalogue reference '+g.ref}>
        <p className="kicker">CATALOGUE REF · {g.ref}</p><h3>{g.title}</h3>
        <ul>{g.rows.map(c=>{
          const source=release.sources.find(s=>s.id===c.sourceId)!;
          return <li key={c.id}><span>{c.grain}</span>{renderLink(c,c.catalogueScope?'Open catalogue evidence · REF '+c.relatedKey+' · '+catalogueLabel(c.catalogueScope):c.title)}<small>{source.publisher} · {c.jurisdiction??'No country-specific assertion'}{c.roleProfile?' · '+(c.roleProfile.affiliation==='stago-group'?'Stago group role':c.roleProfile.affiliation==='unverified'?'External affiliation unverified':'Verified external role'):''}</small></li>
        })}</ul>
        {canada&&<CanadaCatalogueModule evidence={canada}/>}
      </article>;
    })}</div>:<p className="passport-empty">No catalogue-reference evidence matches these filters. Other product records may appear below.</p>}
    <p className="passport-scope">Each catalogue row records one reference in one edition. Publication region and language describe that edition, not a regulatory jurisdiction. A catalogue reference is not a UDI or market authorization. These records do not establish a shipment, full material composition, or current product availability.</p>
  </section><AccessGudidDestiny route={route} release={release}/></>;
}
