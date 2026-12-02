import {routeHref,selectClaims,type Release,type Route} from './model.ts';

type Ft900Period={printedLabel:string;value:number;period?:string;revisedMarkerPrinted?:boolean};
type Ft900Issue={statisticalMonth:string;releaseDate:string;periods:readonly Ft900Period[]};
export type Ft900ComparisonMode='first-prints'|'same-period';
export type Ft900Print={
  issueMonth:string; publicationDate:string; statisticalMonth:string;
  label:string; value:number; origin:'first-print'|'published-comparator'; revisedMarkerPrinted:boolean;
};
export type Ft900Comparison={mode:Ft900ComparisonMode;prints:readonly [Ft900Print,Ft900Print];axisMaximum:number};
const exactMonth=/^\d{4}-(0[1-9]|1[0-2])$/;
const exactDate=/^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;

function monthAfter(month:string){
  const [year,n]=month.split('-').map(Number);
  return n===12?String(year+1)+'-01':year+'-'+String(n+1).padStart(2,'0');
}

function monthlyPrint(issue:Ft900Issue,periodIndex:0|1,month:string):Ft900Print|undefined{
  const period=issue.periods[periodIndex];
  if(!exactDate.test(issue.releaseDate)||!period||period.period!==month||!period.printedLabel||
    !Number.isSafeInteger(period.value)||period.value<0)return;
  return {issueMonth:issue.statisticalMonth,publicationDate:issue.releaseDate,statisticalMonth:month,
    label:period.printedLabel,value:period.value,origin:periodIndex===0?'first-print':'published-comparator',
    revisedMarkerPrinted:period.revisedMarkerPrinted===true};
}

// Use only exact monthly cells from each original issue, never YTD/Annual or calculated deltas.
export function tradeFt900Comparison(issues:readonly Ft900Issue[],latestMonth:string,earlierMonth:string,mode:Ft900ComparisonMode):Ft900Comparison|undefined{
  if(!exactMonth.test(latestMonth)||!exactMonth.test(earlierMonth)||earlierMonth>=latestMonth)return;
  const byMonth=new Map(issues.map(issue=>[issue.statisticalMonth,issue]));
  if(byMonth.size!==issues.length)return;
  const earlier=byMonth.get(earlierMonth),latest=byMonth.get(latestMonth);
  if(!earlier||!latest)return;
  const a=monthlyPrint(earlier,0,earlierMonth);
  const successor=byMonth.get(monthAfter(earlierMonth));
  const b=mode==='first-prints'?monthlyPrint(latest,0,latestMonth):
    mode==='same-period'&&successor?monthlyPrint(successor,1,earlierMonth):undefined;
  if(!a||!b||a.publicationDate>=b.publicationDate)return;
  const prints=[a,b] as const;
  return {mode,prints,axisMaximum:Math.max(1000,Math.ceil(Math.max(a.value,b.value)/1000)*1000)};
}

export const receiptStatuses=['upstream_zip_and_members','upstream_members_only','unknown'] as const;
export type ShipmentReceiptStatus=(typeof receiptStatuses)[number];
export type ArchiveInputRow={month:string;status:string;memberReceipts:number|null};
type InInventory={month:string;status:ShipmentReceiptStatus;memberReceipts:number|null};
type OutsideInventory={month:string;status:'not-listed';memberReceipts:null};
export type ShipmentReceiptCell=InInventory|OutsideInventory;
export type TradeArchiveYear={year:string;tiles:ShipmentReceiptCell[];rows:InInventory[];
  counts:{listed:number;wholeZip:number;membersOnly:number;unknown:number;notListed:number}};

// A filename outside the pinned inventory and a listed filename without evidence are different states.
export function tradeArchiveYear(raw:readonly ArchiveInputRow[],year:string):TradeArchiveYear|undefined{
  if(!/^\d{4}$/.test(year))return;
  const entries=new Map<string,InInventory>();
  for(const row of raw){
    if(!exactMonth.test(row.month)||entries.has(row.month)||
      !receiptStatuses.some(s=>s===row.status)||
      (row.status==='unknown'?row.memberReceipts!==null:
        typeof row.memberReceipts!=='number'||!Number.isSafeInteger(row.memberReceipts)||row.memberReceipts<1))return;
    entries.set(row.month,row as InInventory);
  }
  const tiles:ShipmentReceiptCell[]=Array.from({length:12},(_,i)=>{
    const month=year+'-'+String(i+1).padStart(2,'0');
    return entries.get(month)??{month,status:'not-listed',memberReceipts:null};
  });
  const rows=tiles.filter((r):r is InInventory=>r.status!=='not-listed');
  if(!rows.length)return;
  return {year,tiles,rows,counts:{listed:rows.length,wholeZip:rows.filter(r=>r.status==='upstream_zip_and_members').length,
    membersOnly:rows.filter(r=>r.status==='upstream_members_only').length,unknown:rows.filter(r=>r.status==='unknown').length,
    notListed:12-rows.length}};
}

export function tradeArchiveRows(cohort:TradeArchiveYear,focusMonth:string):readonly InInventory[]{
  if(!focusMonth)return cohort.rows;
  return cohort.rows.filter(row=>row.month===focusMonth);
}

// These inputs are the validated release and its existing published-evidence route.
// Keep regulator jurisdiction, manufacturer FEI and absence of shipment evidence distinct.
export function tradeRefusalRows(release:Release,route:Route){
  if(route.page!=='trade'||route.record)return [];
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  return selectClaims(release,route).flatMap(claim=>{
    const source=sources.get(claim.sourceId);
    if(claim.topic!=='trade'||claim.grain!=='FDA refusal line'||claim.jurisdiction!=='US'||
      !/^\d{10}$/.test(claim.originalId)||!source||source.accessMethod!=='original-bytes'||
      !source.id.startsWith('fda-refusal-archive-'))return [];
    return [{id:claim.id,cells:{record:claim.title,recordDate:claim.date,evidenceJurisdiction:claim.jurisdiction,
      manufacturerFei:claim.originalId,publisher:source.publisher,locator:claim.locator},
    detail:{href:routeHref({...route,record:claim.id}),label:'Open refusal evidence',openerKey:'analytics:'+claim.id}}];
  });
}
