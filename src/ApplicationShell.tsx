import {useCallback,useLayoutEffect,useRef,useState,type MouseEventHandler,type ReactNode,type Ref} from 'react';
import {type Route,type Topic} from './model';
import {isPublicWorkspace,publicWorkspaceUrl,type PublicWorkspace} from './public-workspaces';
import {navigatePublicWorkspace} from './public-workspace-history';
import {facilitiesTitle} from './facilities-workspace';
import {globalNetworkTitle} from './global-network-route';
import './application-shell.css';

export const sections:Record<'overview'|Topic,string>={overview:'Executive brief',organization:'Organization',products:'Products & materials',trade:'Global trade',partners:'Trading partners',regulation:'Regulatory exposure',evidence:'Evidence library'};
type CompanyPage=Route['page']|'facilities'|'global-network'|'global-atlas';
export type PrimaryPage=CompanyPage|'market'|'tariffs'|'tariff-reference'|PublicWorkspace;
export const primaryWorkspaces=['overview','products','global-network','global-atlas','regulation','evidence'] as const;
const specialists=['organization','facilities','trade','partners'] as const;
const companyPages:readonly CompanyPage[]=[...primaryWorkspaces,...specialists];
const allResearchWorkspaces=['material-assessment','regulatory-sources'] as const;
export const workspaceLabels:Record<PrimaryPage,string>={...sections,overview:'Overview',products:'Product 360',
  facilities:facilitiesTitle,'global-network':globalNetworkTitle,'global-atlas':'Global atlas',
  evidence:'Evidence & coverage',market:'Market view retired',tariffs:'Tariff reference',
  'tariff-reference':'Historical schedules','material-assessment':'Material assessment','regulatory-sources':'Regulatory sources'};
const scopeFor=(page:PrimaryPage)=>isPublicWorkspace(page)?'Public research':page==='tariffs'||page==='tariff-reference'?'Tariff intelligence':'Diagnostica Stago';

// Align the leading edge to a complete shortcut while keeping the target visible.
function firstCompleteShortcut(nav:HTMLElement,target:HTMLElement){
  const edge=target.getBoundingClientRect();
  return Array.from(nav.querySelectorAll('a')).find(a=>{
    const start=a.getBoundingClientRect().left;
    return start<=edge.left&&edge.right-start<=nav.clientWidth-4;
  })??target;
}
function showThrough(nav:HTMLElement,target:HTMLElement){
  const first=firstCompleteShortcut(nav,target);
  nav.scrollLeft+=first.getBoundingClientRect().left-nav.getBoundingClientRect().left-2;
}

function sizeShortcutEnd(nav:HTMLElement){
  const last=nav.querySelector<HTMLAnchorElement>('a:last-of-type');
  const first=nav.querySelector('a');
  if(!first||!last)return;
  const end=last.getBoundingClientRect().right;
  // Add only the tail needed for the last view's first fully visible link.
  // Without that space the browser clamps scrollLeft at the old end and
  // leaves a partial preceding shortcut, even when the active link fits.
  const entirelyFits=end-first.getBoundingClientRect().left<=nav.clientWidth;
  const start=firstCompleteShortcut(nav,last).getBoundingClientRect().left;
  const tail=entirelyFits?0:Math.max(0,Math.ceil(nav.clientWidth-(end-start)-2));
  nav.style.setProperty('--shortcut-end',tail+'px');
}

