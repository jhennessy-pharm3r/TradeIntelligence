# C03: Three exact FDA registered importer/manufacturer reporting pairs

This source-only extension of the [one existing declaration witness](../gh-fda-declared-pair/receipt.json)
checks the three discovery pairs previously outside its scope. These are
**FDA's two published registration-and-listing reporting directions**. They
are not Customs entries, shipments, evidence of an importer of record, or
a determination of whether any relationship is active or external.

The [FDA download layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download)
names the registered-importer-by-manufacturer and manufacturer-by-importer tables.
Each was obtained by an ordinary direct FDA HTTP 200 on December 3, 2026,
and matched the exact previously reviewed archive SHA-256. The registration
and registration-listing inputs are existing authorized official originals,
independently replayed with exact SHA-256 and complete ZIP member CRC checks.
All four member dates are **November 30, 2026 (un-zoned packaging metadata)**;
no actual declaration, role effective, or activity date is asserted. The
pinned public ImportDemo file supplied exactly four candidate FEI and importer
registration-key pairs, not evidence or names.

## Exact reconciliation

All rows are scoped to the filed importer **FEI 2245451 / FDA registration
key 12815**. Match the filed manufacturer registration key, importer
registration key and exact FDA FILE ID. Neither a matching firm name nor a
bare FILE ID is a match. The terms “manufacturer report” and “importer
report” refer only to the separate directions in these FDA files.

| Reported manufacturer FEI (filed country) | Manufacturer reports | Importer reports | Both | Manufacturer only | Importer only | Distinct pair × FILE IDs |
|---|---:|---:|---:|---:|---:|---:|
| 3003565434 (FR) | 113 | 69 | 58 | 55 | 11 | 124 |
| 3003943960 (DE) | 4 | 11 | 4 | 0 | 7 | 11 |
| 3008386529 (IE) | 28 | 56 | 28 | 0 | 28 | 56 |
| 3-pair subtotal | 145 | 136 | 90 | 55 | 46 | 191 |

All 90 bilateral pair × FILE IDs and 55 manufacturer-only IDs, and one of
the 46 importer-only IDs, have an exact companion in the **separate FDA
registration-listing file keyed to the manufacturer registration key and
FILE ID**. For 45 importer-only IDs that exact companion was not present in
this snapshot. The listing match is an administrative check, not a commercial
product or additional declaration. A one-sided report or missing listing
companion is not a contradictory report and does not establish an absent
relationship, listing obligation, current registration, or operating site.
One deterministic bilateral listed witness per additional pair retains
FDA FILE ID and logical source-row locators only. No witness becomes an
additional runtime/canonical fact.

Four source-wide record totals checked: Registration 45,129; manufacturer
report 262,394; importer report 154,892; registration listing 339,783.
Five exact filed facility-address rows are retained as identifier, country,
and locator metadata and four selected non-facility-address rows are excluded.
The Registration CSV requires its previously reviewed producer dialect;
logical row 12837 is width-ambiguous and outside the exact scope tokens,
and row 14343 has an extra trailing empty field. The held row is counted
but cannot supply an identity. The old Gennevilliers FEI 3001573851 /
FILE ID 1597742044 positive witness reconciles to both reviewed logical
locators and is outside all 3-pair totals. No archive gaps are filled, and
no trader, owner, regulator permission, rank, tariff or product inference is made.

## Reproduce

Use the exact original datasets identified by byte hash, member, CRC and
publisher URL in [the receipt](receipt.json). The inputs are mutable at their
normal published URLs; a changed package fails this replay rather than
replacing the reviewed version. Run against authorized local original files
and the exact public ImportDemo discovery object at its listed commit path.
The implementation itself makes no network requests.

```sh
lane=lanes/c03-fda-registered-import-reporting
python3 -B "$lane/replay.py" --archives "$FDA_ORIGINALS" \
  --discovery "$FDA_ORIGINALS/discovery.json" --check "$lane/receipt.json"
C03_DECLARED_ORIGINALS="$FDA_ORIGINALS" python3 -B -m unittest discover -s "$lane" -v
```

The FDA source, review date and optional original evidence paths are credited;
see the [FDA website policy](https://www.fda.gov/about-fda/about-website/website-policies).
The repository includes only limited public administrative facts, counts and
fingerprints; no source ZIP or raw file, entry keys, addresses, contacts,
names, product/material or third-party text. This does not claim rights to
republish original submissions or change any source or access policy.
