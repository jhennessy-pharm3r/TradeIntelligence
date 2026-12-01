# G/H: One FDA importer/manufacturer reporting observation (source only)

A [pinned ImportDemo discovery file](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/importer_relationships/normalized.json) suggested four manufacturer-FEI/importer-registration-key pairs. This scope independently replays **one** pair from first-party FDA sources; three are unassessed. Only the candidate keys were used for discovery. No role, field, date, registry status, or product relationship came from the comparator.

## What the FDA publisher records

- **Manufacturer as filed for this observation:** Diagnostica Stago - Gennevilliers, establishment FEI `3001573851`, FDA registration key `79431`, as-filed registration number `8043723`, filed country FR. **Importer as filed for this observation:** DIAGNOSTICA STAGO, INC., FEI `2245451`, FDA registration key `12815`, as-filed registration number `2245451`, filed country US. `Registration.txt` logical records **29207 and 71** (header included) agree with the independent [#36 facility receipt](c-fda-identity-receipt.md). One same-key agent row was excluded; no name or contact from that row retained. FEI, registration number, and FDA registration key are different fields even when two values coincide.
- **Manufacturer reports registered importer:** On FDA FILE ID `1597742044`, the FDA's **Registered Importers Identified by Manufacturer** table reports importer key `12815` and establishment registration key `79431`; locator `Reg_Imp_ID_by_Manu.txt`, logical record **115070**.
- **Importer reports manufacturer:** On the same FDA FILE ID, the FDA's **Manufacturers Identified by Importers** table reports importer registration key `12815` and manufacturer registration key `79431`; locator `Manu_ID_by_Imp.txt`, logical record **90355**, source importer-manufacturer ID `72271`.
- The FDA archives were retrieved and the observations checked **2026-12-01 UTC**. All three unzoned member metadata dates indicate **2026-11-30 packaging**. No event date, legal effective date, start/end or current relationship status can be established from these files. The [FDA weekly file layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) names the two source directions and fields. Neither archive has a dated per-row relationship field.

## Coverage reconciliation

Two original downloads per archive agree by SHA-256. The [source receipt](../../lanes/gh-fda-declared-pair/receipt.json) gives the exact archive URLs, hashes, byte counts, members, packaging timestamps and logical record locators. The parser processed 45,129 Registration, 262,394 manufacturer-report and 154,892 importer-report logical data rows. For this exact registration-key pair it observed **11** rows from each directed archive: **10** shared FILE IDs, **12** distinct FILE IDs unioned and **one per direction** present only in that file. There were no duplicate chosen-table FILE IDs for this pair. The two rows for **one exact FILE ID** are the only admitted role observations (one observation, two source rows, 20 other same-pair rows not admitted). A one-sided FILE ID is not disproved or an absent relationship. Three other comparator pairs, other FDA weekly snapshots, and the nonregistered-importer file are outside this replay.

These are reports in a specific public FDA snapshot, not independent evidence of an actual shipment or product identity; the FDA FILE ID is not a REF, DI, customs ID, or import transaction. Do not infer regulatory compliance, authorization, present registration, commercial contract, manufacturing site/activity, corporate affiliation, external status, importer-of-record status, trade flow, or historical continuity. No products, contact details, raw sources, addresses, frontend surface, company findings, workflows, or Pages pins changed. This does not add to the Trading Partners list/count. A future source reader would require its own review, retain this grain and date distinction, and must not convert the pair into an external partner.

## Replay

```sh
mkdir -p /tmp/fda-declared-pair
for name in Registration Reg_Imp_ID_by_Manu Manu_ID_by_Imp; do
  curl -fL "https://www.accessdata.fda.gov/premarket/ftparea/$name.zip" -o "/tmp/fda-declared-pair/$name.zip"
done
python -B lanes/gh-fda-declared-pair/replay.py --upstream /path/to/ImportDemo --archives /tmp/fda-declared-pair
python -B -m unittest discover -s lanes/gh-fda-declared-pair -v
```

Weekly endpoints move. A changed archive hash is not an acceptable replacement for these original captures and needs an independent-vintage check. The script requires local access to the exact original archives to replay; it does not contact FDA at runtime.
