import evidence from '../lanes/d-i-fda-drvv-listing-reader/runtime.json';
import {selectTaiwanLicenceCohort,taiwanLicenceReceipt} from './taiwan-licence-cohort';

export const olderDrrvTaiwanSnapshotDate=taiwanLicenceReceipt.capturedOn;
export const olderDrrvTaiwanLicence='衛署醫器輸字第021934號';
const [permit]=selectTaiwanLicenceCohort(olderDrrvTaiwanLicence);
const matches=evidence.olderReferencedModels.filter(model=>permit?.licence===olderDrrvTaiwanLicence&&permit.devices.some(d=>
 d.licence===olderDrrvTaiwanLicence&&d.basicDi===model.primaryDi&&d.model===model.registryModelAsFiled));
export const allOlderDrrvTaiwanModelsMatch=matches.length===evidence.olderReferencedModels.length&&matches.length===3;
