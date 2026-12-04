# C02 — French annual-account deposit notices: HGD and BIOCYTEX

**Source-only; filing notice metadata, not financial statements or ownership evidence.** The [DILA BODACC public data API](https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-civiles-et-commerciales-bodacc) yields these three exact annual-accounts deposit notices:

| Registry filer (as scoped) | Fiscal close as filed | BODACC publication | Official notice |
| --- | --- | --- | --- |
| HOLDING GROUPE DIAGNOSTIC, 808514277 | 2024-12-31 | 2025-07-03 | [BODACC C 20250126, notice 6869](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:C202501266869) |
| HOLDING GROUPE DIAGNOSTIC, 808514277 | 2025-12-31 | 2026-06-19 | [BODACC C 20260115, notice 7455](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:C202601157455) |
| BIOCYTEX, 347897985 | 2023-12-31 | 2024-08-28 | [BODACC C 20240166, notice 237](https://www.bodacc.fr/pages/annonces-commerciales-detail/?q.id=id:C20240166237) |

These are DILA publication dates and issuer fiscal closes, not deposit submission, account signature/approval, ownership change, or transaction dates. The API query does not return the account content. The two exact SIREN-specific, field-restricted queries screened eight initial deposit notices published since 2023-01-01, kept three target fiscal closes, and excluded five other periods. This bounded result does not establish a complete all-period filing history or absence of amendments. The query includes no personal fields, addresses, underlying accounts, names of persons, technical content, or statement line items.

## Original availability and evidence held

The [official INPI dataset catalogue](https://www.data.gouv.fr/datasets/documents-et-comptes-des-entreprises) covers accessible financial statements and their participation tables, but requires an account for its API; [INPI access documentation](https://data.inpi.fr/content/editorial/Acces_API_Entreprises) also describes account-based access. One ordinary public company-page request each for [HGD](https://data.inpi.fr/entreprises/808514277) and [BIOCYTEX](https://data.inpi.fr/entreprises/347897985) returned **HTTP 403** on 2026-12-04 UTC; no account, gated API, retry, workaround or facsimile/mirror was used. No underlying INPI bytes or exact page content were verified. Reported dated shareholding/percentages, the sole-shareholder lead, and the ARTEION disposition lead remain unverified here. There are **zero verified ownership edges, underlying-account bodies, and runtime records** in this receipt. No present ownership, group status, site, operating role or trade relationship is inferred.

## Replay and source rights

[DILA / BODACC](https://www.data.gouv.fr/datasets/bodacc), as publisher, is credited under [Open Licence 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) and [public API terms](https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-civiles-et-commerciales-bodacc). Two exact field-restricted requests per capture pass on **2026-12-04 UTC** returned four HTTP 200 responses, with two byte-identical response pairs. Original responses are not committed; exact URL, length and SHA-256 are pinned in the [receipt](../../lanes/c02-fr-account-deposit-notices/receipt.json). Test negatives cover wrong filer, notice family, bulletin/notice keys, rectifications, date confusion, duplicate/missing records and unexpected fields.

```sh
lane=lanes/c02-fr-account-deposit-notices
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
BODACC_DEPOSIT_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
