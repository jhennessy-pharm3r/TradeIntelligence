# C02: Exact STAGO INDIA Level 1 legal-identity record

The official **GLEIF Global LEI Index** returns the exact legal name **STAGO INDIA PRIVATE LIMITED**, LEI **335800EGSHHKVNY7G995**, and India Companies Register identifier **U33110DL2013FTC247473** in both registered and validated fields. Both roles use registration authority code **RA000394**, which GLEIF dictionary v1.9 resolves to the Companies Register under India's Ministry of Corporate Affairs. GLEIF supplies the corroboration qualifier **FULLY_CORROBORATED**. One exact legal unit, two namespaced identifiers, one verified authority code. This is the primary public GLEIF Level 1 record, **not a freshly acquired MCA-register extract**. The frozen STAGO-031 row is discovery only; no site/name-based roster join or group admission.

| GLEIF field | Exact supplied value |
| --- | --- |
| Entity creation timestamp | 2013-01-17T18:30:00Z |
| Initial LEI registration timestamp | 2025-07-15T09:53:42Z |
| Last LEI-record update timestamp | 2026-05-27T06:47:37Z |

The source timestamps are deliberately not converted to a local incorporation day, event interval or operational dates. The independent GLEIF entity and LEI-registration status fields are respectively ACTIVE and ISSUED at the captured record, not state standing, continuous operation, current compliance or a dated business role. No claims about places, physical operations, ownership, financial info, group scope, counterparties, authorization or shipments.

**Rights and verification.** Attribute **Global Legal Entity Identifier Foundation, Global LEI Index**. Selected primary LEI data are available under [GLEIF data terms](https://www.gleif.org/en/meta/lei-data-terms-of-use/) and [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), not terms for unrelated publications or company-register access. Two ordinary exact LEI originals returned HTTP 200 (author-observed) on **2026-12-04 UTC**, one exact byte-identical pair at 2,587 bytes per body. Offline replay verifies retained bytes rather than HTTP status. The independent authority lookup reuses the exact GLEIF dictionary original retained in the [earlier review](c02-de-lemgo-legal-history.md), compares only RA000394, and is **not** a second fresh dictionary capture. No raw data, unrelated names/IDs, contact, personal, address or classification fields are distributed. No canonical facts, runtime, staging, release or upstream changes.

```sh
lane=lanes/c02-in-stago-lei
python -B "$lane/replay.py" "$PRIVATE_LEI/a/lei.json" "$AUTHORITIES"
python -B "$lane/replay.py" "$PRIVATE_LEI/b/lei.json" "$AUTHORITIES"
STAGO_IN_GLEIF_ORIGINALS="$PRIVATE_LEI" GLEIF_RA_V19_ORIGINAL="$AUTHORITIES" python -B -m unittest discover -s "$lane" -v
```
