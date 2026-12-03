import {useLayoutEffect,useRef,type MouseEventHandler,type ReactNode,type Ref} from 'react';
import {topics,type Route,type Topic} from './model';
import './application-shell.css';

export const sections:Record<'overview'|Topic,string>={overview:'Executive brief',organization:'Organization',products:'Products & materials',trade:'Global trade',partners:'Trading partners',regulation:'Regulatory exposure',evidence:'Evidence library'};
type CompanyPage=Route['page'];
export type PrimaryPage=CompanyPage|'market'|'tariffs'|'tariff-reference';
const companyPages=['overview',...topics] as const;
const marketPages=['market','tariffs','tariff-reference'] as const;
const researchPages=['regulation','evidence'] as const;
const enterprisePages=companyPages.filter(page=>page!=='regulation'&&page!=='evidence');
const labels:Record<PrimaryPage,string>={...sections,market:'Global market intelligence',tariffs:'Tariff reference','tariff-reference':'Historical schedules'};
const scopeFor=(page:PrimaryPage)=>page==='market'?'Global market':page==='tariffs'||page==='tariff-reference'?'Tariff intelligence':'Diagnostica Stago';

export function ApplicationShell({active,sectionHref,contextTitle,scopeTitle,subPage=false,mainRef,mainLabelledBy,onMainClickCapture,children}:{
  active:PrimaryPage; sectionHref:(page:CompanyPage)=>string; contextTitle?:string; scopeTitle?:string; subPage?:boolean;
  mainRef?:Ref<HTMLElement>;mainLabelledBy?:string;onMainClickCapture?:MouseEventHandler<HTMLElement>;children:ReactNode;
}){
  const href=(page:PrimaryPage)=>companyPages.includes(page as CompanyPage)?sectionHref(page as CompanyPage):'#/'+page;
  const navRef=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const nav=navRef.current;
    if(!nav)return;
    const reveal=()=>{
      const current=nav.querySelector<HTMLElement>('a[aria-current]');
      if(!current||nav.scrollWidth<=nav.clientWidth)return;
      const bounds=nav.getBoundingClientRect(),link=current.getBoundingClientRect();
      if(link.left<bounds.left+4)nav.scrollLeft+=link.left-bounds.left-4;
      else if(link.right>bounds.right-4)nav.scrollLeft+=link.right-bounds.right+4;
    };
    reveal();
    const observer=new ResizeObserver(reveal);observer.observe(nav);
    return()=>observer.disconnect();
  },[active,subPage]);
  const navLink=(page:PrimaryPage)=><a key={page} href={href(page)} aria-current={page===active?(subPage?'location':'page'):undefined}>{labels[page]}</a>;
  return <>
    <a className="skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById('content')?.focus();}}>Skip to content</a>
    <div className={'frame app-shell'+(active==='market'||active==='tariffs'?' market-active':'')}>
      <aside className="rail" aria-label="Workspace">
        <a href={sectionHref('overview')} className="wordmark"><span className="brand-icon" aria-hidden="true">P</span><span>Pharm3r <small>GLOBAL TRADE INTELLIGENCE</small></span></a>
        <label className="section-picker">Go to section<select aria-label="Go to section" value={active} onChange={e=>{location.hash=href(e.currentTarget.value as PrimaryPage);}}>
          <optgroup label="Company intelligence">{enterprisePages.map(page=><option key={page} value={page}>{labels[page]}</option>)}</optgroup>
          <optgroup label="Global intelligence">{marketPages.map(page=><option key={page} value={page}>{labels[page]}</option>)}</optgroup>
          <optgroup label="Research & assessment">{researchPages.map(page=><option key={page} value={page}>{labels[page]}</option>)}</optgroup>
        </select></label>
        <nav ref={navRef} aria-label="Main navigation">
          <span className="app-nav-group" aria-hidden="true">Company intelligence</span>
          {enterprisePages.map(navLink)}
          <span className="app-nav-group" aria-hidden="true">Global intelligence</span>
          {marketPages.map(navLink)}
          <span className="app-nav-group" aria-hidden="true">Research &amp; assessment</span>
          {researchPages.map(navLink)}
        </nav>
        <p className="rail-note">PUBLIC INTELLIGENCE EDITION<br/><strong>Public-data demonstration</strong></p>
      </aside>
      <div className="workspace">
        <header className="app-masthead"><div className="app-location"><span>{scopeTitle??scopeFor(active)}</span><span className="app-separator" aria-hidden="true">/</span><strong>{contextTitle??labels[active]}</strong></div><div className="badge">PUBLIC DATA PILOT</div></header>
        <main id="content" ref={mainRef} aria-labelledby={mainLabelledBy} tabIndex={-1} onClickCapture={onMainClickCapture}>{children}</main>
      </div>
    </div>
  </>;
}

export function PageHeading({kicker,title,description,titleRef,titleId,focusable=false,children}:{
  kicker:string;title:string;description:string;titleRef?:Ref<HTMLHeadingElement>;titleId?:string;focusable?:boolean;children?:ReactNode;
}){
  return <div className="hero app-page-heading">
    <p className="kicker">{kicker}</p>
    <h1 id={titleId} ref={titleRef} tabIndex={focusable?-1:undefined}>{title}</h1>
    <p className="page-description">{description}</p>
    {children&&<div className="page-actions">{children}</div>}
  </div>;
}
