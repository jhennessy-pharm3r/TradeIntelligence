# C04 — Bounded Italian weekly instrument-register coverage

**Source-only; no instrument records added.** The Italian Ministry of Health's [weekly change exports](https://www.dati.salute.gov.it/it/dataset/dispositivi-medici-variazioni-settimanali/) are separate from the [full register snapshot already reviewed](d-j-it-rdm-instruments.md). The catalogue displays a November 16, 2026 update date, but links dated November 16, 23 and 30. Those dates identify the source archives, not the effective date of any row, first publication of a device or the date or type of an individual change. All three CSV archives were captured from the publisher on December 4, 2026 UTC.

| Linked archive date | Logical rows | Nonblank VAT field | Exact target VAT matches | SHA-256 of official CSV ZIP |
| --- | ---: | ---: | ---: | --- |
| November 16, 2026 | 2,521 | 977 | 0 | `e937e060ed4cc169a96ffd960dec83d312762d54c5b770433940f159e6cc3866` |
| November 23, 2026 | 3,371 | 1,157 | 0 | `badd5087aa357806930e4d2d30a878195ebbe72a6971d7292606c1604c149950` |
| November 30, 2026 | 2,715 | 1,885 | 0 | `fce3a8a7650c96f31caf693148441ee8b8b026d9753e424be73a5cda1a9a3e11` |
| **Total** | **8,607** | **4,019** | **0** | |

The 8,607 source rows yielded **8,239 distinct type × RDM identifiers** across the three files: **344** rows repeat a key within an archive and **24** additional key occurrences repeat across archives. These are not counts of revisions, distinct commercial products or registered devices in Italy. The [Ministry data dictionary](https://www.dati.salute.gov.it/dati/documenti/DatasetDispositiviMedici_v1.1.pdf#page=3), pp. 2–3, defines the type × RDM key, manufacturer for type 1, assembler for type 2, and an EU VAT field separate from the Italian-only fiscal code.

The bounded check found zero printed matches for Diagnostica Stago's exact company VAT identifier (keyed against the [public company legal notice](https://www.stago-uk.com/additional-topics/footer/disclaimer-privacy-policy/)), zero in the bounded format and exact printed company-name checks, and zero matches to the ten previously reviewed ordinary instrument keys. **4,588** VAT fields were blank, and no row provided a French country-prefixed VAT format control. The check admitted no additions and identified no matching target rows to hold or exclude; alternate identifiers, other companies, other weeks, other parts of the register and unprinted or differently formatted identifiers remain unassessed. It does not establish product or company absence, current authorization, status, availability, market activity or affiliation.

**Attribution:** Italian Ministry of Health (Ministero della Salute), *Dispositivi medici – Variazioni settimanali*, November 2026 archive links, under [Italian Open Data Licence v2.0](https://www.dati.gov.it/iodl/2.0/). Only adapted aggregate facts and provenance are included. No source rows, individual identifiers, technical fields or source terms are republished.
