# Products: read public procurement evidence without leaving the app

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349145013) · Base `06f1dcbcce3626e79c7355404c4ccb4509050e02`. Adds one optional **Public procurement records** group under Products. It uses one shared article/audit renderer for the existing [UT San Antonio public order line](d-h-i-uthealth-stago-po-reader.md) and the [two pinned Pharmac publication stages](b-h-pharmac-decision.md). This groups source types rather than connecting entities across sources or jurisdictions.

| Jurisdiction | Reviewed grain and dates | Excluded |
| --- | --- | --- |
| United States | One unchanged January 2024 order line, original PO and line/physical page, line approval date and ordered quantity | Freight and discount are not equipment; ordered does not mean received, imported or delivered. No specific REF or DI match. |
| New Zealand | One issuer-linked procurement listing process, two individual publications. The June 13 consultation, July 25 stated close, September 24 announcement and October 1 announced listing date are distinct. The notices' separate June 12 / September 13 page footers are shown as footer dates only. | No present contract or minimum volume, Australian legal/registry identifier or New Zealand branch, actual purchase, brand/REF/DI mapping, product authorization, import/shipment or trading partner. |

The NZ runtime has only publisher and attribution, two exact printed labels, administrative days, published section locators, capture day/digests, and optional original URLs. The original source review reported nonexclusive scope and explicitly linked the two notices; no raw HTML, copyright-policy capture, proposals' product details, workbook, or out-of-scope identities are bundled. The [TED Triolab source receipt](b-h-triolab-role-evidence.md) does not establish a Stago relationship. Its existing use as a rejected role lead in Evidence Library is unchanged, and is not duplicated in this company-scoped Products context.

Products' jurisdiction picker adds **New Zealand** only in supporting scope; no change to registry navigator counts. Shareable `#/products?country=NZ` and the prior US hash let users see exact dates and locators with no outbound request. Search matches the specific allowlisted administrative fields; no cross-product or country alias. Links retain the existing query, and opening moves focus to the selected evidence, Back to the opener, and Forward back to the evidence. Optional original audits in new tabs never fetch on page load.

No canonical release, evidence exports, dependency, upstream or permission/workflow/Pages changes.

```sh
npm run validate && npm test && npm run build
npx playwright test tests/public-procurement.spec.ts tests/uthealth-stago-po-reader.spec.ts tests/product-register-coverage.spec.ts tests/products-supporting-jurisdictions.spec.ts --workers=1
```
