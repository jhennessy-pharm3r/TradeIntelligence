import type {Route} from './model';
import {LaboratoryEvidenceLedger} from './QuantraLaboratoryEvidence';
import {selectSthemoLabEvidence} from './sthemo-laboratory-evidence';

export function SthemoLaboratoryEvidence({route}:{route:Route}){
 return <LaboratoryEvidenceLedger rows={selectSthemoLabEvidence(route)}
  id="sthemo-laboratory-evidence-title" kicker="STHEMO · SUPPORTING PRODUCT EVIDENCE"
  title="sthemO laboratory evidence in France"
  description="Two published laboratory scopes name the sthemO 201 and 301. They document specific testing methods. They do not establish device identifiers, the number of instruments, a purchase or shipment, or current inventory."/>;
}