/** Reveal current link within its navigation only; no main-page scrolling. */
function useCurrentNavVisibility(active:string,alignLeading=false){
  const ref=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const nav=ref.current;
    if(!nav)return;
    const reveal=()=>{
      const current=nav.querySelector<HTMLElement>('a[aria-current]');
      if(!current)return;
      if(nav.scrollWidth>nav.clientWidth){
        const bounds=nav.getBoundingClientRect(),link=current.getBoundingClientRect();
        if(alignLeading)showThrough(nav,current);
        else if(link.left<bounds.left+4)nav.scrollLeft+=link.left-bounds.left-4;
        else if(link.right>bounds.right-4)nav.scrollLeft+=link.right-bounds.right+4;
      }
      const rail=nav.closest<HTMLElement>('.rail');
      if(rail&&rail.scrollHeight>rail.clientHeight&&getComputedStyle(rail).overflowY==='auto'){
        const bounds=rail.getBoundingClientRect(),link=current.getBoundingClientRect();
        if(link.top<bounds.top+4)rail.scrollTop+=link.top-bounds.top-4;
        else if(link.bottom>bounds.bottom-4)rail.scrollTop+=link.bottom-bounds.bottom+4;
      }
    };
    let expected=nav.scrollLeft;
    const realign=()=>{
      reveal();
      expected=nav.scrollLeft;
    };
    const isCompactPrimary=()=>alignLeading&&getComputedStyle(nav).overflowX==='auto'&&nav.scrollWidth>nav.clientWidth;
    let stopSettling=()=>{};
    const armSettling=()=>{
      stopSettling();
      if(!isCompactPrimary())return;
      // Native history can restore focus and saved scroll separately, even
      // after the new section paints. Keep its link aligned until the user
      // takes over this strip, rather than guessing how long Back takes.
      const controller=new AbortController();
      const stop=()=>controller.abort();
      stopSettling=stop;
      nav.addEventListener('scroll',()=>{
        if(Math.abs(nav.scrollLeft-expected)>1)realign();
      },{passive:true,signal:controller.signal});
      const input={capture:true,passive:true,signal:controller.signal};
      for(const event of ['wheel','touchstart','pointerdown','keydown','click']){
        nav.parentElement?.addEventListener(event,stop,input);
      }
      nav.parentElement?.addEventListener('pointermove',event=>{
        if(event.buttons)stop();
      },input);
      // Tab can start at the picker or outside this rail and make the
      // browser scroll the newly focused shortcut without a rail keydown.
      document.addEventListener('keydown',event=>{
        if(event.key==='Tab'&&event.isTrusted&&!event.altKey&&!event.ctrlKey&&!event.metaKey)stop();
      },input);
    };
    const primary=(hash:string)=>{
      const [path,query]=hash.replace(/^#\/?/,'').split('?',2);
      const views=new URLSearchParams(query).getAll('at-atlas-view');
      if(['overview','organization','trade'].includes(path)&&views.length===1&&views[0]==='workspace')return 'global-atlas';
      return path||'overview';
    };
    const onCrossSection=(event:HashChangeEvent)=>{
      if(!event.isTrusted||event.newURL!==location.href||!isCompactPrimary())return;
      // On rapid Back both hash notifications can see the final URL before
      // the intermediate section renders. That is still a section crossing.
      const section=primary(location.hash);
      if(primary(new URL(event.oldURL).hash)===section)return;
      const current=nav.querySelector<HTMLAnchorElement>('a[aria-current]');
      if(!current||primary(current.hash)!==section)return;
      realign();
      armSettling();
    };
    let watching=false;
    const syncHistoryListener=()=>{
      const needed=isCompactPrimary();
      if(needed===watching)return;
      watching=needed;
      if(needed)window.addEventListener('hashchange',onCrossSection);
      else{
        window.removeEventListener('hashchange',onCrossSection);
        stopSettling();
      }
    };
    if(alignLeading)sizeShortcutEnd(nav);
    realign();
    armSettling();
    syncHistoryListener();
    let width=nav.clientWidth;
    const observer=new ResizeObserver(()=>{
      if(alignLeading&&getComputedStyle(nav).overflowX==='auto'&&nav.clientWidth===width)return;
      width=nav.clientWidth;
      if(alignLeading)sizeShortcutEnd(nav);
      syncHistoryListener();
      realign();
    });
    observer.observe(nav);
    return()=>{
      stopSettling();
      observer.disconnect();
      if(watching)window.removeEventListener('hashchange',onCrossSection);
    };
  },[active,alignLeading]);
  return ref;
}

