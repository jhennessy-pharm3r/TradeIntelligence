# C/L: EPA point-eligibility screen for the three FDA U.S. address records

**No coordinates or hazard findings were admitted.** The three already verified FDA F-type address records are usable as address evidence. They do not identify an EPA facility at that address or establish a surveyed physical point. The result is scoped to two EPA archive vintages and two members per archive. It does not mean the sites do not exist, are inactive, or are absent from all EPA records.

## Sources and coverage

- Input: the [exact FDA facility-address receipt](c-fda-identity-receipt.md), only FEIs 2245451, 3004737529, 3014240198. No ImportDemo address, facility name, or coordinate was used as evidence.
- EPA publishes these downloads in its [state combined CSV catalogue](https://www.epa.gov/frs/epa-state-combined-csv-download-files): [New Jersey original](https://ordsext.epa.gov/FLA/www3/state_files/state_combined_nj.zip), [North Carolina original](https://ordsext.epa.gov/FLA/www3/state_files/state_combined_nc.zip). Two ordinary downloads of each matched exact bytes and SHA-256. Source response Last-Modified: November 4, 2026 for both. The selected archive member dates are November 3, 2026 (timezone not printed), not facility observation dates. The [EPA representative point analysis](https://www.epa.gov/sites/production/files/2015-09/documents/frs_representative_point_processing.pdf) distinguishes plotted FRS locations and geocoding methods; neither the printed accuracy value nor exact street tokens guarantee a surveyed occupied site.
- Consumed all 453,844 facility records and 495,013 alternative-name records, not contact, organization, program, or mailing-address rows. Matched **zero** of the three scoped FDA establishment name tokens in the state facility-primary and alternative-name members. Street address screening found seven other records. No street, city, ZIP, or name similarity can on its own verify legal entity, unit, occupancy, date, industry or location.

| FDA FEI | Same street number/name in FRS | Why held |
| --- | ---: | --- |
| 2245451 | 2 | Both have the same normalized printed address but distinct unrelated EPA primary names; no Stago name or alternative-name corroboration. |
| 3004737529 | 1 | Different printed locality, absent Suite 200 and no DSRV name corroboration. |
| 3014240198 | 4 | One absent suite, two different suites with the FDA city/ZIP, one different suite and city/ZIP; none corroborates the HemoSonics name. |

All seven street candidates report `ADDRESS MATCHING-HOUSE NUMBER`, accuracy value `30`. The file locations and publisher IDs are distinct systems, and the release exposes none of these candidates’ coordinates. Exact address comparison is bounded to punctuation, street and suite abbreviations, city and ZIP; it is not a fuzzy or geocoded join. Receipt locators are **one-based data record numbers excluding the header**.

## Replay and next decision

Run both exact original sets from separately retained directories. This public repo stores metadata and row locators only, no raw files, unrelated organization names, contact data, or geospatial data.

```sh
python3 -B lanes/cl-epa-frs-point-screen/replay.py \
  --archive-dir /path/to/retained-epa-zips \
  --fda-receipt lanes/c-fda-identity/registration-identity-receipt.json \
  --check lanes/cl-epa-frs-point-screen/point-screen.json
python3 -B -m unittest discover -s lanes/cl-epa-frs-point-screen -v
```

The [FacilityTest source-index runbook at the inspected pinned version](https://github.com/jhennessy-pharm3r/FacilityTest/blob/2aea8d8b31b932d46ca78e05099eec5098bb5b49/docs/FRS_INDEX_OPERATIONS.md) explicitly treats source coordinates as unverified properties. Do not call a point-level hazard adapter on these candidates. Next: only if a dated official physical-site record with exact entity/identifier, suite or parcel anchor, and applicable coordinate method becomes available, confirm source precision and then run the public hazard adapter against a pinned source vintage with boundary and no-coverage controls. No FacilityTest edits, runtime or canonical release changes, broad source absence, hazardous-material evidence, flood, exposure, or loss conclusion.
