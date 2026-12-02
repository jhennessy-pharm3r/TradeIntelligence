# E/I: Trace previously documented hardware materials

This read-only Products table turns the three already published [Vietnam-indexed accessory observations](vn-equipment-insert-evidence.md) into four REF × general material × indexed page rows. It adds no canonical finding, source, raw document, product relationship, new formulation, process, sourcing detail, requirement, or regulatory conclusion.

| Exact REF | Material / part | Indexed English page |
| --- | --- | ---: |
| 39430 | Plastic / cuvette; steel / ball inside cuvette | 6 |
| 00797 | Plastic / cylinder | 8 |
| 00801 | Plastic / cylinder | 10 |

The source is the Vietnam Ministry of Health's indexed English attachment, file 36680061. The public source is link-only and not verified original bytes; the fingerprint, verified issue/revision date, material grades/resins and completeness are unknown. The prior visible signature date for one page does not change that release-date boundary. A catalogue edition remains a separate evidence grain; the table does not import material claims from it or equate the filing jurisdiction with manufacturing, sale or current status. No product-specific requirement link qualified, so the assessment field is explicitly null / not assessed. Do not infer an exclusion, a permit, or a duty.

Choose Material in the table for the reverse investigation, or select Exact REF; the broader Products search and evidence jurisdiction continue to set the initial table scope. Each row opens the already-published exact insert detail, where the reciprocal link returns to only this REF. Same-tab Back restores filter and exact opener even when two material rows share a detail. Taking the reciprocal link focuses the narrowed register heading; Back restores the exact reverse link and Forward focuses the heading again. A local history marker retains only the allowlisted public REF and the source/register side, never prior fragments, analyst query text or table options. It applies only to exact reciprocal navigation, not ordinary table drill-through, global filters, exported links or direct URLs. The scoped table export exposes only displayed safe fields, source scope and optional exact claim links; no typed private query or new canonical export. Snapshot release remains `integrated-2026-12-02-1c67106a88e6`, 110 claims / 40 sources / 27 original byte receipts.

## Source access triage

- [Existing SDS coverage](sds-index-coverage.md) remains two index originals, 118 pointers across 73 distinct REF strings, zero direct individual links in the inventory, six historical HTTP 503s across three REF × two portal-market probes and zero verified individual originals. The [exact-set disposition replay](e-i-product-material-disposition.md) shows that only one of those three historical selectors occurs literally in the 73-string index. The other two are outside that frozen exact set; 72 index strings were not individually probed by that check, not proven unavailable. No retry was undertaken.
- [PR #174](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/174) admits only catalogue bibliography and aggregate access counts, not per-product facts from rights-held manufacturer editions. A bounded new exact-identifier search found no alternative authority-published eligible original identifying the same hardware material/day/locator; manufacturer indexed leads remain held (see [Stago terms](https://www.stago.com/additional-topics/disclaimer/)); procurement, resale and secondary indexing do not substitute. No rights-held original or individual SDS was obtained in this lane.
- Next acquisition criterion: a separately rights-eligible, replayable government-authored listing or reference explicitly naming the same exact REF and ordinary solid hardware part/material, with date/edition and locator. Keep receipt provenance and edition separate; if no exact rights-cleared original becomes available, the index-only entry remains unchanged. Other material classes stay unassessed.

```sh
node --test tests/material-evidence.test.mjs
npm run validate
npm run build
npx playwright test tests/material-evidence.spec.ts tests/product-analytics.spec.ts
```
