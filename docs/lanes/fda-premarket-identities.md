# D/E parity increment: exact FDA 510(k) analyzer decisions

Base: TradeIntelligence `df9d0e0884bf1d07a83e3a85614dd1ae71696aee`. The [pinned ImportDemo runtime inventory](importdemo-parity.md) identifies the 35 direct-name rows. The cohort is fixed to exact K-number records with the published FDA classification code JPA; other records are not inferred or silently dropped.

| Stage | Result |
| --- | ---: |
| Legacy candidate rows (ImportDemo `d9f53ce`, `data/stago/regulatory/product_index.json`) | 35 |
| Out of scope / not evaluated: other-code K rows | 26 |
| Out of scope / not evaluated: De Novo | 1 |
| Exact K-number JPA records selected | 8 |
| FDA archive records scanned (header excluded) | 101,425 |
| Exact reconciled, admitted, distinct decisions | 8 |
| Unresolved or rejected within the selected cohort | 0 |

FDA publishes the [releasable 510(k) files](https://www.fda.gov/medical-devices/510k-clearances/downloadable-510k-files). We obtained FDA’s original [1996-current ZIP](https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip) twice; both bytes and projections matched. SHA-256 `3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7`; 6,967,539 bytes; content member `pmn96cur.txt`, ZIP member timestamp date 2026-11-30, CRC32 `eca16ee2`. The archived record locator uses logical record number, including the header. We compared exact K number, applicant as filed, device name as filed, decision date and primary FDA code. FDA’s original DECISION label for each of these selected records is represented as Substantially Equivalent (SESE). The [K212183 record](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K212183), for example, lists two device names in one K record: one decision, not two separately counted devices.

The app shows the names as filed, full K number, decision date/code, submission type, and U.S. FDA evidence jurisdiction, with an optional per-record FDA link. Use `#/products?country=US&q=JPA` or `#/products?country=US&q=K212183&record=fda-decision-jpa-k212183`. Decision status is a dated decision only, not premarket approval (PMA), current status, authorization in another country, or a link to an exact catalogue REF/UDI, material, site, shipment, or importer. No applicant or correspondent contacts, addresses, archive copies, safety/effectiveness documents, or decision PDF text are published. Current registrations, listings and the remaining premarket cohorts remain independent coverage gaps.

## Reproduce and verify

```sh
curl -fL https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip -o /tmp/pmn96cur.zip
python -B lanes/d-e-decisions/replay.py --upstream <ImportDemo local checkout> --archive /tmp/pmn96cur.zip
python -B -m unittest discover -s lanes/d-e-decisions -v
npm run ingest:integrated && npm run validate && npm test && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

The FDA download is mutable. Reuse the recorded original for exact historical replay; a different hash must be reviewed as a new vintage. The normal app replay uses checked factual rows, not live queries. All prior source and claim rows, exact pins, and trade receipts compare equal. Candidate schema 0.9 / `integrated-2026-12-01-9bffe0df52fc`: 52 findings, 27 sources, 15 original-byte receipts. Candidate release SHA-256 `ffa196b908883c8563bffdac73e19e6f08d3b507facd07cab29a3eacae911f4b`, projection `4db4d04ff4e98d0e14c35c4a9f5473ebf7bc99e8ae081d7260ef165be277392d`, build manifest `66f4f3dcb9c474853cb0aa9242b0eb0a454138a1336a6d030a7987751b389fc9`. Two archive replays, byte-identical integrated replay, 16 app/inventory + 8 F + 2 parser unit checks, production build and 22 Chromium checks passed (including 320px, blocked outbound, archive-locator drill and Back). No upstream changes, Pages updates, or deployment.
