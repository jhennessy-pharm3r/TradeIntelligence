# C/I/M — public Natural Earth boundary source receipt

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330354328), branch `dot/public-country-boundary-receipt`. Source-only follow-on to [#61](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/61). Nothing here registers a reader or changes `public/`, pins, workflow, app, upstream, or deployment.

## Official source and right to use

The [Natural Earth 1:110m Admin 0 Countries download page](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/) identifies version **5.1.1**. The publisher's [terms](https://www.naturalearthdata.com/about/terms-of-use/) identify the vector distribution as public domain. Attribution for traceability: “Made with Natural Earth.” The publisher documents its generalized de facto boundary convention. This is a navigation outline, not evidence of any legal boundary, address, coverage, country presence, entity, territory, market, site, shipment, route or sovereign claim.

Downloaded the publisher [country ZIP](https://naturalearth.s3.amazonaws.com/110m_cultural/ne_110m_admin_0_countries.zip), 210.08 KB on the publisher page, **214976 bytes** subject to the exact byte receipt, SHA-256 `0f243aeac8ac6cf26f0417285b0bd33ac47f1b5bdb719fd3e0df37d03ea37110`. All seven original archive members' bytes and SHA-256 are pinned in [receipt.json](../../lanes/cim-public-country-boundary/receipt.json). The entire minified project export is not a substitute for those original pins. Cross-checked the parser's five exact original members (CPG, DBF, PRJ, SHP and SHX) against immutable raw paths at [publisher v5.1.1 commit `9380cca83db5f9aef52d5e762765100745f84b27`](https://github.com/nvkelso/natural-earth-vector/tree/9380cca83db5f9aef52d5e762765100745f84b27/110m_cultural); all five were byte-identical. Both VERSION files say 5.1.1, with CRLF in the publisher ZIP and LF in the Git snapshot; their exact hashes are pinned separately. The publisher archive is a moving URL, so its full hash is checked before extraction on every replay and the independently pinned commit locks the exact source member payloads.

## Reviewed projection

Of 177 original records, four exact WGS84 source features are selected and 173 excluded from this scope. The only projected property is `countryCode`. The German and Irish records are Polygons; France and the US are MultiPolygons. Native SHP/SHX indexed records preserve all source parts, nesting and coordinate positions; there is no geometric simplification. Output uses longitude/latitude rounded to 12 decimals (serialization precision only, not data accuracy), right-hand winding, stable code order, and `24,000` bytes max. The original, very close Alaska vertex positions are retained, not collapsed by conversion. No selected source has an interior hole. A synthetic test explicitly exercises preservation and winding of a hole and an independent island, and rejection of a hole without a single parent. Unsupported geometry types and half-world edge jumps fail closed. This parser is intentionally bounded to the exact reviewed shapefile, not a general shapefile normalizer.

| Code | Original FID (zero-based) | Exact `ADM0_A3 / ADM0_ISO / ISO_A2 / ISO_A2_EH / WB_A2` | Parts | Positions (incl. closure) |
| --- | ---: | --- | ---: | ---: |
| DE | 121 | DEU / DEU / DE / DE / DE | 1 | 58 |
| FR | 43 | FRA / FRA / -99 / FR / FR | 3 | 74 |
| IE | 133 | IRL / IRL / IE / IE / IE | 1 | 13 |
| US | 4 | USA / USA / US / US / US | 10 | 447 |

France is admitted only when all five attributes agree with the exact tuple in the pinned publisher release; `ISO_A2=-99` is not mapped globally. The original France feature retains its French Guiana component. This does not admit a separate GF join key or imply an observed address in French Guiana or any other component. Do not use these geometries to translate between alternate regional/territorial codes, add country-level measurements, or assign an unsupported country. The only reference join tested is the exact known code of a filed-address observation (7 FDA rows across US 3, FR 2, DE 1, IE 1); the two unresolved FEIs remain unassigned. The source asset contributes **zero physical site coordinates**, no point/line geometry, no markets/routes and no new business rows.

Derived [country-boundaries.geojson](../../lanes/cim-public-country-boundary/country-boundaries.geojson) is **17,168 bytes**, SHA-256 `55f7f5963bf7f929597d8ad05dbfdd3f708b05556047cdc72c2504d4f5af5baf`. No SVG was generated, and there is no dependency or fetch in the deployed/runtime path.

## Exact replay and tests

From repository root, use Python 3, curl and GDAL CLI (checked with 3.10.3; used only to read selected DBF attributes). The normalizer reads native shapefile rings and validates bounds/winding itself; it verifies both originals before parsing and byte-compares the pinned result.

```sh
python -B lanes/cim-public-country-boundary/replay.py
python -B lanes/cim-public-country-boundary/replay.py --archive /path/to/original-country.zip --immutable-dir /path/to/immutable-members
python -B -m unittest discover -s lanes/cim-public-country-boundary -v
node --test tests/public-country-boundary.test.mjs
```

A changed original hash, token, ambiguity, position bounds or output digest should fail rather than update the pins. The node tests enter standard Quality via `npm test`. A later, independently approved evidence navigator would need to demonstrate its filtered known/unassigned behavior, no label-based joins, accessible equivalent list, mobile keyboard and Back support, and local-only networking. No coordinates or coverage should be inferred from the basemap no matter what future visualization consumes it.
