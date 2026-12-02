# B/C: Taverny Géorisques identifiers and inspection visit dates

[Issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7350350470) · [exact-byte source receipt](../../lanes/fr-taverny-georisques-visit-metadata/receipt.json). Source-only; there are no agency report attachments, canonical/export, runtime or Pages changes.

| Official source and exact locator | Narrow observation |
| --- | --- |
| [Géorisques establishment detail](https://www.georisques.gouv.fr/risques/installations/donnees/details/0006510732) · DIAGNOSTICA STAGO · fields `Numéro d’établissement` and `SIRET` | Taverny, France; establishment lookup key `0006510732` (displayed as the establishment number), SIRET `30515140900078`. |
| Same detail · `Inspections` table · `Date inspection` column | Exactly two displayed visit dates, **2024-03-29** and **2025-03-25**, for that keyed record as captured. Neither is a report issue date, publication date or publisher record update date. Those three dates remain unknown here. |
| [Ville de Taverny original](https://www.ville-taverny.fr/sites/default/files/ARR2024-080_0.pdf#page=2) · PDF p2 scanned SIRET block | Corroborates the company name and exact `30515140900078`. No inspection date or determination is taken from this document. |
| [Val Parisis original](https://valparisis.fr/sites/valparisis/files/document/annexe6b-d_2024_143-listes-zae.pdf#page=89) · PDF p89 `Siret` column | Separate rows for both `30515140900078` and `30515140900144` under the same displayed firm, with distinct street labels. Shared city or park context does not join them. The separate `00144` control remains excluded from the Géorisques visit record. |

The [Annuaire 00144 audit URL](https://annuaire-entreprises.data.gouv.fr/etablissement/30515140900144) returned direct HTTP 403 in this environment; no bytes, original verification, retry or workaround is claimed. The separately pinned [existing DINUM/Sirene evidence](fr-sirene-establishment-scope-receipt.md) supplies the exact `00144` registry control, not a site, historical relationship or ongoing status. No new lookup to replace the blocked directory was attempted.

**Attribution:** Ministry for the Ecological Transition (France), Géorisques, original [detail](https://www.georisques.gouv.fr/risques/installations/donnees/details/0006510732), retrieved 2026-12-02 UTC, publisher's record-update timestamp not shown. [Official Géorisques terms, Propriété intellectuelle](https://www.georisques.gouv.fr/cgu) state [Licence Ouverte / Open Licence 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) for public service data and require source/date attribution. Retrieval time is kept separate rather than supplied as the publisher’s update date. The terms page was obtained once; a second ordinary request returned 503. The separate [site legal notice](https://www.georisques.gouv.fr/mentions-legales) was retrieved twice identically. The two local authority PDFs are only audit links and corroborate identifiers, not material redistributed under the Géorisques licence. No report bodies, filenames or report URLs are retained; no narrative, administrative determination, sensitive content, maps, coordinates or geometry. This receipt does not establish inspection completeness, physical-site equivalence, operations, compliance, hazard, permit or status, FEI, product, shipment, ownership or partner association.

## Replay

Obtain the exact URLs under `provenance` using ordinary public access and store each as its listed `file` name in a temporary directory; never commit the source files. Original detail HTML and each local PDF were fetched twice and were byte-identical within each source; the exact byte counts and SHA-256s are recorded in the receipt. The script uses native HTML regex on those fixed bytes, Poppler at the two dedicated audit pages and offline Tesseract 5.3 `eng` at 200 dpi for the municipal scan. Output is checked against the allowlisted receipt; it never follows an embedded report link. Source drift, unresolved OCR, ambiguity or a wrong holder/key fails closed.

```sh
lane=lanes/fr-taverny-georisques-visit-metadata
python -B "$lane/replay.py" "$ORIGINALS" --check "$lane/receipt.json"
TAVERNY_GEORISQUES_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Review separately against original source and exact tests. Any later in-app evidence would be a separately reviewed dated metadata-only presentation.
