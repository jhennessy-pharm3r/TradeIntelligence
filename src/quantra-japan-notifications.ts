import type {Route} from './model.ts';

const pmda='https://www.pmda.go.jp/PmdaSearch/kikiDetail/ResultDataSetPDF/';
const pmdaInsert=(id:string)=>pmda+'700010_'+id+'_A_01_09';
export const quantraJapanNotifications={
 analyzerCited:'13B1X00161000024',
 qstat:{name:'Quantra QStat cartridge',number:'13B1X00161000026',edition:6,
  localRole:'Heiwa Bussan Corporation',manufacturer:'HemoSonics LLC (United States)'},
 qplus:{name:'Quantra QPlus cartridge',number:'13B1X00161000025',edition:9},
 revisionMonth:'2026-06',
} as const;
const d=quantraJapanNotifications;
export const quantraJapanSources={
 qstatIdentifier:pmdaInsert(d.qstat.number)+'#page=1',
 qstatRoles:pmdaInsert(d.qstat.number)+'#page=2',
 qplusIdentifier:pmdaInsert(d.qplus.number)+'#page=1',
} as const;

export function selectQuantraJapanNotifications(route:Route):Array<'qstat'|'qplus'>{
 if((route.page!=='products'&&route.page!=='regulation')||route.record||(route.jurisdiction&&route.jurisdiction!=='JP'))return [];
 const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
 if(q==='quantra'||q==='quantra hemostasis system')return ['qstat','qplus'];
 if([d.qstat.number.toLowerCase(),d.analyzerCited.toLowerCase(),'qstat','quantra qstat',d.qstat.name.toLowerCase()].includes(q))return ['qstat'];
 if([d.qplus.number.toLowerCase(),'qplus','quantra qplus',d.qplus.name.toLowerCase()].includes(q))return ['qplus'];
 return [];
}
