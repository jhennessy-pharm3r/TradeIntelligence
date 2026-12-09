import type {Route} from './model';
import {LaboratoryEvidenceLedger} from './QuantraLaboratoryEvidence';
import {selectSthemoLabEvidence} from './sthemo-laboratory-evidence';

export function SthemoLaboratoryEvidence({route}:{route:Route}){
 return <LaboratoryEvidenceLedger rows={selectSthemoLabEvidence(route)}
  id="sthemo-laboratory-evidence-title" kicker="STHEMO · SUPPORTING PRODUCT EVIDENCE"
  title="sthemO laboratory evidence in France"
  description="These published scopes document specific laboratory methods. Only some name exact analyzer models. The scopes do not establish purchases, shipments or current inventory."/>;
}
