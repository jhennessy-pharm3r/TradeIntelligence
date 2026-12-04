import './material-assessment.css';
import {FdaReagentEvidence} from './FdaReagentEvidence';

/** The public Stago edition has no generic-material scenario or export.
 * Historical family evidence and its investigation retain their existing owning reader.
 * The separate exact-REF accessory register remains in Products & materials. */
export function MaterialAssessmentWorkspace(){
  return <div className="material-assessment">
    <section className="ma-heading" aria-labelledby="stago-material-workspace-title">
      <p className="kicker">STAGO MATERIALS · EVIDENCE AND REQUIREMENTS</p>
      <h2 id="stago-material-workspace-title">Investigate Stago material evidence</h2>
      <p>Review documented historical reagent associations below. For exact accessory references, use the product evidence register. Neither cohort establishes a current formulation or a regulatory requirement. Original SDS/IFU, intended activity, destination and applicable rule conditions must be verified before a product-specific assessment.</p>
      <p><a className="atlas-view-link" href="#/products">Open Products &amp; materials</a> <a className="atlas-view-link" href="#/regulation">Review regulatory exposure and accessory evidence</a></p>
    </section>
    <FdaReagentEvidence/>
  </div>;
}
