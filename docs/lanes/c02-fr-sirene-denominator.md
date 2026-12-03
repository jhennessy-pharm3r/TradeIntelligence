# C02 — one French legal unit, 13 exact registry records

Branch `dot/c02-fr-historical-establishments-20261203`; base `da4d10daea4c5fda36462554348b77f554ea6ce7`. Source-only C02 scope; no runtime, data contract, canonical release, review or publishing changes. This batch is not a re-audit of the Taverny report attachments, FDA establishment listings, or the wider Stago roster.

The exact [DINUM SIREN selector](https://recherche-entreprises.api.gouv.fr/search?q=305151409) shows one legal unit, DIAGNOSTICA STAGO, and reports **13 establishment records, nine administratively open**. The 13 individually keyed DINUM SIRET responses reconcile to those counts exactly: **nine A, four F**, one registered seat and 12 secondary records. The same outer legal-unit totals and seat key repeated in all 13 responses and were counted once. This is an observed count reconciliation for one legal unit, not an independently frozen Sirene stock extract, a full date history, a subsidiary inventory or a count of physical premises. Some SIRET keys share municipalities and registry addresses; no assumed address or site merge.

| New exact SIRET | Registered municipality | Creation date field | Administrative state at retrieval | Closure date field |
| --- | --- | --- | --- | --- |
| 30515140900029 | Franconville | 1978-01-01 | F | 2024-05-29 |
| 30515140900037 | Gennevilliers | 1990-04-01 | F | 1993-04-01 |
| 30515140900045 | Asnières-sur-Seine | 1991-07-01 | F | 2014-04-14 |
| 30515140900052 | Gennevilliers | 1993-01-01 | A | Not supplied |
| 30515140900060 | Gennevilliers | 1997-10-01 | F | 2003-12-31 |
| 30515140900102 | Gennevilliers | 2007-05-01 | A | Not supplied |
| 30515140900110 | Gennevilliers | 2007-05-02 | A | Not supplied |

Coverage disposition: **seven new exact keys; six previously reviewed exact keys** (`00078`, `00086`, `00094`, `00128`, `00136`, `00144`) retained as controls and not additional establishments. The earlier [three establishment receipt](fr-sirene-establishment-scope-receipt.md), [seat and secondary receipt](c-i-fr-sirene-seat-secondary.md), and [Taverny administration](fr-taverny-georisques-visit-metadata.md) remain intact. The exact 13 accepted records and source locators are in the machine receipt; zero source rows rejected in this fixed candidate set and zero additional runtime/canonical rows. Dates are register fields, not scheduled or verified operational events.

**Franconville interpretation.** The [individual official SIRET response](https://recherche-entreprises.api.gouv.fr/search?q=30515140900029) gives a 2024-05-29 administrative closure field. The separate [Taverny report receipt](c02-fr-taverny-report-metadata.md) preserves an operator-attributed statement that refers to September 2023; it is not an official effective date or a finding of overall closure. Neither source proves the date actual operations ended, physical identity or an FEI crosswalk. Even the same-day Asnières closure field on `00045` and creation field on seat `00136` are not proof of a relocation or succession. No facility activity, permits, trading role, import, ownership, coordinates, address, technical material, personnel or sensitive field projected. All non-SIRET relationships remain unassessed.

## Dates, rights and reuse boundary

Retrieved on **2026-12-03 UTC**; this is a capture date, not an update timestamp. All 14 results repeat the following three distinct outer legal-unit response fields. They are retained as supplied (no offset in the response), not substituted for one another:

| API field (legal-unit result only) | Value as supplied | Attribution |
| --- | --- | --- |
| `date_mise_a_jour` | 2026-12-03T09:08:01 | DINUM legal-unit response field. Its [API specification](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/doc/open-api.yml#L1696-L1718) describes a legal-unit update; the [published index builder](https://github.com/annuaire-entreprises-data-gouv-fr/search-infra/blob/654f1eece7703a730ab42550c507ec3a1d14002c/workflows/data_pipelines/elasticsearch/process_unites_legales.py#L271-L288) sets it at index processing. Not evidence of a Sirene establishment update or an operational event. |
| `date_mise_a_jour_insee` | 2025-12-06T07:27:22 | Insee legal-unit data last update as reported by the API. |
| `date_mise_a_jour_rne` | 2026-09-22T10:45:15 | Separate RNE update field as returned. Not a Sirene update or operating-status date. |

None of the 13 `matching_etablissements[0]` objects supplies its update fields; the [DINUM formatter](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/service/formatters/etablissements.py#L77-L111) omits them from result lists. The separate `siege` object does provide its own Insee update field; that value was not projected or transferred to any matched row, including the corresponding seat. A row's update date is not established by the matching record.

The legal unit and its exact nested matches show Sirene public dissemination codes `O`, independently of the RNE **commercial-prospecting opposition flag, which is true** in every response. [DINUM's field definitions](https://github.com/annuaire-entreprises-data-gouv-fr/search-api/blob/8141d574062152883fa19f008c472f5f39c0596c/app/doc/open-api.yml#L1753-L1775) and [French Commercial Code R123-320](https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000005634379/LEGISCTA000046069662/) distinguish opposition for prospecting from the Sirene dissemination setting. This projection is solely for administrative evidence verification: **no prospecting, solicitation, contact enrichment, street-address reuse, or reuse of personal data**. The [official DINUM API access terms and privacy link](https://www.data.gouv.fr/dataservices/api-recherche-dentreprises) do not replace the underlying Sirene data licence. Do not infer broader reuse rights from the API being open.

## Original evidence and replay

Both ordinary public HTTPS capture sets returned all 14 exact selectors (one SIREN + 13 SIRETs), **28 HTTP 200** in total. Each pair matched byte-for-byte, and both sets passed the pinned [receipt](../../lanes/c02-fr-sirene-denominator/receipt.json) replay. Candidate keys are selectors only; every value projected is independently confirmed against the exact official response rather than reused from a search result or third-party directory. Attribute the underlying [Insee Sirene dataset](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) (Licence Ouverte / Open Licence 2.0) and original DINUM interface. Licence applies to public Sirene facts, not arbitrary interface data or raw source response bodies. Original responses remain outside Git and all row-level projections are allowlisted.

Save the 14 exact URLs named in the receipt as `<requestKey>.json` under each original directory, then verify:

```sh
lane=lanes/c02-fr-sirene-denominator
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
SIRENE_DENOMINATOR_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

Fourteen tests pass with both real captures, including changed count, wrong or duplicated nested key, nonpublic diffusion, missing row, invalid closure date, changed RNE flag, parent update drift and unexpected nested timestamp controls. Byte drift fails closed. Before app integration, independently replay the originals and add the new dated administrative fields to the existing Sirene supporting view without a second fact count, retroactive links, or bleed into mapped sites or FDA denominators.
