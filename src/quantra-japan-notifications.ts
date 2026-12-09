import type {Route} from './model.ts';

const pmda='https://www.pmda.go.jp/PmdaSearch/kikiDetail/ResultDataSetPDF/';
const pmdaInsert=(id:string)=>pmda+'700010_'+id+'_A_01_09';
const analyzerInsert='https://www.heiwa-bussan.co.jp/wp/wp-content/uploads/AD_Quantra_v6_202606.pdf';
const roles={localRole:'Heiwa Bussan Corporation',manufacturer:'HemoSonics LLC (United States)'} as const;
export const quantraJapanNotifications={
 analyzer:{name:'Quantra analyzer',number:'13B1X00161000024',reference:'HS-001',edition:6,...roles},
 qstat:{name:'Quantra QStat cartridge',number:'13B1X00161000026',reference:'KT-0022',edition:6,...roles},
 qplus:{name:'Quantra QPlus cartridge',number:'13B1X00161000025',reference:'KT-0010',edition:9,...roles},
 revisionMonth:'2026-06',
} as const;
const d=quantraJapanNotifications;
export const quantraJapanSources={
 analyzerIdentifier:analyzerInsert+'#page=1',
 analyzerRoles:analyzerInsert+'#page=2',
 qstatIdentifier:pmdaInsert(d.qstat.number)+'#page=1',
 qstatRoles:pmdaInsert(d.qstat.number)+'#page=2',
 qplusIdentifier:pmdaInsert(d.qplus.number)+'#page=1',
 qplusRoles:pmdaInsert(d.qplus.number)+'#page=2',
 specifications:'https://www.heiwa-bussan.co.jp/quantra/',
} as const;
export type JapanNotification='analyzer'|'qstat'|'qplus';

export function selectQuantraJapanNotifications(route:Route):JapanNotification[]{
 if((route.page!=='products'&&route.page!=='regulation')||route.record||(route.jurisdiction&&route.jurisdiction!=='JP'))return [];
 const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
 if(q==='quantra'||q==='quantra hemostasis system')return ['analyzer','qstat','qplus'];
 if([d.analyzer.number.toLowerCase(),d.analyzer.reference.toLowerCase(),d.analyzer.name.toLowerCase()].includes(q))return ['analyzer'];
 if([d.qstat.number.toLowerCase(),d.qstat.reference.toLowerCase(),'qstat','quantra qstat',d.qstat.name.toLowerCase()].includes(q))return ['qstat'];
 if([d.qplus.number.toLowerCase(),d.qplus.reference.toLowerCase(),'qplus','quantra qplus',d.qplus.name.toLowerCase()].includes(q))return ['qplus'];
 return [];
}
