# Cambridge Quantra evaluation: ethics opinion and subsequent withdrawal

Checked December 8, 2026 UTC against two original publisher records. IRAS 256865 and NCT04274699 join the records. This receipt does not create a runtime record, operating site, product listing, commercial relationship, or trade event.

| Publisher / original record | Exact locator and observation | Evidence limit |
| --- | --- | --- |
| [UK Health Research Authority study summary](https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/point-of-care-coagulation-monitoring-in-liver-transplantation/) | Summary fields: IRAS 256865; NCT04274699; Cambridge University Hospitals NHS Foundation Trust as sponsor; proposed use of the HemoSonics Quantra analyzer in liver and multivisceral transplantation; London - City & East Research Ethics Committee favorable opinion on June 14, 2020 (20/LO/0695). | An ethics opinion is not device authorization, completed research, procurement, installation, or routine use. Listed study duration describes the plan, not actual activity. |
| [ClinicalTrials.gov study report](https://clinicaltrials.gov/study/NCT04274699) ([structured original](https://clinicaltrials.gov/api/v2/studies/NCT04274699)) | `identificationModule.orgStudyIdInfo.id` includes IRAS 256865; `statusModule.overallStatus` is Withdrawn; `designModule.enrollmentInfo` records 0 actual participants; `statusModule.lastUpdatePostDateStruct` dates the latest posted update to July 20, 2023; `sponsorCollaboratorsModule` lists Cambridge University Hospitals NHS Foundation Trust as lead sponsor and HemoSonics LLC as collaborator. | The latest update date is not a verified withdrawal decision date. The withdrawal explanation refers to an unnamed commercial partner; it does not name a supplier or establish who withdrew funding, current partnership, ownership, a transaction date, an operating site, or a shipment. |

Original response bodies were each fetched twice with matching SHA-256. Bodies and personal contact fields are not republished.

- HRA HTML: `f60ace80784c700bdb012b581ce53a16aec0db68563c3a7951692115be63e657`.
- ClinicalTrials.gov API JSON: `448a8b29fef2eb8a83f32544aa52e47ffe36440059a1e7f1f34000ce05a83efa`.

**Integration decision:** keep this as a source-only negative control. If a later reader surfaces it, preserve the two observations with their own dates and reference links. Do not use the sponsor/collaborator join to populate a customer, trading partner, facility-use, or device-adoption measure.
