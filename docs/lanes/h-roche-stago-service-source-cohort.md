# H/B – German service role and distinct U.S. identity hold

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7346905116). Source-only, after six already held leads in #185/#186. Two role leads checked, eight exact original byte receipts, two observed HTTP holds, zero admissions. No application, canonical source/count, partner list, Organization map, workflow or Pages changes.

## German service disclosure: one verified observation, no qualifying interval

The [Roche-hosted public list](https://shell.navifyportal.roche.com/media/misc/de/de-de/distribution-list/Liste_Unterauftragnehmer_Service.pdf) returned HTTP 200 without credentials (1,282,555 bytes, four physical pages). Narrow visual inspection and independent crop OCR locate the service principal, **Roche Diagnostics Deutschland GmbH**, in the header on physical page 1 and the reported provider, **Stago Deutschland GmbH**, in a single services row on physical page 3. This is one reported administrative service relationship (support, maintenance and installation), not a signed agreement. No device-family strings, technical content, importer/distribution, supply-chain, exclusivity or shipment facts are projected. The [alternate public link](https://shell.navifyportal.roche.com/media/misc/de/de-de/distribution-list/liste-unterauftragnehmer-230816.pdf) returned HTTP 403 in the one attempt; no original or second role observation verified, no retry or substitute path.

| Date or evidence type | Meaning and limit |
| --- | --- |
| 2026-12-02, 13:28:17 UTC response header | Captured public observation only. Neither effective date nor continuity. |
| PDF metadata 2026-05-12 and response Last-Modified 2026-05-22 | Separate file/transport metadata; embedded title is not a printed issue date. No printed date dating this relationship verified. |
| FY2025 ownership and 2026-03-18 statement signature | The [Roche-filed FY2025 financial report](https://www.lobbyregister.bundestag.de/media/9a/5f/851343/Jahresabschluss-Roche-Diagnostics-Deutschland-GmbH-2025.pdf) identifies Mannheim court **HRB 708167** at physical p. 10, signature at p. 22, and reports the two wholly owned edges up through Roche Deutschland Holding GmbH and Roche Finanz AG at p. 23. Signature date does not move the stated ownership period. The distinct [Roche Group FY2025 report, physical p. 154](https://assets.roche.com/f/176343/x/4b728dadb5/fb25d.pdf#page=154) separately distinguishes the similarly named Roche entities within its corporate report; same issuer group, not independent legal proof of continuity. |

Stago’s [affiliate directory](https://www.stago.com/stago-group/stago-worldwide/worldwide-stago-affiliates/) original names the exact German service provider, and the directory address matches the role row after whitespace normalization. This is a first-party affiliate claim, not a date-effective equity record. A [BfArM-hosted supplier letter, p. 2](https://www.bfarm.de/SharedDocs/Kundeninfos/DE/08/2025/42894-25_kundeninfo_de.pdf?__blob=publicationFile#page=2) remains a browser-indexed-only Düsseldorf **HRB 65801** locator; the exact direct original returned HTTP 503 in this environment. No retry, downloaded status, or registry extract asserted.

**Individually keyed exclusions:** [Roche Diagnostics GmbH](https://assets.cwp.roche.com/f/94122/x/f3d266869c/factsheet-diagnostik-distributionszentrum-fur-europa.pdf#page=5) separately identifies itself as Mannheim court **HRB 3962**; the Roche FY2025 group report lists both names separately. [Tcoag Deutschland GmbH](https://api.gleif.org/api/v1/lei-records/391200R1EWRCWR115356) is separately keyed **HRB 5903**, LEI **391200R1EWRCWR115356**; it is not the provider in the list. No group or address-based replacement of either exact endpoint.

**Disposition: held.** Roche group control has positive supporting evidence at the FY2025 document grain, but neither the dated coverage needed by the observed service role nor legal agreement dates and interval are established. Keep the undated source relationship and date-limited ownership distinct; no extension to current affiliation or admission as Trading Partner.

## United States: HNL legal name clarified for a different date

The [HNL issuer announcement](https://www.hnl.com/resources/press-releases/announces-partnership-with-stago) is dated **2024-07-30** and names **Diagnostica Stago Inc.** No executed agreement or exact HNL signatory is offered by that source. The [federal court memorandum](https://www.govinfo.gov/content/pkg/USCOURTS-paed-5_24-cv-01142/pdf/USCOURTS-paed-5_24-cv-01142-0.pdf#page=1) (E.D. Pennsylvania, no. **5:24-cv-01142-GAW**, document **28**, physical p. 1, footnote 1, filed **2025-02-10**) explicitly identifies **Health Network Laboratories, LLC** as the proper legal name in that proceeding, distinguishing the caption's **L.P.** variant. The original was verified; the useful datum is only the court's limited named-party clarification. Do not treat it as a conversion date, a conclusive LP/LLC history, ownership, or a retrospective join to July 2024, and do not expose any personal case details. This lead remains held independently of the German role.

## Replay, rights and handoff

[Receipt](../../lanes/h-roche-service-cohort/receipt.json) lists the eight exact publicly retrieved URLs, file lengths and SHA-256s, and the two observed failures without claiming original bytes. Only bibliographic metadata and bounded factual administrative observations are recorded. [Roche Germany legal notice](https://www.roche.de/rechtliche-hinweise) and [Stago Germany notice](https://webde.stago.com/additional-topics/footer/impressum/) do not support redistribution of protected source materials. The publisher submission hosted by the Bundestag is not a blanket licence. [GLEIF terms](https://www.gleif.org/en/meta/lei-data-terms-of-use) allow reuse of the underlying LEI data under CC0; [GovInfo scope](https://www.govinfo.gov/help/uscourts) covers the published federal court source. No source excerpt, role table copy, financial report text, pages, contact data or images are published. App display/reuse or partner admission would need a separate review of the precise evidence and effective dates. No source outreach or circumvention was attempted.

Re-run against the exact retained originals and the three observed header files (successful Roche list, failed alternate list, failed BfArM letter), named as listed in the replay. Python 3, Tesseract and Poppler are required; no network action is performed. Use a writable temporary location with adequate space.

```sh
python -B lanes/h-roche-service-cohort/replay.py --originals <temporary-original-source-directory>
python -B -m unittest discover -s lanes/h-roche-service-cohort -v
npm run validate && npm test
```
