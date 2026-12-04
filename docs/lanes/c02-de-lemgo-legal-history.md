# C02 — Lemgo legal identity cross-check and unresolved parent evidence

**Repository evidence only.** The [previously reviewed GLEIF identity](h-roche-stago-service-source-cohort.md) is a known key, not another company or facility. An independent [exact GLEIF record](https://api.gleif.org/api/v1/lei-records/391200R1EWRCWR115356) repeats **Tcoag Deutschland GmbH · LEI 391200R1EWRCWR115356 · HRB 5903 · Lemgo**. Both the reported entity registration key and validation key use RA000288; the [GLEIF authority list](https://www.gleif.org/en/lei-data/code-lists/gleif-registration-authorities-list), v1.9, maps that code to Amtsgericht Lemgo / Handelsregister. This LEI record is not a newly retrieved German court extract. Its initial LEI-registration timestamp (2023-07-20T13:09:32Z) and last LEI-record-update timestamp (2026-05-26T13:35:21Z) do not date the German legal registration, equity, operations or occupancy. Entity and LEI status fields are source vocabulary, not a current legal-standing or operating determination. No address is reproduced or newly joined. The previously reviewed **Düsseldorf HRB 65801** remains a separate administrative key.

| GLEIF endpoint | Narrow reusable observation |
| --- | --- |
| [Direct accounting-consolidation parent](https://api.gleif.org/api/v1/lei-records/391200R1EWRCWR115356/direct-parent-reporting-exception) | An explicit direct-parent reporting exception with code `NO_KNOWN_PERSON`, not a named legal entity; no validity interval is supplied. |
| [Ultimate accounting-consolidation parent](https://api.gleif.org/api/v1/lei-records/391200R1EWRCWR115356/ultimate-parent-reporting-exception) | A distinct ultimate-parent reporting exception with the same code and date limitations, not a parent relationship. |

Both exceptions contain the same generic free-text reference mentioning France. It establishes neither a parent's identity, the parent's jurisdiction nor that the company has no parent in law. Accounting consolidation exceptions are not held shares, beneficial control, entity ownership or an exhaustive finding. The [Irish CRO 482053 name-history receipt](b-i-ie-tcoag-cro-history.md) supplies an exact Irish name and date, not a parent link to the German company. The [existing Lemgo Atlas supporting address](l-nrw-building-address-reader.md) stays an exact filed/mapped business-address witness, not proof of premises occupation or operating activity. Neither is joined into a legal conclusion.

## FY2023/FY2024 and site-role gap

The official [Company Register publication search](https://www.unternehmensregister.de/en/) opened, but this session's normal exact-name search did not yield an FY2023/FY2024 issuer original (no result payload obtained). The public [German Register Portal](https://www.handelsregister.de/rp_web/welcome.xhtml) home opened; navigating to normal search returned HTTP 503. No search result, absence or extract is inferred from those access outcomes. The official Company Register distinguishes [ordinary accessible publications](https://www.unternehmensregister.de/en/howto/registration) from certain deposited accounts that require an account and [payment](https://www.unternehmensregister.de/en/howto/costs). The retrieval class of these specific accounts is unverified. No alternate or restricted download, registration, fee, or access bypass was attempted. Third-party annual-account listings and reproductions are discovery leads only; their dates, parent/shareholder text, issuer role and usage rights are not admitted. No independently sourced dated facility-operation evidence was recovered. The already cited first-party R&D directory was not recast as a newly dated operating event.

## Attribution, originals and replay

**Global Legal Entity Identifier Foundation**, Global LEI Index, retrieved **2026-12-04 UTC** under [GLEIF LEI data terms](https://www.gleif.org/en/meta/lei-data-terms-of-use/) / [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The court-code wording is attributed to GLEIF’s official version 1.9 authorities list; no full list or unrelated rows are redistributed. All three exact API bodies were independently requested twice and matched byte-for-byte within each pair. One verified official authority-dictionary response is pinned; a separate request reached a redirect limit, not a second successful authority capture. The [allowlisted receipt](../../lanes/c02-de-lemgo-legal-history/receipt.json) contains pins and field locators, not originals, free-text response bodies, technical contents, address or contacts. No new legal identities, parent edges, address points, canonical facts or runtime records are admitted.

```sh
lane=lanes/c02-de-lemgo-legal-history
python -B "$lane/replay.py" "$ORIGINALS"
LEMGOGLEIF_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

The optional original-based tests require the three second API files suffixed `.second.json`, plus the same single verified authorities CSV. A fresh changed body or a newly named party requires fresh review. Do not use this packet to add a supplier, site, current corporate chain, FEI join or trade relationship.
