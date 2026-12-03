# C02 France: exact Taverny inspection report metadata

[Master issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7393978559) · [machine receipt](../../lanes/c02-fr-taverny-report-metadata/receipt.json) · Source-only follow-up to the prior [Taverny visit evidence](fr-taverny-georisques-visit-metadata.md).

The [official Géorisques establishment register](https://www.georisques.gouv.fr/risques/installations/donnees/details/0006510732) returned two original report attachments for its exact Taverny record. The register header labels DIAGNOSTICA STAGO, SIRET `30515140900078`, Géorisques establishment `0006510732`. On each report cover the printed Code AIOT independently matches `0006510732`, and the visit matches that attachment's row. SIRET is the index key, not a second identifier printed on the cover. Neighbor SIRET `30515140900144` remains a separate establishment control, with no report joined.

| Existing visit (not a new event) | Report cover p1: issuing-office date and agency reference | Date prefix on index link label (not publication date) |
| --- | --- | --- |
| 2024-03-29 | 2024-04-22 · `ud95-2024-0322` | 2024-04-22 |
| 2025-03-25 | **2025-04-24** · `UD95-2025-270` | **2025-04-29**, not the printed report date |

The **2024 report, PDF p4**, recounts an operator statement: the operator said it told the prefect about cessation of an activity at its Franconville site. September 2023 appears in that account; the original notice was not inspected, so the month is not a separately verified notice date or cessation date. The 2024 item is the authority's record of the operator statement, not the original notice. It is not confirmation of overall closure, the date the activity itself ceased, transfer, current activity, FDA FEI, or a match to a particular Franconville address. No technical subject matter is republished.

**Measured cohort:** 2 of 2 displayed links downloaded as original PDFs (102,295 and 93,789 bytes), 2 ordinary reads each with byte-identical PDF pairs; 2 distinct report-level records, 1 attributed historical statement, 0 new inspection events (the 2 visits already exist), 1 exact neighbor excluded, 0 canonical/published records. The index HTML matched across both reads. The CGU responses were same length with different hashes; both replayed the same rights/attribution predicates. Raw bytes and transient response headers are not stored here. Publisher record-update and report public-posting dates remain unknown; label prefixes, report cover dates, capture date, and HTTP timestamps are distinct.

**Attribution and reuse:** DRIEAT Île-de-France, Unité départementale du Val-d’Oise, reports hosted by the French Ministry for the Ecological Transition via Géorisques, captured 2026-12-03 UTC. The official [Géorisques terms, Propriété intellectuelle](https://www.georisques.gouv.fr/cgu) apply [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) to downloadable public data held by the state and preserve third-party rights. Attribution and last-update uncertainty travel with the bounded state-authored document metadata and agency-attributed paraphrase; neither originals nor any underlying operator materials or technical contents are redistributed. No current regulatory, operational, or compliance outcomes are inferred.

## Replay and integration handoff

In an isolated unsynced local directory, save the approved official establishment HTML as `detail.html`, the CGU as `cgu.html`, and the two original attachments from the register's exact **Inspections → Rapport** cells as `report-2024.pdf` and `report-2025.pdf`. Do not commit these raw files. The replay reads SHA-256/size-pinned bytes, checks both exact index-to-attachment joins, covers and the attributed passage, and emits only allowlisted administrative evidence. Changed results fail closed; a fresh HTML wrapper may differ and is not thereby accepted. The launcher requires Python 3 and Poppler `pdftotext` (author used 25.03.0).

```sh
lane=lanes/c02-fr-taverny-report-metadata
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
TAVERNY_REPORT_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

For a subsequent independently reviewed app update, attach the cover date and citation by exact existing visit key to the current Taverny evidence panel; do not create more inspection events, duplicate geography, or generalize to other facilities. Preserve operator attribution on any Franconville history disclosure; keep raw content, direct attachment URLs and personal details out of the app. Runtime, canonical counts, Pages, settings and upstream repositories are unchanged.
