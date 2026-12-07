import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {parseRoute,routeHref,type Route} from './model';

const key='stagoProductPreviewFocus';
type Ticket={id:string;row:string;href:string;side:'preview'|'dossier'};
const getTicket=():Ticket|undefined=>{
  const x=history.state?.[key] as Partial<Ticket>|undefined;
  return x&&typeof x.id==='string'&&typeof x.row==='string'&&typeof x.href==='string'&&
    (x.side==='preview'||x.side==='dossier')?x as Ticket:undefined;
};

export function useProductPreviewFocus(hash:string,route:Route,showingDossier:boolean){
  const preview=useRef<HTMLElement>(null),title=useRef<HTMLHeadingElement>(null);
  const previous=useRef<Ticket|undefined>(undefined);
  const parsedKey=routeHref(route);
  useLayoutEffect(()=>{
    if(hash!==location.hash||parsedKey!==routeHref(parseRoute(hash)))return;
    const old=previous.current,now=getTicket();
    previous.current=now;
    if(!old||!now||old.id!==now.id||old.href!==now.href||old.row!==now.row||old.side===now.side)return;
    if(now.side==='dossier'&&hash===now.href&&showingDossier)title.current?.focus();
    if(now.side==='preview'&&!showingDossier){
      const links=Array.from(preview.current?.querySelectorAll<HTMLAnchorElement>('a[data-product-preview-opener]')??[]);
      const match=links.filter(a=>a.dataset.productPreviewOpener===now.row&&a.hash===now.href&&a.getClientRects().length);
      if(match.length===1)match[0].focus();
    }
  },[hash,parsedKey,showingDossier]);

  const follow=(e:MouseEvent<HTMLAnchorElement>,row:string)=>{
    if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const from=new URL(location.href),to=new URL(e.currentTarget.href);
    if(from.hash!==hash||from.origin!==to.origin||from.pathname!==to.pathname||from.search!==to.search||
       parseRoute(from.hash).page!=='products'||parseRoute(to.hash).page!=='products'||!parseRoute(to.hash).q||
       from.hash===to.hash||(e.currentTarget.target&&e.currentTarget.target!=='_self'))return;
    const ticket={id:crypto.randomUUID?.()??String(Date.now())+'-'+Math.random(),row,href:to.hash};
    try {
      history.replaceState({...history.state,[key]:{...ticket,side:'preview'} satisfies Ticket},'');
      history.pushState({[key]:{...ticket,side:'dossier'} satisfies Ticket},'',to.href);
    }catch{return;}
    previous.current={...ticket,side:'preview'};
    e.preventDefault();
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from.href,newURL:to.href}));
  };
  return {preview,title,follow};
}
