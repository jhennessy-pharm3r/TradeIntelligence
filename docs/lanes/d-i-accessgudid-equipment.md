# D/I — four U.S. AccessGUDID equipment identity records

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332330883) · branch `dot/accessgudid-equipment-next-cohort` · source-only.

## Exact cohort, not a catalogue crosswalk

ImportDemo's frozen [UDI catalogue](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/udi/catalogue.json) is discovery only (162 index rows; original Git-object SHA-256 `b5452db01fd99db00983a2c53ffe9ac27e5d04d9ccfa1229e72232a523e69b0c`). The four intentionally selected equipment rows (1-based ordinals 28, 30, 31 and 34) each have one exact DI and public record key in that index, plus matching printed brand and reported labeler. The selected index model, catalogue and publication fields are explicitly null; only the first-party API establishes the values below. No other index row was evaluated for promotion. The [previous four admitted AccessGUDID records](accessgudid-exact-identities.md) are separate software records; there is no DI or public-key overlap.

On 2026-12-02 UTC, the documented [AccessGUDID v3 Device Lookup API](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) returned one original response by exact DI and one by exact public record key for each device. For each of the four pairs, the two separate selector requests returned byte-identical JSON. An initial DI request for two rows returned 503 or timed out before receiving data; ordinary retries on the exact documented endpoints succeeded. The only accepted payloads are the eight HTTP 200 captures. All four display GS1 and **DIAGNOSTICA STAGO** as the reported labeler.

| 1-based discovery row | GS1 primary DI | Printed brand | Official version/model field | Official catalogue field | Device publication date | Public record version and version date |
| --- | --- | --- | --- | --- | --- | --- |
| 28 | `03607450589900` | STA Compact Max® | `58990` | Explicit null | 2016-09-15 | 5 · 2024-01-22 |
| 30 | `03607450590265` | STA R Max® | `59026` | Explicit null | 2018-10-30 | 3 · 2023-08-02 |
| 31 | `03607450590135` | STA R Max® | `59013` | Explicit null | 2016-09-15 | 4 · 2022-09-16 |
| 34 | `03607450581041` | STA Satellite® | `58104` | Explicit null | 2016-09-15 | 4 · 2022-09-16 |

The two printed STA R Max® labels must remain separate: their primary DIs, public keys, model values and record dates differ. The version/model strings are not catalogue REFs; null does not mean a REF does not exist in another source. The device publication date and public version date describe this database record, not a commercial launch, shipping, manufacturing, or authorization date. UTC-midnight source timestamps are presented as their exact calendar dates. The reported labeler is not automatically a manufacturer, plant or external partner. No current authorization, availability, trading, performance, use, analogue, cross-market, catalogue, SKU or facility inference is admitted.

## Custody, replay and gates

The 4,813-byte [receipt](../../lanes/d-i-accessgudid-equipment/receipt.json) SHA-256 `e5ab71b8487bac38ba95d8eaa3392b77adb46437708804aafeef4279969afadf` records four factual projections, exact public keys and canonical AccessGUDID selector URLs, original sizes and SHA-256. Totals: **4 selected candidates, 8 original responses / 21,682 bytes, 4 reconciled distinct identity observations, 0 unresolved among those four, 0 published findings**. This is not a 4/162 portfolio coverage estimate.

Raw inputs are not redistributed. This receipt uses public NLM (NIH/HHS) AccessGUDID data; NLM is not responsible for or endorsing the product. See [FDA public-access guidance](https://www.fda.gov/medical-devices/global-unique-device-identification-database-gudid/accessgudid-public) and [NLM terms](https://accessgudid.nlm.nih.gov/terms), including attribution and separate D&B/GMDN restrictions. No D-U-N-S, GMDN, contact, description, material, method, software, premarket, clinical or movement fields are projected. Use individual documented exact lookups only, not web scraping. Re-fetch manually from the eight listed first-party URLs, using the exact query selectors, only when needed; save privately as `<DI>-di.json` and `<DI>-record_key.json` (keep the leading zero). The replay does not run a network query or write extracted source files. Changed bytes or metadata require separate review, not replacement or inference.

```sh
python -B lanes/d-i-accessgudid-equipment/replay.py --upstream-checkout /path/to/ImportDemo --originals /path/to/eight/captures
python -B -m unittest discover -s lanes/d-i-accessgudid-equipment -v
node --test tests/accessgudid-equipment-next-cohort.test.mjs
npm run validate
```

The replay requires the exact upstream Git blob, verifies each capture's byte bounds and digest, and accepts only matching single-primary selector results with matching model, company and source dates. Unit negatives exercise duplicate/secondary/shifted keys, missing vs null catalogue fields, leading-zero or model-as-REF drift, selector disagreement, invalid time/version and changed bytes. Next: independently repeat the bounded source replay and review the receipt; any future UI work requires a separate reviewed scope. No raw originals, application, canonical release, export, stage, pin, deployment or upstream change.
