# D/J — Eight exact Health Canada instrument identities (source only)

[Issue #1 lane](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349312093) · branch `dot/ca-mdall-other-equipment-identities`. [Health Canada MDALL catalogue](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) and [official API guide](https://health-products.canada.ca/api/documentation/mdall-documentation-en.html), under [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Attribution: **Health Canada — Medical Devices Active Licence Listing**. Contains information licensed under the Open Government Licence – Canada. Source facts are normalized; no originals, marks or personal fields are republished.

## Independent exact identities and dates

Health Canada's device-name search is discovery only: eight exact bounded query strings, 99 response rows, eight selected exact parent licence × device-ID tuples and 91 response rows not admitted. Three queries returned valid empty arrays; no assertion of absence, availability or portfolio coverage. The two independent acquisition sets both had **26/26 exact public HTTP 200 JSON responses** (8 name probes, 8 exact device objects, 8 exact parent licence objects, 2 exact company objects); paired bodies were byte-identical. The source guide, licence catalogue and government reuse notice were also fetched and pinned. All originals captured December 2, 2026 UTC. Every selected name response must agree with the exact device object including label, device dates and original parent licence number; the exact licence object must in turn name the correct MDALL company ID, independently checked through the company endpoint.

| Parent licence / internal device ID | Device label as filed | Device added | Device removed as recorded |
| --- | --- | --- | --- |
| 14320 / 546856 | STA SYSTEM - STA COMPACT INSTRUMENT CLASS 2 | 2010-03-15 | 2019-01-04 |
| 14329 / 550269 | STA COAGULATION SYSTEM - STA COMPACT INSTRUMENT CLASS 3 | 2010-06-03 | Not supplied |
| 63771 / 240324 | AMAX DESTINY PLUS COAGULATION ANALYZER | 2007-12-27 | 2019-09-06 |
| 69138 / 217551 | STA-R EVOLUTION SYSTEM - ANALYSER | 2005-08-22 | 2024-11-19 |
| 72389 / 225745 | STA-R EVOLUTION SYSTEM - INSTRUMENT | 2006-09-26 | 2025-05-26 |
| 81122 / 540434 | STA SATELLITE - ANALYZER | 2009-11-04 | 2019-01-10 |
| 82155 / 531221 | DESTINY MAX - INSTRUMENT | 2010-03-02 | 2020-09-30 |
| 83441 / 543568 | STA SATELLITE - ANALYZER | 2010-07-22 | 2019-03-05 |

Each **as-filed label** expressly identifies an analyzer or instrument. “CLASS 2” and “CLASS 3” are literal name suffixes, not risk classification claims. Configurations, software, kits, supplies and other near results are not projected. Six parents list **103099 · DIAGNOSTICA STAGO SAS** and two (63771 and 82155) list **131868 · TCOAG IRELAND LIMITED**. These are filed licence-company roles only, not physical manufacturers, labelers, owners, market operators or a proven affiliation. Identical satellite labels have distinct licence/device pairs and source dates. The source records one absent device-removal date; there are two non-null parent-row dates in the API's recorded licence cancellation field and six missing. Separate first issue at licence grain, device-in-licence addition and removal, parent row end and refresh (**2026-12-01**), and December 2 capture. No present licence status is inferred from any of these historical fields or their absence. The captured source rows are not a product census, device authorization, product market or shipment report.

## Separation and replay

Zero overlap with [the four existing #69 MDALL tuples](d-j-ca-mdall-equipment-receipt.md); shared parent licence IDs are deliberately not treated as same device or a replacement. Existing frozen ImportDemo discovery, FDA listing identities and AccessGUDID pairs are unchanged; no cross-source or cross-market join by label, class, FDA identifier, device label identifier, REF or variant. No product-use, handling, materials, commercial availability, site, ownership, legal assessment, custody or trade inference. No source acquisition at runtime or app/deployment changes.

The [source receipt](../../lanes/d-j-ca-mdall-other-equipment/receipt.json) holds exact source URLs, byte lengths, fingerprint, name-results index (zero-based), exact device/parent/company root selectors and typed facts. For replay retain each independently acquired body as `<stem>.1.json` and `<stem>.2.json` with the three pinned guide/rights HTML files, outside the repository. URLs and names are listed for each pin. Changed source bytes, revived same-label different IDs or different roles require a new review, not a silent replacement.

```sh
lane=lanes/d-j-ca-mdall-other-equipment
for s in 1 2; do
  python -B "$lane/replay.py" /path/to/exact/originals --set "$s" --check "$lane/receipt.json"
done
MDALL_OTHER_ORIGINALS=/path/to/exact/originals python -B -m unittest discover -s "$lane" -v
```

Next: independent original replay and narrow display review. Any future reader may combine country navigation but must not combine unrelated FDA or MDALL counting grains or change canonical findings/exports.
