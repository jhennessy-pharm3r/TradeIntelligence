# D/J: Ten exact Italy Ministry of Health instrument-register records

The Ministry of Health publishes the [Dispositivi medici export](https://www.dati.salute.gov.it/it/dataset/dispositivi-medici/) under the [Italian Open Data Licence v2.0](https://www.dati.gov.it/iodl/2.0/); [AgID's official reuse guide, p. 88](https://www.agid.gov.it/sites/agid/files/2024-05/lg-open-data_v.1.0_1.pdf#page=88) describes attribution. Attribution: Italian Ministry of Health (Ministero della Salute), Dispositivi medici, 30 November 2026 export. TradeIntelligence selected factual register fields and displays report dates at day precision. No source files, copied technical text, classification guidance, or use/method/material fields are republished.

## Exact original and grain

Two independent direct GETs of the dated official [CSV ZIP](https://www.dati.salute.gov.it/sites/default/files/opendata/DISPO_RDM_1_20261130_csv.zip) returned matching HTTP 200 bodies, **57,701,308 bytes each**, SHA-256 `fd550af1d0743f3fc1e0d53bd2a13bb53a1393f77088fea124aaf3801ccd1d02`. Only member `DISPO_RDM_1_20261130.csv`: 529,533,140 uncompressed bytes, CRC32 `52657dac`, member packaged on 2026-11-30 03:01:12 without recorded time zone. The catalogue page separately dates the update 30/11/2026. Original retrieved December 2, 2026 UTC. The [original version 2.0 dictionary](https://www.dati.salute.gov.it/dati/documenti/ID_1_16_Dataset_Dispositivi_medici_v2.0.pdf#page=2) is 77,859 bytes and three pages, SHA-256 `49831d399548b34900f9d56daa6d376cd2965e43d8d0caaa74fbaf6f2c101a40`.

Dictionary page 2 defines `progressivo_dm_ass` as unique **together with** `tipologia_dm`. Type 1 here uses the manufacturer field, not an assembler, and is not a risk class. `data_prima_pubblicazione` records completion of the initial notification to the Ministry and stays unchanged across certain later updates; it is not a licence issue, authorization, market-entry or effective date. The cohort preserves the literal date field, including its midnight placeholder, and reads it at day precision in app. Identical printed names do not indicate duplicate IDs, replacement, a link to one another, or equivalence abroad.

| Type / RDM number | Printed instrument name | Initial notification completed | Original logical record, header included |
| --- | --- | --- | --- |
| 1/1836853 | STA COMPACT MAX | 2019-07-05 | 1235275 |
| 1/1836909 | STA R MAX | 2019-07-05 | 1235330 |
| 1/2172798 | ST GENESIA | 2021-11-14 | 1543568 |
| 1/2175008 | ST SATELLITE | 2021-11-19 | 1545555 |
| 1/2175010 | START MAX | 2021-11-19 | 1545557 |
| 1/2294393 | ST GENESIA | 2022-09-02 | 1656478 |
| 1/2506197 | STA SATELLITE MAX | 2023-11-22 | 1847809 |
| 1/2506205 | START MAX (115/230V) | 2023-11-22 | 1847817 |
| 1/2829263 | STHEMO301 | 2025-06-24 | 2143811 |
| 1/2829266 | STHEMO201 | 2025-06-24 | 2143814 |

Both originals replay **2,456,008** logical data rows from the publisher; their header alone ends in an empty delimiter, consistently absent on data rows. **185** records match the exact manufacturer string `DIAGNOSTICA STAGO SAS` (not a resolved legal group). The bounded accepted cohort comprises **all 10 type-1 rows** within the two reviewed instrument classification fields `W0202020102` (four) and `W0202029099` (six) for that exact manufacturer string. There are zero duplicate admitted compound IDs, no malformed rows, **175** other exact-manufacturer rows unselected including four in the separate hardware-accessory class, and **2,455,998** total unselected records. No catalogue/referral or other-market join, expiry/status field, Repertorio inclusion flag, classification interpretation, model supersession, current authorization or availability, manufacturing site, affiliation, customer, or shipment claim is made.

## Reader and reproduction

Products & materials → **View Italy Ministry of Health instrument register records**. The same reusable read-only view used here accepts intentional register-specific grain/role/date labels, locally shipped minimal rows, exact compound keys, source-report date, original-source fingerprints and attribution. It does not bind to canonical records, another jurisdiction, numeric-only IDs, downloads, exports, or executive totals. The Taiwan reader is unchanged. Optional links audit the existing publisher source, not a required runtime request.

```sh
python -B lanes/d-j-it-rdm-instruments/replay.py /path/to/DISPO_RDM_1_20261130_csv.zip /path/to/ID_1_16_Dataset_Dispositivi_medici_v2.0.pdf
python -B -m unittest discover -s lanes/d-j-it-rdm-instruments -v
npm run validate && npm test && npm run build
npx playwright test tests/italian-administrative-instrument-register.spec.ts tests/tfda-instrument-evidence.spec.ts
```

Use the reviewed dated originals. A changed ZIP or dictionary fails closed; any different archive needs source and cohort review, not just a new hash. No settings, workflow, pins, or deploy.
