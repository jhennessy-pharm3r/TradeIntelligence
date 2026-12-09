# Malaysian Tcoag registration scope and the eleven U.S. label models

Two separate first-party MMDR records now reproduce on ordinary public access. These are dated records, not proof of current marketing, authorization across all products, a change of corporate ownership, a representative transfer, shipments or import history.

| Source | Group and registration | Dated representative and period |
| --- | --- | --- |
| [Original DT100 system report, p. 1](https://mdar.mda.gov.my/frontend/web?id=10064&r=carian%2Freport#page=1) | One system, IVDC12493289918; DT100 H02000 | Utas Maju Sdn Bhd, authorized representative. Period printed July 2, 2018 to July 1, 2023. Report generation December 9, 2026 does not extend the term. |
| [Original aPTT S family entry](https://mdar.mda.gov.my/frontend/web?id=112420&r=carian%2Fview) | Separate family, IVDC5320925-199465 | All Eights (M) Sdn Bhd, authorized representative. Period printed March 19, 2025 to March 18, 2030. |

The historic system lists all eleven exact codes found in the reviewed U.S. **Version or Model** fields: [page 2](https://mdar.mda.gov.my/frontend/web?id=10064&r=carian%2Freport#page=2) has T1103, T1104, T1106, T1201, T1202, T1203, T1204, T1507 and T1509; [page 3](https://mdar.mda.gov.my/frontend/web?id=10064&r=carian%2Freport#page=3) has T1411 and T1414. Preserve the source row numbers and labels. The U.S. Catalog Number fields remain null in the original review; code overlap is not equivalence of package quantity, a second U.S. device identifier, or eleven separate Malaysian registrations. T1106 is Excel, not Excel S.

The later family contains **T1201 (10 mL)** and **T1212 (5 mL)**. Within the eleven reviewed U.S. records, only T1201 appears in this later family. The older **T1202 (3 mL)** is not listed in that entry. Do not infer market-wide absence, substitution, current status, or a representative transfer from this limited comparison.

Two ordinary captures per source were retained. The report PDFs have different raw fingerprints but identical layout-extracted text; the family HTML has different raw fingerprints but identical included role/date/variant rows. The [derived replay receipt](../../lanes/d-j-tcoag-my-record-scope-20261209/receipt.json) pins original fingerprints and compares the files against the independently reviewed U.S. identifier receipt. No original generated report, HTML, network identifiers or unrelated fields are redistributed.

To replay from the four pinned source captures (`report.a.pdf`, `report.b.pdf`, `family.html`, `family.b.html`), run from the repository root:

```sh
python lanes/d-j-tcoag-my-record-scope-20261209/replay.py \
  /path/to/pinned-captures lanes/d-j-udi-tcoag-reagent-replay/receipt.json \
  | diff - lanes/d-j-tcoag-my-record-scope-20261209/receipt.json
```
