# C/I/L: November 2026 Insee statistical geocodes, six exact SIRETs

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7354551285). Source only: six exact statistical geocode records, **zero coordinates or map points published**. No new operating-site, current activity, occupancy, positional accuracy, hazard, partner, FEI, route, trade, or canonical evidence. No source binaries or unrelated rows ship.

## Official vintage, access and reuse

[Insee’s November 2026 statistical-geolocation Parquet](https://www.data.gouv.fr/datasets/geolocalisation-des-etablissements-du-repertoire-sirene-pour-les-etudes-statistiques?resource_id=672007af-0146-491f-835c-8314d63fa44e) covers disseminable SIRETs present in the stock on November 1. That is not a location survey or a date when a company began using an address. [Official metadata](https://www.data.gouv.fr/api/1/datasets/geolocalisation-des-etablissements-du-repertoire-sirene-pour-les-etudes-statistiques/) gives the November 23 resource update, exact file size **825,094,777 bytes**, national publisher-reported SHA-1 and [Open Licence 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0). Cite Insee, the November 23 version/URL and this adapted scope without suggesting endorsement. December 2 UTC capture is separate from the stock and upload dates. Use only these exact non-personal corporate facts.

The [bounded range manifest](../../lanes/fr-insee-statistical-geocode/ranges.json) pins 49 HTTP 206 responses / **13,141,962 bytes**: one 4-byte header, one 502,757-byte footer, seven SIRET and 40 selected geography column chunks. A separately implemented curl capture re-obtained all 47 column ranges and the footer under the same ETag and Content-Range, byte for byte; both extractions reproduced six exact rows by 18:26 UTC. Header magic was requested once. The 308/38,136,337 totals are file-footer metadata, **not** rows individually examined. Lexical bounds supply the seven candidate SIRET chunks; the six confirmed keys occupy five row groups. The replay does not fetch or verify the national whole-file digest.

The [official v8 dictionary](https://www.data.gouv.fr/api/1/datasets/r/9f6c2157-3c89-4e8d-8473-9894348c84cb), pages 2–4, defines QUALITE_XY 11 as a secure street match with number found. Its 189,985-byte body matched across direct and stable-resource captures, but its observed SHA-1 differs from catalogue metadata (both pinned); no publisher checksum match is claimed. The dictionary allows automated/manual coding, annual updates after same-commune address corrections, choice of a better secondary address in the same commune, and imputation in other quality classes. PLG_CODE_COMMUNE is the geocoding commune, not independent proof of the registered address. All six commune codes match prior address witnesses. Metropole EPSG:2154 projected axes were checked in GDAL against the same Parquet’s published longitude/latitude encoding, not as a measure of field accuracy. DISTANCE_PRECISION relates to random road/locality assignments, not survey error; the single non-null zero field does not establish zero actual positional error.

## Source associations, not map admission

| SIRET | Matching commune | Separate address context and boundary |
| --- | --- | --- |
| 30515140900078 | Taverny, 95607 | Exact Géorisques entry supplies a 23–29 Rue Constantin Pecqueur range, not one verified entrance. |
| 30515140900144 | Taverny, 95607 | Reviewed Sirene label and district PDF p89 identify Rue Émile Sehet separately, without an exact number. This row inherits neither the 00078 visits nor its frontage. The exact Taverny municipal BAL endpoint returned HTTP 404; no fallback was tried. |
| 30515140900086 | Saint-Ouen-l’Aumône, 95572 | Reviewed register witness specifies Avenue des Béthunes without an exact civic number. |
| 30515140900094 | Gennevilliers, 92036 | Same avenue, but this witness is a range/compound label with no verified unique entrance. |
| 30515140900128 | Gennevilliers, 92036 | Separate same-avenue witness supplies 125 and a building label, with no verified point for the designated building. |
| 30515140900136 | Asnières-sur-Seine, 92004 | Exact civic address in the reviewed registered-seat witness. The municipal entrance below remains separate. |

See the [three established registry SIRETs](fr-sirene-establishment-scope-receipt.md), [registered seat and secondary keys](c-i-fr-sirene-seat-secondary.md) and [Taverny original agency/district evidence](fr-taverny-georisques-visit-metadata.md). Recherche d’entreprises API sources supply only exact legal keys and administrative addresses, never independent coordinates. No other establishment, geography-filter lookup, or FEI/address crosswalk is admitted.

For 00136, two byte-identical public responses of [Asnières municipal BAL](https://plateforme-bal.adresse.data.gouv.fr/api-depot/communes/92004/current-revision/files/bal/download) had one exact 92004 / 3 / blank suffix / Allée Thérésa match among 7,326 rows. Row 646 including header reports a commune-certified entrance; the source row update is July 1, 2024. [BAN’s Open Licence](https://www.data.gouv.fr/datasets/base-adresse-nationale) requires source/date attribution. The municipal CSV was inspected in memory, not retained or committed. The [Stago registered-office site](https://www.stago.com/additional-topics/disclaimer/) is an optional corroborating link only, not a reused document or coordinate source. The BAL row has no SIRET; the nexus is the exact civic address. Its entrance and the November Insee estimate **have different positions** and supply different source grains. Neither is substituted, averaged, mapped, or treated as a verified company location. The civic entrance is a separate future candidate if independently approved.

## Reproduction

Python 3.12, pinned DuckDB 1.4.4 in an isolated environment, and GDAL gdaltransform. Never commit the captures or fetch the complete bulk file. Offline replay covers Insee only; independently verify the BAL comparison by its exact civic key and capture metadata in [receipt.json](../../lanes/fr-insee-statistical-geocode/receipt.json). The published JSON contains only locators, codes and attribution, not GIS coordinates.

~~~sh
lane=lanes/fr-insee-statistical-geocode
python -B "$lane/capture.py" "$NEW_LOCAL_CAPTURE_DIRECTORY"
python -B "$lane/replay.py" "$NEW_LOCAL_CAPTURE_DIRECTORY"
SIRENE_CAPTURE_PATH="$NEW_LOCAL_CAPTURE_DIRECTORY" python -B -m unittest discover -s "$lane" -v
~~~

Capture fails closed on non-206, wrong length, offset, version or digest before consuming a bulk payload. Tests cover exact keys, duplicate/reused locators, commune/quality/axis negatives, range bounds and byte drift, and disclosure. Source review alone does not change the Atlas, app, exports, workflow or public release.
