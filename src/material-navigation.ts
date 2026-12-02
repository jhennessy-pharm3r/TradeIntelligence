import {useEffect,type MouseEvent} from 'react';
import {materialRegisterHref,materialRegisterHrefForRef} from './material-evidence';
import {parseRoute,type Claim} from './model';
import {insertPrefix} from './vn-equipment-insert-policy';

const key='tradeIntelligenceMaterialReverseHistory';
type Traversal={from:string;to:string;ref:string};
type Entry={ref:string;side:'source'|'register'};
// Exact old/new fragments live only until the first fragment event, never in history state.
let pending:Traversal|undefined;

function replaceMarker(entry:Entry){
  try{
    history.replaceState({...history.state,[key]:{ref:entry.ref,side:entry.side}},'');
    return true;
  }catch{
    // Leave ordinary fragment navigation available if history state cannot be stored.
    return false;
  }
}

export function rememberHardwareMaterialReverse(event:MouseEvent<HTMLAnchorElement>,claim:Claim){
  if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const from=location.hash,to=materialRegisterHref(claim),route=parseRoute(from);
  if(!to||event.currentTarget.hash!==to||route.page!=='products'||route.record!==claim.id)return;
  const transition={from,to,ref:claim.relatedKey};
  if(replaceMarker({ref:transition.ref,side:'source'}))pending=transition;
}

function matchesSource(hash:string,ref:string){
  const route=parseRoute(hash);
  return route.page==='products'&&route.record===insertPrefix+ref;
}

/** Defer only the two exact graph edges this reader owns; ordinary finding focus is untouched. */
export function useHardwareMaterialNavigation(){
  useEffect(()=>{
    let frame=0;
    const follow=(event:HashChangeEvent)=>{
      cancelAnimationFrame(frame);
      const oldUrl=new URL(event.oldURL),newUrl=new URL(event.newURL);
      const {hash:from}=oldUrl,{hash:to}=newUrl;
      const requested=pending;pending=undefined;
      if(oldUrl.origin!==newUrl.origin||oldUrl.pathname!==newUrl.pathname||oldUrl.search!==newUrl.search||location.hash!==to)return;
      if(requested&&from===requested.from&&to===requested.to)replaceMarker({ref:requested.ref,side:'register'});
      const entry=history.state?.[key] as Entry|undefined;
      if(!entry||typeof entry.ref!=='string')return;
      const register=materialRegisterHrefForRef(entry.ref);
      if(!register)return;
      const atRegister=entry.side==='register'&&register===to&&matchesSource(from,entry.ref);
      const atSource=entry.side==='source'&&register===from&&matchesSource(to,entry.ref);
      if(!atRegister&&!atSource)return;
      frame=requestAnimationFrame(()=>{
        if(location.hash!==to)return;
        if(atRegister){
          const heading=document.querySelector<HTMLElement>('[data-hardware-material-register] h3');
          if(heading){heading.tabIndex=-1;heading.focus();}
        }else{
          const link=[...document.querySelectorAll<HTMLAnchorElement>('a[data-hardware-material-reverse]')]
            .find(node=>node.dataset.hardwareMaterialReverse===entry.ref&&node.hash===register);
          link?.focus();
        }
      });
    };
    window.addEventListener('hashchange',follow);
    return ()=>{window.removeEventListener('hashchange',follow);cancelAnimationFrame(frame);pending=undefined;};
  },[]);
}
