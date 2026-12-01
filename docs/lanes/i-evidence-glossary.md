# I: In-app evidence glossary and metric definitions

Branch `dot/i-evidence-glossary`, base `d9ea35d96d25ca9363ce431e40f0756ac5641e4a`. The Executive brief already explains general limits and links to the Evidence Library from its counts and footer. The Library previously had three short definitions near the end of its findings. This increment places a compact **How to read the data** card before the findings, with two optional native foldouts. Essential help remains in-app even when filters return no findings, or an exact record is selected. The internal return link keeps the search and jurisdiction; opening a foldout changes neither the current URL nor the selected evidence record.

## Terms and source scope

- Executive counts use the existing reviewed release and the same current filter rules: one per published finding, one per distinct linked source, one per FDA refusal-line finding. Release-wide archive coverage is separate. Supplemental reference and source-reader rows do not increase those executive totals.
- [FDA import refusals](https://www.fda.gov/industry/fda-import-process/import-refusals) and the app's archive receipt anchor the refusal-line/unit distinction. No shipment denominators or rates are inferred.
- [FDA FEI FAQ](https://www.accessdata.fda.gov/scripts/feiportal/index.cfm?action=common.faq) distinguishes the agency identifier from a dated physical address as reported. No current site, company owner, production or coordinates are inferred from a bare FEI.
- [FDA registration and authorization explainer](https://www.fda.gov/medical-devices/consumers-medical-devices/are-there-fda-registered-or-fda-certified-medical-devices-how-do-i-know-what-fda-approved) distinguishes establishment registration, listing, and premarket authorization. A separate 510(k) observation remains scoped to the exact decision, not a current shipment or sale.
- Manufacturer and device owner describe scoped roles. An example links to the already admitted Vietnam declaration 632785 through the project's existing source allowlist. Trading Partners eligibility is the project's separate external-affiliation rule, not a finding about the role or evidence that the regulator classifies the entity as external.
- [FDA UDI basics](https://www.fda.gov/medical-devices/unique-device-identification-system-udi-system/udi-basics) describes version/model and device labeler identity. The app maintains separate catalogue REF and DI source records; neither establishes the other by name alone.
- File access and display rights are distinct. The in-app glossary explains original checked bytes, official indexed evidence, and first-party records without a fingerprint. [USITC historical editions](https://www.usitc.gov/harmonized_tariff_information/hts/archive/list) are separate tariff reference, not current duty advice or proof of a Stago product/shipment match.

The optional external links are for audit, not runtime fetches or additional claim sources. Definitions are not legal or compliance advice. No releases, data, source counts, route schema, dependencies, permissions, workflow or deployment pins changed.

## Validation

```sh
npm run ingest:integrated
git diff --exit-code -- public/data/release.json scripts/integration-inputs.json .github/workflows
npm run validate && npm test && node scripts/check-fda-pin.mjs && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

Dedicated browser tests exercise native Enter/Space toggles and focus, official link destinations, zero outbound requests at 320px, exact source counts and selected record retention, empty results, and filter-preserving return navigation. Browser test artifacts contain a mobile screenshot. Independent review and verified publication are separate.
