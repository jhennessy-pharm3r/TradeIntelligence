# Destiny Max: seven Brazilian registration names also occur in the 2009 FDA instrument review

[U.S. FDA K083896](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K083896) concerns the **Destiny Max Coagulation Analyzer**, not Destiny Plus or a reagent's individual clearance. The named original applicant was Trinity Biotech; FDA recorded a substantially-equivalent decision on July 2, 2009. The review names reagents while discussing instrument testing. The separate Brazilian Anvisa records name Stago Brasil as holder on the dated registration snapshot. Neither source establishes matching REF, UDI, formulation, package, ownership transfer, current authorization, or an import route. These are **name overlaps**, not new Product 360 product identities or API joins.

| Anvisa registration | Brazilian commercial label | FDA reviewer locator |
| --- | --- | --- |
| 81457600009 | TriniCLOT Factor VII | Review PDF p. 6, linearity row; p. 7 also names it. |
| 81457600012 | TriniCLOT Factor IX | Review PDF p. 6, linearity row; p. 7 also names it. |
| 81457600016 | TriniCLOT PT Excel S | Review PDF pp. 6–7, interferents table lists full name. |
| 81457600018 | TriniCLOT aPTT S | Review PDF p. 7, interferents table. |
| 81457600022 | TriniCLOT Thrombin Time | Review PDF p. 7, interferents table. |
| 81457600023 | TriniCHROM Antithrombin IIa | Review PDF p. 5, accuracy table, visually checked from the original page; differently shortened label on pp. 6–7 not a second overlap. |
| 81457600028 | TRINILIA D-DIMER | Review PDF p. 5, accuracy table as TriniLIA D-Dimer, visually checked from the original page. |

Ignore differences in letter case only for these seven explicit FDA commercial-name strings. Do not conflate Brazilian **TriniCLOT PT Excel** 81457600019 with **PT Excel S** 81457600016; do not match aPTT HS to aPTT S. The FDA's generic TriniCLOT Fibrinogen string does not establish the specific Brazilian Fibrinogen Kit 81457600025. Keep TriniClot D-Dimer High/Low and the Brazilian TriniCHECK D-Dimer products separate from the exact TriniLIA candidate.

Original FDA [decision review](https://www.accessdata.fda.gov/cdrh_docs/reviews/K083896.pdf#page=5), eight pages, SHA-256 `3cf4807112d5d7b523b91b63aeb9dff0ef959ee3b9bb691157143b43ed4559c3`; [applicant summary](https://www.accessdata.fda.gov/cdrh_docs/pdf8/K083896.pdf), 13 pages, SHA-256 `45270316e55fa7899ef4c0149449d4307c516faf898e05b503004a43777b8806`, retained only as separately attributed provenance. Both were fetched twice and matched byte-for-byte on December 8, 2026 UTC. The named-label rows are supported by FDA's review, not inferred from the applicant summary. The seven Anvisa IDs and commercial names cross-check the [pinned source-only receipt](../../lanes/d-j-br-anvisa-holder-equipment/other-registrations.json) for the [62-ID holder complement](d-j-i-br-anvisa-other-holder-register-2026-12-08.md). No original document, test values, personal details, new portfolio records or data exports were added. The supporting reader links the page and Brazilian registration without creating identity edges. Replay exact original bytes and names with `python -B lanes/destiny-max-name-overlap-20261208/replay.py CAPTURE_DIRECTORY` (Poppler and Tesseract for the image-only page).