export function ApplicationShell({active,sectionHref,contextTitle,scopeTitle,subPage=false,researchWorkspaces=allResearchWorkspaces,mainRef,mainLabelledBy,onMainClickCapture,onNetworkEntry,filters,children}:{
  active:PrimaryPage; sectionHref:(page:CompanyPage)=>string; contextTitle?:string; scopeTitle?:string; subPage?:boolean;
  researchWorkspaces?:readonly PublicWorkspace[];
  mainRef?:Ref<HTMLElement>;mainLabelledBy?:string;onMainClickCapture?:MouseEventHandler<HTMLElement>;onNetworkEntry?:(target:string)=>void;filters?:ReactNode;children:ReactNode;
}){
  const secondaryPages:PrimaryPage[]=[...specialists,...allResearchWorkspaces.filter(page=>researchWorkspaces.includes(page))];
  const href=(page:PrimaryPage)=>isPublicWorkspace(page)?publicWorkspaceUrl(window.location.href,page):companyPages.includes(page as CompanyPage)?sectionHref(page as CompanyPage):'#/'.concat(page);
  const navRef=useCurrentNavVisibility(active+':'+subPage,true);
  const [edge,setEdge]=useState({before:false,after:false});
  const readEdges=useCallback(()=>{
    const nav=navRef.current;
    if(!nav)return;
    const before=nav.scrollLeft>1,after=nav.scrollWidth-nav.clientWidth-nav.scrollLeft>1;
    setEdge(old=>old.before===before&&old.after===after?old:{before,after});
  },[navRef]);
  useLayoutEffect(()=>{
    const nav=navRef.current;
    if(!nav)return;
    readEdges();
    const observer=new ResizeObserver(readEdges);observer.observe(nav);
    return()=>observer.disconnect();
  },[active,navRef,readEdges,subPage]);
  const browseShortcuts=(direction:-1|1)=>{
    if(direction<0?!edge.before:!edge.after)return;
    const nav=navRef.current;
    if(!nav)return;
    const bounds=nav.getBoundingClientRect(),links=Array.from(nav.querySelectorAll('a'));
    if(direction<0){
      const target=links.reverse().find(a=>a.getBoundingClientRect().left<bounds.left-1);
      if(target)showThrough(nav,target);
    }else{
      const target=links.find(a=>a.getBoundingClientRect().right>bounds.right+1);
      if(target)nav.scrollLeft+=target.getBoundingClientRect().left-bounds.left-2;
      else if(links.length)showThrough(nav,links[links.length-1]);
    }
    readEdges();
  };
  const pick=(page:PrimaryPage)=>{
    if(isPublicWorkspace(page)){
      if(!navigatePublicWorkspace(page,'picker-'+page))window.location.assign(href(page));
    }else{
      const target=href(page);
      if(page==='global-network')onNetworkEntry?.(target);
      location.hash=target;
    }
  };
  const navLink=(page:PrimaryPage)=><a key={page} href={href(page)} data-section-kind={primaryWorkspaces.some(item=>item===page)?'primary':'utility'} aria-current={page===active?(subPage?'location':'page'):undefined}
    rel={isPublicWorkspace(page)?'noreferrer':undefined}
    data-public-workspace-opener={isPublicWorkspace(page)?'rail-'+page:undefined}
    onClick={isPublicWorkspace(page)?event=>{
      if(!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&navigatePublicWorkspace(page,'rail-'+page))event.preventDefault();
    }:page==='global-network'?event=>{
      if(!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)onNetworkEntry?.(href(page));
    }:undefined}>{workspaceLabels[page]}</a>;
  return <>
    <a className="skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById('content')?.focus();}}>Skip to content</a>
    <div className={'frame app-shell'+(active==='tariffs'?' market-active':'')}>
      <aside className="rail" aria-label="Workspace">
        <header className="app-brand-strip">
          <a href={sectionHref('overview')} className="wordmark" aria-label="Pharm3r · Stago Global Regulatory Intelligence · Overview">
            <span className="brand-icon" aria-hidden="true">P</span><span className="app-brand-name">PHARM3R</span>
            <span className="app-brand-product">Stago Global Regulatory Intelligence</span>
          </a>
          <span className="app-demo-label">Public-data demo</span>
        </header>
        <div className="app-navigation-row">
          <div className="app-rail-shortcuts">
            <button type="button" aria-disabled={!edge.before} tabIndex={edge.before?0:-1} aria-label="Show previous section shortcuts" aria-controls="app-main-navigation" onClick={()=>browseShortcuts(-1)}><span aria-hidden="true">‹</span></button>
            <nav id="app-main-navigation" ref={navRef} aria-label="Main navigation" onScroll={readEdges}>{primaryWorkspaces.map(navLink)}</nav>
            <button type="button" aria-disabled={!edge.after} tabIndex={edge.after?0:-1} aria-label="Show more section shortcuts" aria-controls="app-main-navigation" onClick={()=>browseShortcuts(1)}><span aria-hidden="true">›</span></button>
          </div>
          <details className="app-more">
            <summary>More <span aria-hidden="true">⌄</span></summary>
            <nav aria-label="More workspaces">{secondaryPages.map(navLink)}</nav>
          </details>
        </div>
        <label className="section-picker"><span>Go to section</span><select aria-label="Go to section" data-public-workspace-picker value={active} onChange={e=>pick(e.currentTarget.value as PrimaryPage)}>
          {active==='market'&&<option value="market" disabled>{contextTitle??'Market view retired'}</option>}
          <optgroup label="Primary workspaces">{primaryWorkspaces.map(page=><option key={page} value={page}>{workspaceLabels[page]}</option>)}</optgroup>
          <optgroup label="More workspaces">{secondaryPages.map(page=><option key={page} value={page}>{workspaceLabels[page]}</option>)}</optgroup>
        </select></label>
      </aside>
      {filters&&<div className="app-filter-band">{filters}</div>}
      <div className="workspace">
        <div className="app-masthead"><nav className="app-location" aria-label="Breadcrumb"><a href={sectionHref('overview')}>{scopeTitle??scopeFor(active)}</a><span className="app-separator" aria-hidden="true">›</span><strong aria-current="page">{contextTitle??workspaceLabels[active]}</strong></nav></div>
        <main id="content" ref={mainRef} aria-labelledby={mainLabelledBy} tabIndex={-1} onClickCapture={onMainClickCapture}>{children}</main>
      </div>
    </div>
  </>;
}

export function PageHeading({kicker,title,description,titleRef,titleId,focusable=false,compact=false,children}:{
  kicker:string;title:string;description:string;titleRef?:Ref<HTMLHeadingElement>;titleId?:string;focusable?:boolean;compact?:boolean;children?:ReactNode;
}){
  return <div className={compact?"hero app-page-heading app-page-heading--compact":"hero app-page-heading"}>
    {!compact&&<p className="kicker">{kicker}</p>}
    <h1 id={titleId} ref={titleRef} tabIndex={focusable?-1:undefined}>{title}</h1>
    <p className="page-description">{description}</p>
    {children&&<div className="page-actions">{children}</div>}
  </div>;
}

/** Shared sibling navigation. Each href retains only its own scoped parameters. */
export function WorkspaceNavigation({label,active,links}:{label:string;active:string;links:readonly {id:string;label:string;href:string}[]}){
  const ref=useCurrentNavVisibility(active);
  return <nav ref={ref} className="app-workspace-nav" aria-label={label}>
    {links.map(link=><a key={link.id} href={link.href} aria-current={link.id===active?'page':undefined}>{link.label}</a>)}
  </nav>;
}
