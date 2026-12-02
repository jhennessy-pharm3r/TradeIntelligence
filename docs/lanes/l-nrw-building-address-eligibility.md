# C/L source-only pilot: exact NRW mapped building address, Lemgo

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7349307187). Scope is the one exact ordinary-equipment business address already supported by both existing sources. This is not a facility footprint, survey, exposure assessment, new canonical fact, new runtime feature, or deployment.

## Exact existing scope, independent address point

- The canonical [Lemgo company-reported site](../../public/data/release.json) links the [Stago directory](https://www.stago.com/stago-group/stago-worldwide/research-development-centers/), Tcoag Deutschland GmbH section, as observed on December 1, 2026. The directory and the existing [FDA F-type receipt](../../lanes/c-fda-identity/registration-identity-receipt.json) report Lehbrinksweg 59, 32657 Lemgo. FDA FEI `3003943960`, registration key `117876`, `Registration.txt` logical record 1413 including header. They are separate address observations, not a legal ownership, whole-site mapping, occupancy-continuity or current-operation finding.
- The reviewed canonical release contains one German “Company-reported site” and the seven exact FDA F records contain one German address. They reconcile to one NRW candidate, no additional approved NRW company site targets in these specific inputs. This is not an inventory of all buildings, facilities or offices in Germany.
- GeoBasis NRW's openly published [original ZIP](https://www.opengeodata.nrw.de/produkte/geobasis/lk/akt/gebref_txt/gebref_EPSG25832_ASCII.zip) contains 4,513,544 statewide building-address records (no header in `gebref.txt`). The replay screened all 12,229 Lemgo records, reconciled to the official municipality-count member. Exact municipality `05766044`, street key `04374`, house number 59, blank suffix, uniquely matches `DENW17HK0000Rpgl` at one-based data record 1,247,688. The coordinate row does not itself carry a postal code. Two wrong-house-number controls were rejected: one class A point inside a mapped building and one class B point on a parcel without certain building placement.
- The data dictionary [format v3.1, page 3](https://www.bezreg-koeln.nrw.de/system/files/media/document/file/geobasis_lk_hist_dfb_gebref_ab_2025.pdf#page=3) defines quality **A** as an official house-number point inside the captured building geometry. **B** is parcel-only placement without certainty of a building; **C** is an internal cadastral house number. Neither passes this gate. Exact source ETRS89 / UTM zone 32N coordinates in metres (`EPSG:25832`) are carried as printed in the receipt. Three decimal places are encoding, not physical accuracy. No horizontal-accuracy estimate, placement survey, field verification or WGS84 transformation is asserted.

## Original provenance and replay

[Dataset catalogue and explicit reuse terms](https://www.opengeodata.nrw.de/produkte/geobasis/lk/akt/gebref_txt/) identify Bezirksregierung Köln / GeoBasis NRW, [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) and EPSG:25832. Only attributed facts for the matched business address, aggregate source counts and controls are projected; no raw ZIP, surrounding addresses, other geometries or metadata are bundled. The company-directory link preserves its existing link-only treatment.

Two ordinary HTTP 200 author captures were byte-identical: 90,258,596 bytes, SHA-256 `ff62bfc23a798f67a2371fa241ceec716a2275297a2706f88e94912a28043fce`. HTTP Last-Modified was 2026-10-15T13:26:21Z; the archive members' unzoned packaging timestamps and checksums are separately pinned in the [machine receipt](../../lanes/l-nrw-building-address-eligibility/receipt.json). The matched ALKIS object revision date 2026-10-01 is not an operating date. Capture date 2026-12-02 UTC is not an address or building opening date.

```bash
lane=lanes/l-nrw-building-address-eligibility
python3 -B "$lane/replay.py" --archive "$RETAINED_ORIGINAL_ZIP" --check "$lane/receipt.json"
NRW_ORIGINAL_ARCHIVE="$RETAINED_ORIGINAL_ZIP" python3 -B -m unittest discover -s "$lane" -v
```

The parser makes no network calls and validates full archive/member bytes, exact candidate identity, uniqueness, datum/coordinate representation and empty-suffix and placement gates. A future changed archive must be captured and independently re-reviewed, not silently accepted. The underlying field address joins on exact municipality, street, number and suffix, not on a parcel or a generic postcode centroid. The current draft awaits separate independent original-byte/parser review.

## Open gates

Admitted for this source-only draft: one mapped building address observation. Operating-site surveys: zero admitted; verified building footprint, current operation and occupancy: not assessed; hazards and loss: unknown and not queried. Keep [Morris County #141](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/141) held: unknown point placement and administrative parcel only, plus independent originals and reuse gate unresolved. Nothing here promotes that point, any other FDA street match, or the cadastral point itself to an operating premises, physical extent, plant coordinate for exposure, flood intersection or insurance conclusion. Any future in-app geographic view must first independently verify datum/transformation and uncertainty assumptions and explicitly maintain this limited point grain. This PR contains no app projection, upstream changes, workflow, merge or Pages work.
