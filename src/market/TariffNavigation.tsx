import {WorkspaceNavigation} from '../ApplicationShell';
export function TariffNavigation({active,currentHref}:{active:'catalogue'|'historical';currentHref:string}){
  return <WorkspaceNavigation label="Tariff workspaces" active={active} links={[
    {id:'catalogue',label:'Pharmaceutical catalogue',href:active==='catalogue'?currentHref:'#/tariffs'},
    {id:'historical',label:'Historical USITC schedules',href:active==='historical'?currentHref:'#/tariff-reference'},
  ]}/>;
}
