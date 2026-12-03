# Organization: exact Taverny administrative inspection visits

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7350408282) · branch `dot/fr-taverny-inspection-reader` · base `5a8025964d912acb91a03677e0a0243e63007627`. Initial visit receipt: [independently reviewed #221](fr-taverny-georisques-visit-metadata.md). Report metadata extension: [#322 source receipt and replay](c02-fr-taverny-report-metadata.md), attached to the same visits, not new visits.

**Organization → French Sirene evidence → French administrative inspection evidence**, or `#/organization?q=30515140900078&country=FR`. In the unfiltered France reader, the introductory link opens a separate administrative evidence region. Only the exact full SIRET shows the positive record; a name, city, common SIREN, park, FDA anchor, shorter identifier, or the administrative page number alone cannot open the result. The same-park SIRET **30515140900144** remains just its existing Sirene registry card and does not inherit the visits. The positive source is not an inserted Sirene registry record or a link to a different legal entity. Browser Back returns to the exact opener in France; Forward restores the exact evidence focus. A deep link works with no external fetch.

The typed projection keeps the printed operator label, municipality, SIRET `30515140900078`, Géorisques establishment number `0006510732`, and exactly two existing visit dates from **Inspections → Date inspection**. Each visit now carries the corresponding report’s front-page date, printed agency reference, attachment-label date, posting-date unknown and exact source locators. For the 25 March 2025 visit the report cover is dated **24 April 2025**, not the **29 April 2025** date in the publisher attachment label. Neither date is treated as posting or publisher update. The 29 March 2024 visit’s report cover and attachment label both give **22 April 2024**; their agreement does not establish posting. The 2 December 2026 index retrieval and 3 December 2026 original-report retrieval dates are not publisher updates or event dates.

The existing two original HTML detail fingerprints differ but reproduce the same metadata and remain visible in the optional audit. The agency attribution and Open Licence 2.0 link travel with the bounded metadata. No raw reports, direct attachment URLs, report narratives (including the Franconville operator account), technical details, local-authority PDF data or negative case receipts are shipped. The optional original link addresses only the exact publisher's establishment record.

These two dated observations are not a complete history, compliance/permit result, current activity, an operating location or footprint, hazard, FEI, product, shipment or trading-partner determination. No canonical counts, exports, source packages, coordinates/maps, upstream, permissions, workflow or Pages changes. This draft is independent of the frozen Phase 8.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/administrative-inspection-evidence.spec.ts tests/fr-sirene-establishment-reader.spec.ts --workers=1
```
