# C03: FDA weekly registered-import reporting boundary

This source-only audit closes a **bounded exact-key search**, not FDA import
coverage. It replays the same four authorized official originals as
[#336](../c03-fda-registered-import-reporting/receipt.json), no new source
network access. The [FDA publisher layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download)
describes the registered importer and manufacturer reporting directions. The
file members were packaged November 30, 2026 (metadata without a time zone);
this is not a filing date, commercial relationship, or role effective date.

## What was searched

Each of the seven already verified, exact weekly filed FEIs contributes one
matched registration key. Both FDA files were read through to CRC verification.
All **49 ordered manufacturer/importer key combinations**, including seven
self-pair controls, have explicit dispositions in the [machine receipt](receipt.json).
Four reproduce the exact prior reported pairs (Gennevilliers and the three
additional pairs in #336); the other **45 have no literal match in either
replayed file**. This is a scoped row result, not a claim that those facilities,
company entities, trading relationships, or shipments do not exist. No new
exact pair was admitted. There are three historical FEIs without a verified
exact filing key in this weekly archive (3002806856, 3005261996, 3009022753).
Their directional counts are **unknown**, not zero. No aliases or name-only
joins were used.

| Whole-source partition | Manufacturer report | Importer report |
|---|---:|---:|
| Both exact keys in the seven-key matrix | 156 | 147 |
| Known manufacturer key only | 0 | 0 |
| Known importer key only | 0 | 57 |
| Neither key in exact scope | 262,238 | 154,688 |
| Whole file | 262,394 | 154,892 |

Within each direction, every row belongs to one partition. Report counts
across directions are not additive. FDA FILE ID is an administrative listing
identifier, not a company identity, product, entry key or shipment.

## Held boundary and exact-join control

The 57 importer-side rows are keyed to the same already verified importer
FEI 2245451, **one unresolved manufacturer registration key**, and 57 distinct
FILE IDs. That counterparty key has no exact address row in the pinned
Registration file, no matching registration-key listing row in the pinned
Registration Listing file, and no reverse manufacturer report for this
specific pair in the pinned manufacturer-side file. This is not an external
partner or an unregistered manufacturer determination. The ambiguous known
Registration row remains quarantined; no allowed or held exact identity key
was token-matched in that malformed record.

**52 of the 57 bare FILE IDs also occur within previously reviewed pairs.**
A bare FILE ID match would misattribute those rows. Exact pairing requires
both directed registration keys plus FILE ID. Retain the 57 as held rather
than attaching a manufacturer name/FEI, inventing an identity or summing
them into known roles. No held registration key, FILE ID, address, contact,
source row payload or source ZIP is included in this receipt. No browser,
data, export, workflow, release, or official access changes were made.

## Local reproduction

Use the four existing documented original files, with the byte hashes and
CRC listed in the receipts. The command itself makes no network requests and
does not turn an updated source package into an approved replacement.

```sh
lane=lanes/c03-fda-weekly-directional-boundary
python3 -B "$lane/replay.py" --archives "$FDA_ORIGINALS" --check "$lane/receipt.json"
C03_WEEKLY_ORIGINALS="$FDA_ORIGINALS" python3 -B -m unittest discover -s "$lane" -v
```
