import {useId,useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import './network-graph-viewport.css';

type Pan={left:number;top:number};
type Props={enabled:boolean;hash:string;canvas:RefObject<HTMLDivElement|null>;onBrowse:()=>void;children:(browse:()=>void,launch?:ReactNode)=>ReactNode};
type Destination='opener'|'table'|'navigation';

export function NetworkGraphViewport(props:Props){
  return props.enabled&&typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'
    ?<ModalGraphViewport {...props}/>
    :<>{props.children(props.onBrowse)}</>;
}

function ModalGraphViewport({hash,canvas,onBrowse,children}:Props){
  const title=useId();
  // Reparent the same portal host. Zoom, scroll, layers and selected nodes
  // remain the same React graph and the same DOM elements in both views.
  const [host]=useState(()=>document.createElement('div'));
  const [failed,setFailed]=useState(false);
  const inline=useRef<HTMLDivElement>(null),inside=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLButtonElement>(null),exit=useRef<HTMLButtonElement>(null);
  const hosted=useRef(false);
  const readPan=()=>canvas.current?{left:canvas.current.scrollLeft,top:canvas.current.scrollTop}:null;
  const restorePan=(pan:Pan|null)=>{if(pan)canvas.current?.scrollTo({...pan,behavior:'instant'});};
  useLayoutEffect(()=>{
    inline.current?.append(host);
    return ()=>host.remove();
  },[host]);
  const restoreInline=(pan:Pan|null,destination:Destination)=>{
    if(!hosted.current)return;
    hosted.current=false;
    inline.current?.append(host);
    restorePan(pan);
    if(destination==='opener')opener.current?.focus({preventScroll:true});
    if(destination==='table')onBrowse();
  };
  const close=(destination:Destination)=>{
    const panel=dialog.current;
    if(!panel?.open)return;
    const position=readPan();
    panel.close();
    // Reconcile now, not in the queued close event, which may belong to
    // a prior visit if the user opens the graph again before it fires.
    restoreInline(position,destination);
  };
  useLayoutEffect(()=>{close('navigation');},[hash]);
  const open=()=>{
    const panel=dialog.current;
    if(!panel||panel.open||!inside.current)return;
    const position=readPan();
    try{panel.showModal();}catch{setFailed(true);return;}
    setFailed(false);
    inside.current.append(host);
    hosted.current=true;
    restorePan(position);
    exit.current?.focus();
  };
  const browse=()=>{if(dialog.current?.open)close('table');else onBrowse();};

  return <div className="network-graph-viewport">
    <div ref={inline}/>
    {failed&&<p className="pn-note" role="status">Full-screen view is unavailable here. Use Expand canvas to make the graph larger.</p>}
    <dialog ref={dialog} className="network-graph-dialog" aria-labelledby={title} onClose={()=>{if(!dialog.current?.open)restoreInline(null,'opener');}}
      onCancel={event=>{event.preventDefault();close('opener');}}>
      <header><h4 id={title}>Full-screen Stago relationship graph</h4>
        <button ref={exit} type="button" onClick={()=>close('opener')}>Exit full screen</button>
      </header>
      <div ref={inside}/>
    </dialog>
    {createPortal(children(browse,<div className="network-graph-launch"><button ref={opener} aria-haspopup="dialog" type="button"
      onClick={open} aria-label="Open full-screen graph">Full screen</button></div>),host)}
  </div>;
}
