import {hashRouteCarryParams} from './stago-history/params.ts';
export const ukHmrcParams={role:'at-uk-hmrc-role',year:'at-uk-hmrc-year'} as const;
export const isUkHmrcParam=(key:string)=>key===ukHmrcParams.role||key===ukHmrcParams.year;
export const ukHmrcRouteScope=(hash:string)=>new URLSearchParams([...hashRouteCarryParams(hash)].filter(([key])=>isUkHmrcParam(key)));
