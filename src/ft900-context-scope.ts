import type {Route} from './model';

// This independent national statistic is never scoped by company filters or records.
export function ft900ContextScope(route:Route){
  if(route.page!=='trade')return 'other-page';
  if(route.record)return 'finding-selected';
  if(route.q.trim())return 'search-active';
  if(route.jurisdiction!==''&&route.jurisdiction!=='US')return 'other-jurisdiction';
  return 'visible';
}
