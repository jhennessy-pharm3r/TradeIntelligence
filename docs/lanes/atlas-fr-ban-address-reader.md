# Atlas: French public civic address reader

Base e31dd9993048a570fd1b3a3ed9b1bb5f8d183c08; independent exact source-only [#262](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/262) and its [source methodology](c-i-fr-ban-administrative-address.md) remain distinct. This reader projects only the two allowed BAN rows: the contemporary registered-seat witness by exact SIRET 30515140900136 and the exact as-filed FDA FEI address 3001573851. Coordinates are copied only from the reviewed BAN receipt with known date, type and axes; measured accuracy is unknown. No statistical estimate, neighboring point, raw archive, legal cross-identifier or operational/site relationship is projected.

- France in the Map's point cohort contains two authoritative address points. Evidence jurisdiction France includes the exact registered seat; US includes the FDA evidence for the French address (plus the existing FDA evidence anchor for Lemgo when geography permits). No change to domain counts, canonical release, legacy exports or any unassessed layer.
- France's ordinary civic addresses show a brief local caption, so the purpose and geographic context remain visible when Natural Earth labels fall outside a close view. No new basemap data or derived centre. The existing renderer fits exact visible coordinate bounds for a multi-point cohort without including the full multipart France polygon; a closer bounded focus zoom separates the adjacent Paris-area points. Lemgo's single-point and local-context behavior, markers, tooltip pane and focus are unchanged.
- The FDA route goes only to its exact existing filed-address record. The SIRET route opens an explicitly scoped supporting Organization witness with no inherited search, no canonical record ID and no Atlas workspace flag. Both actual public link targets strip outer and analyst parameters; modifier links set noreferrer. Normal clicks use a scrubbed same-document history entry, without a new network request or a global route hook. Native Back restores the exact opening link and original private working state; Forward restores the witness. No SIRET/FEI joining or company-to-point edges.
- Source lines, dates, evidence versus geography scope and limitations appear within the Atlas table. Optional credit links to BAN and the Open Licence 2.0 do not make network requests on load.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/atlas-fr-ban-address.spec.ts tests/geographic-workspace.spec.ts tests/atlas-tooltip-layer.spec.ts tests/atlas-lemgo-local.spec.ts --workers=1
```

Canonical input, source peers, workflow, staging and deployed site are unchanged by this candidate. Public release review remains separate.
