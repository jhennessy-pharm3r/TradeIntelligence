import type {Route} from './model.ts';
const base='https://www.boe.es/borme/dias/2011/';
export const madridColmanSheet='H M 514067';
export const madridColmanEntries=[
 {id:'100105',entry:1,recorded:'2011-02-22',published:'2011-03-04',label:'Incorporation under Colman Business SL',
  facts:'The entry names GOLDEN LAW SL as sole shareholder and prints 9 February 2011 as the start of operations. It does not show that Stago operations had begun.',
  keys:['colman business sl','golden law sl'],printed:12162,page:11,href:base+'03/04/pdfs/BORME-A-2011-44-28.pdf#page=11'},
 {id:'181067',entry:2,recorded:'2011-04-12',published:'2011-04-26',label:'Stago International SAS entered as sole shareholder',
  facts:'The same entry changes the company’s stated business purpose and its Madrid registered office. It gives no acquisition closing date or evidence of operating activity.',
  keys:['stago international sas'],printed:21719,page:9,continues:10,href:base+'04/26/pdfs/BORME-A-2011-79-28.pdf#page=9'},
 {id:'277733',entry:4,recorded:'2011-06-20',published:'2011-06-30',label:'Legal name changed to Diagnostica Stago SL',
  facts:'The legal name changed on the same Madrid sheet. A switch to a board of directors was recorded in this notice, not a separate shareholder change.',
  keys:['diagnostica stago sl'],printed:33154,page:32,href:base+'06/30/pdfs/BORME-A-2011-124-28.pdf#page=32'},
] as const;
export const madridRepresentativeEntries=[
 {"id":"277734","entry":5,"recorded":"2011-06-20","published":"2011-06-30","page":32,"printed":33154,"href":"https://www.boe.es/borme/dias/2011/06/30/pdfs/BORME-A-2011-124-28.pdf#page=32"},
 {"id":"300580","entry":6,"recorded":"2011-07-07","published":"2011-07-18","page":20,"printed":36414,"href":"https://www.boe.es/borme/dias/2011/07/18/pdfs/BORME-A-2011-136-28.pdf#page=20"},
 {"id":"357432","entry":7,"recorded":"2011-08-10","published":"2011-08-31","page":3,"printed":45508,"href":"https://www.boe.es/borme/dias/2011/08/31/pdfs/BORME-A-2011-166-28.pdf#page=3"},
 {"id":"375286","entry":8,"recorded":"2011-09-05","published":"2011-09-19","page":7,"printed":49895,"href":"https://www.boe.es/borme/dias/2011/09/19/pdfs/BORME-A-2011-178-28.pdf#page=7"},
 {"id":"384895","entry":9,"recorded":"2011-09-14","published":"2011-09-26","page":11,"printed":51930,"href":"https://www.boe.es/borme/dias/2011/09/26/pdfs/BORME-A-2011-183-28.pdf#page=11"},
] as const;
const normalize=(v:string)=>v.trim().toLowerCase().replace(/\s+/g,' ');
export function selectMadridColman(route:Route){
 if(route.page!=='organization'||route.record||route.jurisdiction!=='ES')return [];
 const q=normalize(route.q);
 if(!q||[normalize(madridColmanSheet),'madrid 2011','colman business sl','diagnostica stago sl'].includes(q))return madridColmanEntries;
 return madridColmanEntries.filter(e=>e.id===q||e.keys.some(k=>k===q));
}
