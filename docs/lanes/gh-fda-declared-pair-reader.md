# G/H: Read one archived FDA reporting pair in Organization

The independent [#54 source-only replay and receipt](gh-fda-declared-pair.md) verify just this public FDA snapshot observation. Open Organization → FDA facility address records → FEI 3001573851 (Gennevilliers) or FEI 2245451 (Parsippany) → **FDA-reported manufacturer and importer**. The same one observation appears on either exact as-filed identity, not two additional claims. The panel does not add to a partner count, company metric or data release. The existing recall and listing readers remain separate.

Both directed reporting sources, the internal FDA FILE ID, filed FEIs and registration keys, source row locators, packaging and retrieval dates, publisher and source digests are available offline. The FDA evidence jurisdiction remains U.S. even for the French filed address. If the companion is outside the current search, the link clearly says it clears the search only; Back restores the original filtered record. No other FEI, same-name site or unresolved registration row inherits the observation.

The production [projection](../../lanes/gh-fda-declared-pair/runtime.json) contains only the pair and its exact original evidence. Upstream discovery, unrelated controls, other rows and archive coverage totals are repository-only and absent from the production asset. The source appears as two directed FDA reports, not a verified current/factual operating role, legal relationship, partner affiliation, trade flow, shipment, importer-of-record identity or product match. FILE ID is not a REF, UDI or customs identifier. Effective dates are not reported. No change to pins, workflows, Pages, source-release records or acceptance status.

```sh
npm run ingest:integrated
git diff --exit-code -- public/data/release.json scripts/integration-inputs.json .github/workflows
npm run validate && npm test && npm run build
npx playwright test
```

Tests prove exact-match gating, the one-row production projection, unrelated FEI negatives, 320px keyboard/evidence drilldown, source fingerprints, companion navigation/Back, and no outbound request.
