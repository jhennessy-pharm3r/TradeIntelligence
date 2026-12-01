# E: Safety Data Sheet original-index and access coverage

On base `3298b6e7e166575e2a19b78a3486c9de8391ac76`, independently re-fetched the two manufacturer PDFs named in ImportDemo `d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`, `data/stago/sds/index.json`. Both sources match the recorded original bytes, page count and visible page-1 date.

| Original manufacturer index | Page-1 date | Pages | Legacy pointer rows | SHA-256 |
| --- | --- | ---: | ---: | --- |
| [Stago](https://ifu.stago.com/fileadmin/user_upload/10-Stago_Corporate/IFU___SDS/LIST1_FDS_MSDS_EUROPE_EN_20251216.pdf) | 2025-12-16 | 2 | 63 | `897b18c9770c28064f4f87dcfbcce4d1348d9d0037c210c864707f9e085dd1bc` |
| [BioCytex](https://ifu.stago.com/fileadmin/user_upload/10-Stago_Corporate/IFU___SDS/LIST1_FDS_MSDS_EUROPE_EN_20230427.pdf) | 2023-04-27 | 2 | 55 | `804c0cd6285b6bb27492f7d58650d22363d436c0bfa2788ab70f0122e17823d5` |

118 normalized legacy pointer rows across 73 distinct REF strings, with zero individual direct URLs in the pinned inventory. These are not counts of verified individual safety sheets, kit formulations, distinct product identities, or market availability. “Europe” is a filename scope label only. No jurisdiction or subsequent revision is asserted. The public panel presents index bibliographic facts and fingerprints only, without individual contents, source rows, product references or original PDFs. Original index links are optional; no runtime access needed.

## Bounded individual document investigation

The [manufacturer’s public lookup](https://ifu.stago.com/detail/) downloaded with HTTP 200. Its provided country selector and REF search form were submitted for three ordinary document references (one standard accessory control and two ordinary cleaning product identifiers), in the France and US selections. Six HTTP 503 responses were observed from the current environment (the responder is not proven to be the origin); zero individual originals, publication dates, exact scopes or product-level bibliographic facts could be independently verified. Neither the upstream inventory nor this access result establishes that an individual SDS is unavailable elsewhere or supports a negative material conclusion. No sign-in, guessed document URL, authorization bypass, mirror scraping, supplier outreach or formulation extraction.

## Replay

The accompanying receipt identifies exact files and original SHA-256 values. Use the links above to save the indexes as `stago-2025.pdf` and `biocytex-2023.pdf`. Capture the public lookup GET as `portal.html` and, only if reproducing access, save the observed response headers for each listed country/REF pair as `<country>-<REF>.headers`, using the form action and fields published on the lookup page. The replay intentionally fails on changed index bytes, portal bytes or access outcome rather than silently claiming equivalence. The access check is historical and environment-specific; changed access requires a fresh review.

```sh
python -B lanes/e-sds-coverage/replay.py --upstream <ImportDemo Checkout> --originals <temporary directory>
python -B -m unittest discover -s lanes/e-sds-coverage -v
npm run ingest:integrated && npm run validate && npm test && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

The validated public artifact includes only bibliography and access totals. Detailed probe inputs and receipts are repository-only and are excluded from built JavaScript by test. Index bibliography is visible on the unfiltered Evidence Library page and stays outside company claim/metric scope. Data release remains `integrated-2026-12-01-0d645a07546f` (96 findings/28 sources) with exact unchanged data SHA `986cadfe7b01b6f660c8159afe16fbb3301d00a036c4e4ff18c5c0d0d534653f`. Receipt SHA `3d4c5674352bfe311b209f63bf2980c35c7893cb464a8b14904909c93a610990`; public projection SHA `360e37f910772d93eb55735aa03fcec2be46304ca3927b734d0be06c507ef7e0`; build manifest `11a1caa1cd6019f7b7be8d325e9f400f34a1dc1ccdf49101ec026c656571e4a2`. No upstream, settings, workflow, Pages pin or deployment changes.
