# Free Protein S: additional copies and a conflicting Colombian report

Reviewed December 8, 2026 UTC. This follows the [FDA, Dutch and Swiss exact lot comparison](j-i-free-protein-s-lot-scope-2026-12-08.md). The underlying FDA record and its quantity field are unchanged.

| Original | Verified observation and limits |
| --- | --- |
| [Irish HPRA index, March 4, 2026](https://www.hpra.ie/safety-information/safety-notices/article/summary-of-field-safety-notices-february-2026) and [HPRA PDF, page 1](https://assets.hpra.ie/data/docs/default-source/product-updates/fsn/field-safety-notices/february-2026/sta-liatest-free-protein-s-6ml_diagnostica-stago-france_advice-regarding-a-device-removal.pdf#page=1) | The index labels the 6 mL kit, but the PDF prints both kit sizes under manufacturer reference RIS-25-0064, dated January 22, 2026. |
| [Romanian ANMDMR PDF, page 1](https://www.anm.ro/_/COMUNICARI%20PRIVIND%20SIGURANTA/152.pdf#page=1) | Same manufacturer reference, date and both kit sizes. The Irish, Romanian, Dutch and Swiss copies print the same 11 full UDI strings, including all four FDA strings. These are copies of one manufacturer action, not additional lot counts or four independent local shipment lists. |
| [Colombian INVIMA report 39-2026, page 1](https://www.invima.gov.co/alertas-sanitarias/9026/pdf#page=1) | The report PDF is dated March 19, 2026 and gives internal reference RDI2603-00050. The presentation field prints S 2 as 00527 and S 6 as 00516; the case narrative reverses both number assignments. The [manufacturer catalogue, printed page 48/PDF page 50](https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=50) independently agrees with the presentation field. Neither listed Colombian registration number is linked individually to a REF by this report. |
| [INVIMA report, page 2](https://www.invima.gov.co/alertas-sanitarias/9026/pdf#page=2) | Page 1 lists Annar Diagnostica Import S.A.S. and Quimiolab S.A.S. in its importer field; page 2 records Quimiolab saying it did not import or commercialize the product. The actual importer and local lot scope remain unverified; neither omission nor a role field assigns the role to the other named company. |

The Colombian report references a separate attachment. The PDF contains no embedded files, and its related-file annotation redirected to an INVIMA maintenance page on two ordinary retrievals, not to a PDF. No Colombian lot, UK lot, local distribution count, shipment, confirmed current status or action completion is inferred. The UK remains index-only in this comparison. A secondary Brazilian distribution lead is held.

Two ordinary HTTPS captures of each of these four originals matched byte-for-byte. All Irish and Romanian page-1 full UDI strings were compared without dropping the lot, manufacturing/expiry or catalogue elements.

| Original body | Bytes | SHA-256 |
| --- | ---: | --- |
| INVIMA 39-2026 (3 PDF pages) | 388,539 | `56967c71628fab24eb88e810dd1661e480cf9ae5fc5f57f6f18575b72b49c750` |
| HPRA manufacturer notice (3 pages) | 290,760 | `6f5a3df546b10c9e2464b336b6cb4813767581d96818158167413a4896c2431d` |
| ANMDMR manufacturer notice (3 pages) | 295,987 | `a2532cecb77f4ca9930b64d179368a863eb3345fd099e22bb657cde67b8a89a9` |
| Stago catalogue (76 pages) | 5,473,321 | `e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953` |

Only factual relationships, source links and limitations are retained. No PDFs, clinical details, corrective instructions, canonical recalls or lot counts are added.
