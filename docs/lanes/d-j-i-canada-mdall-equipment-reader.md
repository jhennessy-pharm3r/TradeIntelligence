# D/J/I — Canada supporting MDALL equipment reader

[Issue #1 lane](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331056204) · `dot/ca-mdall-equipment-reader` · baseline `5b6b46ce70de0b68ac6dd2665589c5df0701054f` (includes #69 source receipt and #70 Pakistan reader). No changes to upstream, pins, released source/claim data, global metrics, exports, stage or live deployment.

## Open it in app

In Products & materials with the evidence jurisdiction unfiltered, follow **View Canada supporting equipment evidence**. The usual Products URL receives `country=CA`; the current search is preserved, and Back restores the earlier view. No new route grammar, synthetic finding or product-ID route. The existing search separately narrows supporting equipment by the checked equipment/parent/company fields and literal identifiers. A selected tuple still shows all its reviewed identifier rows. Canada is the regulator source jurisdiction only; none of this data enters published findings, exports or counts. Other jurisdictions, record detail, Organization, Partners and Evidence Library do not show the reader.

## Exact source limits

- The reviewed [#69 Health Canada source receipt](d-j-ca-mdall-equipment-receipt.md) binds company ID `103099` and the four exact licence–device observations, three device IDs and nine label rows. First-issue, device-addition/removal, identifier-addition/removal, database refresh and capture dates are distinguished. A date not shown or a removal in a device row does not establish parent licence status, current sale, or a complete company portfolio. No licensed/approved/current status indicator is presented.
- The two **STA COMPACT MAX** rows are separate exact licence/device pairs despite shared identifier strings; the two **STA R MAX** rows share an internal ID but retain separate licence/date and independently checked locator. The older `69138/812253` row is corroborated by the archived name response. The exact device-ID response contains the single `97027/812253` record, not full history. No reassignment, transfer, company/site history, licence validity, UDI or cross-market identity is inferred.
- The two literal Max 3 substring searches are shown at full scope or individually when that exact query is typed. Their zero rows are only the checked responses, not broader absence or product status. Unmatched broader searches do not reuse either control. There are no formulation/material, permission, trade, route, shipment or site claims.
- The in-app minimum source projection bundles exact company, record dates and numeric/name locators plus URL/SHA pairs and Open Government Licence – Canada attribution. Captured originals and input byte/response-time/raw-result metadata are not redistributed. Clicking primary audit links is optional; no government fetch is needed to use the reader.

## Verification

From the repository root: `npm run validate`, `npm run build`, `npm test`, and `npx playwright test tests/canada-mdall-equipment-reader.spec.ts`. Focused tests verify the exact reviewed field list, separate historical/ID-only record grains, dates, label rows and negative scopes; Chromium covers 320px keyboard/Back, shared label searches, literal and broad no-match behavior, optional audit display, bundle negatives, no outbound or extra government payload requests, and unchanged export. Underlying #69 replay remains unchanged. The release projection remains byte-identical (SHA-256 `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`).
