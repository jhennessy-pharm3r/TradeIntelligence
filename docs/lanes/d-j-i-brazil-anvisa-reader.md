# D/J/I — Brazil equipment source reader

[Issue #1 lane claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331347698) · [reviewed source-only PR #73](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/73) · [source receipt and replay](d-j-br-anvisa-equipment-receipt.md).

From **Products & materials**, open **View Brazil supporting equipment evidence**. The deep link is `#/products?country=BR`; the browser and return link preserve search text. The links for Brazil and Canada start from the *All in this release* Products view; their rows are never shown together or on a specific released finding. The published filter, findings count and exports are unchanged.

The Brazil reader displays only three reviewed Anvisa equipment registration rows. It preserves the separate registration numbers and holder labels for the two Compact Max family rows, alongside the separate STA R MAX row. The legal manufacturer and its reported country are distinct from the holder, physical facility, and evidence jurisdiction. The registration publication field, the unzoned CSV refresh field and UTC capture time are different date types. Each source row has its registration number and exact CSV physical locator. Native **Audit source files and snapshot coverage** shows the two original fingerprints, official links, 116,957 strictly parsed data rows, and the unresolved malformed line excluded without repair. No CSV/PDF content is bundled. The reader credits Anvisa and identifies that the dataset-specific licence version was not verified.

Search selects the exact reviewed rows by visible fields. Two exact literal tests of the source CSV commercial-name field are shown for the corresponding query or alongside the unsearched scope. No broad Max 3 search, alias, model table, other source vintage, or complete market coverage is implied. These observations do not establish an exact model crosswalk, authorization or status, a partner affiliation, materials, a manufacturing site or physical trade.

The small runtime JSON is a strict projection of the already reviewed receipt: exact three source rows; exact two literal controls; publisher and attribution; the two URL/hash pairs; CSV capture/refresh; parsed denominator and quarantined line number. It does not carry acquisition controls, raw lines, personal/corporate registration-number fields (CNPJ), lifecycle fields, or a global coverage, export or filtered-count integration.

Validate from a pinned checkout:

```sh
python -B lanes/d-j-br-anvisa/replay.py --originals /path/to/two/exact/captures
python -B -m unittest discover -s lanes/d-j-br-anvisa -v
npm run validate
npm test
npm run build
npx playwright test
```

Production browser tests cover the 320px route, keyboard entry and source disclosure, Back/Forward and search retention, exact registration and literal controls, Brazil/Canada coexistence, no third-party requests, and release/export/scope negatives. Local only: not an assistive-technology compliance review, a status check at the regulator, staging or live deployment verification.
