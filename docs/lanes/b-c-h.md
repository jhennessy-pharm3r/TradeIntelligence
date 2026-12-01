# B/C/H handoff: public corporate, site and partner evidence

**Status: pilot validated offline; not integrated or deployed.** Branch `dot/b-c-h-identity`; baseline project commit `57cf15168fcbc9946f19c666010adf6e52863d24`. No upstream repository contents or owner seed records were imported. All evidence references are public primary records or published first-party statements. Source archives and contact fields are not distributed.

## Deliverables and reconciliation

`lanes/b-c-h/observations.json` is a curated, explicit extraction, not an automated legal-register census. `validate.py` is the integration check; `source-replay.json` records independent, bounded live byte/marker probes with SHA-256 hashes of successful HTTP responses (not guaranteed immutable). Source record IDs where available, source vintage, section, limits, and links are in the input. For dates supplied as just a year or month, preserve that precision.

| Grain | Accepted | Rejected | Duplicates | App published |
|---|---:|---:|---:|---:|
| Organization labels/legal names (not a count of legal subsidiaries) | 14 | 0 | 0 | 0 |
| Organization relationships/transactions | 7 | 0 | 0 | 0 |
| Historical aliases | 1 | 0 | 0 | 0 |
| Street-address locations (including one external manufacturer) | 14 | 0 | 0 | 0 |
| Public establishment identifier observations | 2 | 0 | 0 | 0 |
| Site activities | 14 | 0 | 0 | 0 |
| Historical applicant address observations | 2 | 0 | 0 | 0 |
| Trading role observations (not transactions) | 12 | 0 | 0 | 0 |
| Sources / evidence claims | 17 / 66 | 0 | 0 | 0 |
| Coverage notes | 6 | 0 | 0 | 0 |

These are counts for the curated pilot, not discovered-source universe, and rejected counts refer to normalization of the curated input. Examples of intentionally not admitted data include the owner seed-only Lemgo FEI, generalized historical ownership by Stago over Biopool US, and any customs importer-of-record attribution. Thirteen source URLs were probed directly: nine marker matches, one retrieved with marker mismatch (French registry), three HTTP 503 (Vietnam portal direct URLs). The affected registry and Vietnam content was independently reviewed in public indexed pages; direct document byte replay is incomplete and must not be counted as a pass. Rights are conservatively link-and-facts-only. Dated source page assertions are not generalized to the present day.

## Run and integrate

From repository root:

```sh
python lanes/b-c-h/validate.py
python -m unittest discover -s lanes/b-c-h -v
python lanes/b-c-h/replay_sources.py > /tmp/stago-bch-replay.json
```

Validation rejects misbound evidence, conflicting site role attribution, numeric product refs, unsafe source URLs, nonpublic data and invented geocoding. Ingestion gate should additionally review corpus licensing, source facts and mapping before client publication. A marker probe is neither complete re-extraction nor a content-based adjudication; retain the reviewable sections and dates on each evidence claim. No original documents are vendored.

Stable IDs are table-scoped; namespace them when combining with other lanes. Evidence uses `subject_table` + `subject_id` to resolve `evidence_ids`. Country values are ISO alpha-2. `market=international` is a nonspecific distributor scope, not all countries. Each trade role is actor-directed; null counterparty is unknown or not needed for the assertion. A product ref is an exact string when present; resolve by market/source context, not by zero stripping or by product name alone. E.g. `00801` has a Lemgo declared manufacturing site, French device owner and Vietnamese declarant in distinct records. `58832` and `58833` tie SD Innovation to a Frouard declared manufacturing site and explicitly keep Stago's distinct distributor observation at product-family scope.

Use `coordinate_precision=not_geocoded` and don't put those records on a map as point locations until validated coordinates are supplied. Parsippany's 1985 510(k) address is not a facility, and the later recalling-firm FEI must not travel backwards to the 1995 address observation. Mount Olive distribution and DSRV's Clarkston manufacturing are separate. A source's organizational label and geography do not prove ultimate ownership.

## Next gates

Canonical release adapter and browser verification; French SIREN/SIRET and international register replay with verified historical dates and identifiers; company-group subsidiary/acquisition and legal-vehicle resolution; comprehensive public affiliate/manufacturing site search and adjudicated site precision; original Vietnam declarations with source file checksums if accessible and rights-reviewed; public FDA declared manufacturer/importer roles and coverage without manufacturing-location or importer-of-record inflation. No browser check or deployment claims for this standalone input.
