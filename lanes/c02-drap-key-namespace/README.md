# C02 — DRAP decision references are not facility identities

This offline audit checks the single allowlisted ImportDemo regulatory-site evidence blob. The frozen upstream object matches the identical blob in the current-pin migration inventory. This is a replay of an upstream **projection**, not a fresh official DRAP original or a wider registry search. Its 22 distinct decision reference strings share one internal roster token. No source-native facility identifier is in the pinned schema. A token already used in the roster cannot serve as a regulator-issued crosswalk.

Keep this upstream grain separate from the already-reviewed [three DRAP role rows](../../docs/lanes/b-c-h-j-pakistan-drap-roles.md) across two meetings and the separate [SECP identity lead](../../docs/lanes/b-h-pakistan-cuin.md). The first supplies an importer-role establishment locator; the second a corporate identifier, not a DRAP crosswalk. The single internal token also cannot serve as an FDA facility key. Counts are not added across these grains. No partner, ownership, site, country-of-site, product, operational, or shipment claim is added. This is not an absence claim for Pakistan or the underlying documents.

The parent corporate-footprint, FDA candidate and FacilityTest scopes already have their own maintained replays and are not duplicated here. The script emits only counts and reasons to hold, with no raw data, identifiers, product facts, addresses or people.

```sh
python -B lanes/c02-drap-key-namespace/replay.py /path/to/existing/ImportDemo
python -B -m unittest discover -s lanes/c02-drap-key-namespace -v
```
