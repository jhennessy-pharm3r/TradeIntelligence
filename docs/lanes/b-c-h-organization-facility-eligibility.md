# B/C/H: Organization and facility eligibility batch

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344522032) · `dot/organization-facility-eligibility-batch` · Frozen source model and a bounded Organization reader.

## Complete discovery disposition

The [machine ledger](../../lanes/b-c-h-organization-eligibility/ledger.json) freezes exactly one disposition for each of the 41 unique ordered lead IDs in the [read-only ImportDemo facility roster](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/facility_registry.json). Its 20 inventory countries and upstream evidence-class labels describe candidate discovery, not site coverage or validation.

| Disposition | Candidates | What this means |
| --- | ---: | --- |
| Supported at administrative grain | 9 | Seven exact weekly FDA FEI/F-type rows and two separately verified French administrative label correspondences, no operating-site crosswalk. |
| Historical or context only | 9 | Dated FDA refusal address; separate legal or register evidence that does not bind the roster address; issuer chronology or alternative label controls. |
| Held or unavailable | 6 | One unresolved FDA weekly lead, one not-yet-replayed recall lead, one scoped Canadian active federal no-match, and separate AU, PT and CH reuse/access holds. |
| Not admitted | 17 | No exact new eligible source checked for that candidate in this batch; not evidence that companies/sites/operations do not exist. |

There are **16 prior administrative observations** assembled with exact receipt paths and hashes, plus **three new French register observations**. The observation inventory and the candidate disposition are different grains and should not be summed. One historical Irish FEI matches a prior refusal observation only: the weekly query remains unresolved, and neither that refusal nor the separate registered Tcoag name event is mapped to the other Ireland FEI. Seven FDA observations retain U.S. evidence jurisdiction even when the reported country differs. No point/operating site, legal/ownership continuity, commercial role, external partner, trade, or canonical claim is admitted. The supporting reader adds no published claim. Overlapping U.S. street labels and differently scoped FEIs, adjacent French seat/secondary records, the two Agro-Bio discovery locations and shared public address labels remain separately fenced. The Morris County hold is separate from admitted FDA filing evidence and does not qualify coordinate placement. No held source portal was re-queried.

## One new coherent source cohort

Three exact Sirene legal-unit/registered-seat pairs, none among the five previously reviewed Diagnostica Stago SIRETs. For each, verify exact SIREN and independently query the exact linked SIRET; select the matching nested establishment, not only the repeated outer seat summary. Both selectors agree on the legal unit, type, reported date, municipality and registered label. Replay reduces only administrative facts: the address comparison runs privately, allowing accent, case and punctuation normalization only. It does not supply coordinates or prove an office is used.

| Discovery ID | Legal label and SIREN | Exact registered seat and municipality | Unit creation field / seat creation field | Roster comparison |
| --- | --- | --- | --- | --- |
| STAGO-012 | AGRO BIO · 304578438 | 30457843800026 · LA FERTE-SAINT-AUBIN | 1975-01-01 / 1997-11-03 | Legal name and full administrative label agree after typography normalization. No bridge to STAGO-019. |
| STAGO-013 | BIOCYTEX · 347897985 | 34789798500045 · MARSEILLE | 1988-03-01 / 1992-11-01 | Legal name and full administrative label agree after typography normalization. No operating or corporate-group claim. |
| STAGO-022 | ARTEION · 511603987 | 51160398700021 · PARIS | 2009-03-01 / 2011-07-15 | Legal name agrees; official address contains an additional street-number token. No exact address bridge. |

Selected original URLs, byte sizes, SHA-256 hashes and exact nested locators are included in the ledger. Two independently captured sets (12/12 HTTP 200, December 2, 2026 UTC) yielded byte-identical pairs per key. Attribute the underlying selected facts to **Insee, Base Sirene**, and delivery to **DINUM, Recherche d’entreprises**. The [official dataset](https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret) explicitly identifies [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) for underlying Sirene data, not blanket reuse of API wrapper or third-party text. No raw originals, street strings, person/contact fields, activity classification or private source details are emitted. The registry's creation and capture dates are not demonstrated incorporation, legal-effect, operating, closure, or current status dates.

## Replay and next integration gate

Save each exact original in a private local directory as `<selector>.json` using the exact URLs in the ledger. Use only the frozen read-only ImportDemo Git object. Earlier reviewed lane facts are repository inputs and fail closed if their receipt hashes change.

```sh
lane=lanes/b-c-h-organization-eligibility
python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/ledger.json"
ORG_UPSTREAM="$IMPORTDEMO" ORG_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Six tests passed on each original set. Negatives cover altered inputs and duplicate JSON keys, wrong/same-unit peer or repeated nested SIRET, nonpublic diffusion, missing target/outer-seat fallback, unexpected date/address promotion, distinction from historical FEIs, and fixed 41-row counts. The source replay does not package raw files, update canonical metrics, publish a stage or change either upstream project.

## One reusable Organization projection

The existing Organization route has a compact optional **Organization and facility discovery roster** disclosure. It enumerates all 41 discovery IDs and all four dispositions, supports exact stable detail links such as `#/organization?q=STAGO-012`, and separately links unbound register observations such as `#/organization?q=fr-sirene%3Asiret%3A30515140900094`. A candidate and a source observation are never the same route identity. Exact public SIRET, FEI and unambiguous SIREN search values reveal their results immediately without taking focus from the search field. Shared SIRENs show separate reviewed establishment records instead of choosing one. The local disposition select doesn't alter navigation/history. The standard Evidence jurisdiction filter still applies to the canonical content only; with that filter on, the reader offers an explicit link back to all evidence jurisdictions rather than treating the inventory countries as issuer jurisdictions.

One shared card renders administrative key, issuer country, address-country-as-filed if available, exact date grain, and optional provenance for an admitted/context observation. Held leads show the exact scope and next criterion without presenting raw roster fields. Facts, warnings and dispositions work offline; optional receipt/licence/source links are audit paths. Irish legal context explicitly cannot join a FEI to a company. The exact ARTEION register row remains readable without implying any address match. There are no additions to executive/canonical counts, existing FDA/FR/UK/ES readers, exports, map points, or Trading Partners.

Run `npm run validate && npm test && npm run build`, then `npx playwright test tests/organization-candidate-roster.spec.ts`. Desktop and 320px tests open the optional scope using the keyboard, count all disjoint dispositions, follow exact routes, use native Back offline, inspect source facts/reuse, and check absence from other routes and exports. This is source/runtime qualification, not deployment or human acceptance.

The top roster disclosure is deliberately different from its nested native audit disclosures: exact results are open on the first render of a new query, even when two exact keys identify the same observation. Enter or Space on its summary changes only the current visit's disclosure state; search keeps focus and native Back or Forward can reveal an exact result again. This prevents the browser's queued native toggle from overwriting a newly committed query. The explicit roster return link opens the list.
