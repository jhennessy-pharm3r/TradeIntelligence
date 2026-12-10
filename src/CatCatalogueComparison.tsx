import type {ReactNode} from 'react';
import receipt from '../lanes/d-i-cat-catalogue-20261210/receipt.json';

type SourceKey=keyof typeof receipt.sources;

function CatSource({source,page,children}:{source:SourceKey;page?:number;children:ReactNode}){
  const url=receipt.sources[source].url+(page?'#page='+page:'');
  return <a href={url} target="_blank" rel="noreferrer">{children}</a>;
}

export function CatCatalogueComparison({systemLink}:{systemLink?:ReactNode}){
  return <details className="catalogue-reader-panel">
    <summary>Compare CAT software, system and training references</summary>
    <div role="region" aria-label="CAT catalogue comparison">
      <p><strong>86191 is a software package, not an analyzer.</strong> The same printed reference appears as the Thrombinoscope Package in the <CatSource source="us2019" page={28}>2019 U.S. catalogue (PDF page 28)</CatSource> and as CAT SW Pack in the <CatSource source="us2024" page={17}>2024 U.S.-hosted catalogue (PDF page 17)</CatSource>. Both rows list software and a hardware key (dongle).</p>
      <ul className="catalogue-edition-list">
        <li><strong>CAT system:</strong> <CatSource source="us2019" page={18}>86186 in the 2019 U.S. catalogue (PDF page 18)</CatSource>, <CatSource source="us2024" page={16}>86295 in the 2024 U.S.-hosted catalogue (PDF page 16)</CatSource>, and <CatSource source="global2024" page={20}>86189 in the 2024 global English catalogue (PDF page 20)</CatSource>. These are three separately printed system references; the catalogues do not establish interchangeability.{systemLink&&<small>{systemLink}</small>}</li>
        <li><strong>Canadian operator training:</strong> <CatSource source="canadaTraining">08418 in Stago Canada’s training table</CatSource> is a course that mentions the software, not a software or instrument reference.</li>
        <li><strong>ST Genesia:</strong> Stago describes an <CatSource source="genesiaOverview">analyzer based on the same principles as CAT</CatSource>, not the same product. Its <CatSource source="global2024" page={18}>2024 global English catalogue (PDF page 18)</CatSource> prints 86814 and a separate research-use-only 86938; the <CatSource source="us2025" page={14}>2025 U.S.-hosted catalogue (PDF page 14)</CatSource> also labels 86938 research use only.</li>
      </ul>
      <p>Catalogue and service evidence only. It does not establish compatibility, a device identifier, current availability or authorization, or a shipment.</p>
    </div>
  </details>;
}
