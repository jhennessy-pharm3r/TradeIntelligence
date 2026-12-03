# C02 / Ireland — dated Bray planning evidence

Branch `dot/c02-bray-dated-site-evidence-20261203` from `f47e78daacadd5b588a92202424892e4f5f44132`. Supporting evidence inside the existing Organization → Tcoag Ireland Limited detail ([exact route](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/organization?country=IE&record=org-tcoag-ie) after integration). It uses the existing exact claim/source gate plus CRO number `482053`; it adds no search route, canonical finding, physical site, point, ownership edge, FEI link, shipment observation, release payload row or export row. No weekly registry rerun, shared status change or upstream repository change.

## Provenance and rights

- **Admitted runtime fields:** [National Planning Applications](https://data.gov.ie/dataset/national-planning-applications), Wicklow County Council application `2059`, points object 374335, sites object 497956. Address as shown by the national register, application received 24 January 2020, decision `CONDITIONAL` dated 11 March 2020, grant-date field 10 June 2020 and expiry-date field 9 June 2025. Two layer observations of the **same case**; no geometry requested or admitted.
- **Original Council sources, link only:** Wicklow County Council received list, physical/printed p15, reference 20/59, and granted list at physical/printed p7, same reference. Both corroborate associating the planning application with Tcoag. The reader links the original PDFs at exact pages; it does not reproduce the applicant row, address, description or order data from them. Two link-only observations, not extra cases.
- **Held:** No first-party site fields due to unclear reuse eligibility. An indexed Vietnam regulator-hosted certificate package was not acquired as original bytes (HTTP 503 twice) and contributes no facts, product data, role or runtime link.

The decision date is not the grant-date field. The register’s historic dates do not establish what was built, current planning status, occupancy, current operations, manufacturing, historical or current control, or a link to an FDA FEI. The existing separately sourced [FDA refusal address](c-historical-refusal-address.md) and the current weekly registration snapshot remain separate.

Four complete publisher responses, twice each, December 3, 2026: two Council PDFs kept as link-only corroboration and two narrowly scoped national register responses, all HTTP 200 and byte-identical per source. Exact HTTPS URLs, bytes, SHA-256 and physical page/object locators: [runtime projection](../../lanes/c02-ie-bray/runtime.json). The displayed register facts are adapted from the Department of Housing, Local Government and Heritage’s dataset under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the licence is not asserted for the linked Council records. No raw documents, extract bundles, response bodies, private data, neighboring planning records, operational details or coordinates are included. No publisher requests on runtime render.

```sh
python3 lanes/c02-ie-bray/replay.py
python3 -m unittest discover -s lanes/c02-ie-bray
npm run validate
npm test
npm run build
npx playwright test tests/bray-address-reader.spec.ts tests/tcoag-cro-history-reader.spec.ts
```

Replay validates retained bytes and checks the exact corroborating Council locators without reprinting content. The national register facts are admitted only if the exact Wicklow application appears once in each national source layer and all business attributes agree. A changed publisher capture fails closed for further review rather than silently updating the baseline.
