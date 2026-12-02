# D/J: Six exact Taiwan FDA ordinary instrument licence records

The [Taiwan FDA Medical Device License Data Set, #9576](https://data.gov.tw/en/datasets/9576) is listed as weekly and free under the [Taiwan Open Government Data License, version 1.0](https://data.gov.tw/license). Attribution: Taiwan Food and Drug Administration, 2026, Medical Device License Data Set (dataset 9576; 2026-11-30 CSV archive vintage). The data is released under the stated licence and subject to its conditions and obligations. TradeIntelligence selected six records and normalized presentation of issue dates and trailing English label line breaks. No raw catalogue, labelling PDF, manufacturer materials, contact detail, performance/use/method, or compositional data are redistributed.

## Evidence and source scope

Two ordinary independent GETs to the official linked [CSV ZIP](https://data.fda.gov.tw/data/opendata/export/68/csv) returned HTTP 200 and **16,423,835 identical bytes** each on December 2, 2026 UTC; SHA-256 `d15bca2326b94c937af84e4b9cbf4871e63fdde2e47323d1eee94d3c0059e502`. The sole member `68_2.csv` has 71,070,976 bytes, CRC32 `6b6e2179`, and ZIP member packaging timestamp 2026-11-30 09:40:28 (no time zone recorded). The portal separately labels dataset metadata updated at 2026-11-30 09:40 without a stated time zone; the archive date is not an effective date, source-row revision or product-event date. The separately listed JSON export returned HTTP 200 headers but timed out during transfer after 14,552,995 bytes; no original JSON record, digest or coverage admitted from the incomplete archive.

The evidence has **one full printed licence ID × exact printed English instrument label** grain. Manufacturer as listed is `DIAGNOSTICA STAGO S.A.S.` on both source rows for each ID. That does not establish a factory, operating location, legal ownership, external partner, or shipment. Six explicitly reviewed ordinary instruments were selected, not inferred from manufacturer name, all-file country or other registries. The full identifier includes the prefix; unrelated records use the same numeric suffix under another prefix. Keep near-name variants distinct. No regulatory-status, expiry, manufacturer relationship, authorization, applicant, catalogue REF, UDI, materials, use, customer, commercial or trade inference.

| Full printed licence ID | Printed English label | Printed issue date (year/month/day) | Member logical records including header |
| --- | --- | --- | --- |
| 衛署醫器輸字第020967號 | “Stago” STA-R Evolution | 2010/04/12 | 75449, 75450 |
| 衛署醫器輸字第020970號 | “Stago” STA Compact | 2010/04/13 | 75453, 75454 |
| 衛署醫器輸字第024009號 | “Stago”STA Satellite | 2012/09/10 | 43211, 43212 |
| 衛部醫器輸字第025849號 | “Stago” STA Compact Max | 2014/01/13 | 11501, 11502 |
| 衛部醫器輸字第028469號 | “Stago” STA R Max | 2016/08/04 | 17795, 17796 |
| 衛部醫器輸字第033286號 | Stago STA-Satellite Max | 2020/03/06 | 27710, 27711 |

Both exports replay all 105,218 logical data records with no malformed rows. **12** selected source rows agree on the four permitted fields and collapse only to **six** displayed licence records; both exact logical and physical end-of-record locators retained. No claim that raw source rows are identical. **105,206** unselected rows (including five numeric-suffix collisions) are not assessed as device evidence. Whitespace normalization is only trailing CR/LF on the one printed English name that contains it. The cohort is not a coverage measure of present registrations or the broader catalogue.

## Reader, replay and review

Products & materials → **View Taiwan FDA instrument records** (supporting jurisdiction `TW`). Read the exact source IDs, issue dates, locators, rights attribution and archive fingerprint without a source request. Exact full IDs and literal English names support search; no suffix-only or variant aliases. Optional original and licence links. No new company release counts, claim IDs, Evidence downloads, exports, pins, settings or staging/deployment.

```sh
curl -fL https://data.fda.gov.tw/data/opendata/export/68/csv -o /tmp/tfda-license-68.zip
python -B lanes/d-j-tfda-instruments/replay.py /tmp/tfda-license-68.zip
python -B -m unittest discover -s lanes/d-j-tfda-instruments -v
npm run validate && npm test && npm run build
npx playwright test tests/tfda-instrument-evidence.spec.ts
```

The endpoint is moving; replay requires the exact captured bytes and rejects a later archive. The receipt counts and acquisition gaps remain outside the shipped data. Independent source/display review and a later broader instrument cohort are separate.
