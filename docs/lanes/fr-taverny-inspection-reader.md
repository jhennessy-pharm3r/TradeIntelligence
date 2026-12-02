# Organization: exact Taverny administrative inspection visits

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7350408282) · branch `dot/fr-taverny-inspection-reader` · base `5a8025964d912acb91a03677e0a0243e63007627`. The [independently reviewed #221 source](fr-taverny-georisques-visit-metadata.md) is the only authority; no new acquisition or source broadened.

**Organization → French Sirene evidence → French administrative inspection evidence**, or `#/organization?q=30515140900078&country=FR`. In the unfiltered France reader, the introductory link opens a separate administrative evidence region. Only the exact full SIRET shows the positive record; a name, city, common SIREN, park, FDA anchor, shorter identifier, or the administrative page number alone cannot open the result. The same-park SIRET **30515140900144** remains just its existing Sirene registry card and does not inherit the visits. The positive source is not an inserted Sirene registry record or a link to a different legal entity. Browser Back returns to the exact opener in France; Forward restores the exact evidence focus. A deep link works with no external fetch.

The review projection keeps the printed operator label, municipality, SIRET `30515140900078`, Géorisques establishment number `0006510732`, inspected-source field locators and two literal visit days from **Inspections → Date inspection** (25 March 2025 and 29 March 2024). It separately marks the report issue, publication and publisher’s record update dates as unknown. The 2 December 2026 retrieval date is not an update or inspection day. The two original HTML detail fingerprints differ but reproduce the same metadata; both are visible in the optional audit, not treated as byte-identical. Publisher attribution and the Open Licence 2.0 link travel with the facts. No report files or links, narrative, local-authority PDF data or negative case receipts are shipped. The optional original link addresses only the exact publisher's administrative record.

These two dated observations are not a complete history, compliance/permit result, current activity, an operating location or footprint, hazard, FEI, product, shipment or trading-partner determination. No canonical counts, exports, source packages, coordinates/maps, upstream, permissions, workflow or Pages changes. This draft is independent of the frozen Phase 8.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/administrative-inspection-evidence.spec.ts tests/fr-sirene-establishment-reader.spec.ts --workers=1
```
