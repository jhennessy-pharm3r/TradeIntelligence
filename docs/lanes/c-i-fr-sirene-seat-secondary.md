# C/I: two exact French administrative establishment records

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7336641999) · branch `dot/fr-sirene-seat-secondary-snapshot` · source-only.

Two new exact SIRET lookups, distinct from #92’s three earlier establishments. Both nested records are under legal unit SIREN **305151409**, **DIAGNOSTICA STAGO**, as printed by the DINUM API. The outer legal-unit seat summary repeats in both responses, but supplies no extra record; evidence comes from the exact `matching_etablissements` target and its own registry-type flag.

| Registered business establishment SIRET | On this register | Municipality as filed | Establishment creation date in register |
| --- | --- | --- | --- |
| 30515140900136 | Registered seat | ASNIERES-SUR-SEINE | 2014-04-14 |
| 30515140900086 | Secondary establishment | SAINT-OUEN-L'AUMONE | 2003-12-01 |

The pinned ImportDemo 41-row inventory supplies two non-seed France discovery leads, STAGO-015 and STAGO-017 only. Its upstream names, addresses, role labels and assertions do not support a legacy-to-SIRET join. A seat is a registry designation at observation; the creation date is not a legal-unit incorporation, shift in headquarters, opening date, or activity date. No physical location, operations, current status, FEI, ownership, trade, address, private/personal fields or geocoding asserted or published.

[Receipt](../../lanes/c-i-fr-sirene-seat-secondary/receipt.json) records the two exact [DINUM API](https://recherche-entreprises.api.gouv.fr/docs/) URLs, locators, and source bytes. Two public captures of each on 2026-12-02 UTC matched byte-for-byte, 4/4 HTTP 200. The government [legal-unit page](https://annuaire-entreprises.data.gouv.fr/entreprise/diagnostica-stago-305151409) and [secondary page](https://annuaire-entreprises.data.gouv.fr/etablissement/30515140900086) corroborate the displayed fields as indexed; no HTML original hash is asserted. Two selected, two accepted, none unresolved in this cohort, no app records. Attribute underlying Sirene facts to Insee and the API to DINUM. The [Sirene dataset](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) declares Open Licence 2.0; that does not cover arbitrary site text, map fields or unrelated third-party data. No raw originals or broader reuse rights.

## Offline replay

Use the exact API URLs from the receipt; save their JSON to a private folder outside Git as `<SIRET>.json`. The comparator is read only.

    lane=lanes/c-i-fr-sirene-seat-secondary
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/facility_registry.json > "$LEGACY"
    python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    SIRENE_NEW_LEGACY="$LEGACY" SIRENE_NEW_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v

Both captures reproduce identically. Negative controls reject outer-seat fallback, duplicate/mismatched keys, other legal units, altered source bits, private diffusion and substituted type/date/city.

## Separate unresolved FDA route

The original [FDA scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7336606444) remains unresolved for FEIs 3002806856 and 3009022753. The official [inspection dashboard](https://datadashboard.fda.gov/ora/cd/inspections.htm) returned HTTP 403; [HHS catalogue](https://datahub.hhs.gov/FDA/Inspection-Database/ap46-6xgx) exposes link-only metadata, not an inspection table, and its historical FDA spreadsheet link returned 404. The [FEI portal](https://www.accessdata.fda.gov/scripts/feiportal/) redirected to sign-in. No credentials, authorization request, alternate access workaround or absence claim. Revisit only when an authorized openly accessible first-party record prints an exact FEI and source vintage; this French registry lane does not resolve either FEI. No app, release, STATUS, upstream, workflow, stage or live change.
