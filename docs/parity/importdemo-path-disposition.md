# Two-page ImportDemo parity: 34-path acceptance ledger

**Comparators, not publication:** pinned ImportDemo [`d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf`](https://github.com/jhennessy-pharm3r/ImportDemo/tree/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf) and TradeIntelligence Git main `254920aab09ddd23783c7b7b56b88be3de29c05a` on 2026-12-01. The latter's validated evidence file is `integrated-2026-12-01-d16077fff5d9`: 103 findings, 33 sources, 20 original-byte receipts, SHA-256 `a4ab936f91fd823804dbda53def04f88d7bbd6227c2a0cd46a99ed04aa83085d`. Separate local readers are not added to those counts. Hash routes below refer to this Git baseline or its local build; **this is not a claim that the corresponding code is live**. See [the parent inventory](../lanes/importdemo-parity.md) and [immutable runtime lock](importdemo-runtime-lock.json).

**Legend:** **Projected subset** = at least one independently verified row or bounded same-domain projection is represented in the new app; where there is no one-to-one row crosswalk this is called out. **Reference only** = bounded evidence reference/coverage or an upstream research pointer, not a Stago claim import. **Open** = original data, record validation, rights, or a consumer is still missing; an access block is named only where checked. **Excluded** = legacy inference/bulk artifact not suitable for publication as-is; a separately supported replacement may still be possible. The 34 unique paths reconcile to **11 projected subsets, 9 reference-only paths, 11 open paths and 3 excluded legacy artifacts**. These are dispositions, not a completion percentage.

| Exact ImportDemo runtime path | Disposition | Verified scope, limitation and next action |
| --- | --- | --- |
| `data/geo/countries_110m.geojson` | Open | 237 features at the pin; not loaded by the new app. Verify redistribution/attribution and audited site/country joins before using a reviewed base layer. No coordinates, origin or routes from map presence. |
| `data/regulated/hts_normalized_history.json` | Reference only | Set comparison reconciles 470/470 exact edition × statistical-code keys across five editions; [#26][p26] replays official dated JSON and PDF parent/child/endnote fields; [#31][p31] renders `#/tariff-reference`. This is not company attribution, a live rate, or verified transfer of every legacy text field. |
| `data/regulated/hts_reference.json` | Reference only | Legacy file includes 125 published reference rows and export diagnostics. The new historical reader [#31][p31] does not import that current-reference dataset; no current edition or applicability claimed. Verify any future current reference against the official issue date and independent source bytes. |
| `data/regulated/materials_reference.json` | Reference only | 17 upstream vocabulary entries are discovery/reference only; no wholesale dictionary adopted. Selected ordinary physical facts have separate exact indexed proof [#40][p40] at `#/products?q=39430`; no material grade, regulated status, formulation or provenance inference. |
| `data/regulated/refusal_charge_reference.json` | Reference only | [#29][p29] and [#32][p32] verify 4/4 exact numeric charge IDs on the two existing FDA refusal records under `#/trade`. Current source dictionary text is not necessarily historical text, outcome, or physical-shipment evidence. No new trade rows. |
| `data/regulated/regulatory_rules.json` | Reference only | Five legacy records are discovery, not migrated rule assertions. Independently verified dated FDA role and UDI references [#11][p11] and [#50][p50] appear at `#/regulation` and exact AccessGUDID details. All other predicates, exceptions or paths stay unassessed unless appropriate independently verified proof is admitted. |
| `data/regulated/source_expansion_status.json` | Reference only | 17 upstream audit/probe entries, not data coverage or evidence. Use the separately validated release Source Register `#/evidence` [#10][p10] and original-file receipts for each admitted source. No one-to-one probe transfer. |
| `data/regulated/source_registry.json` | Reference only | 40 legacy registry entries vs. 33 current source IDs; different grain/scope and no arithmetic coverage ratio. The new Source Register [#10][p10] deduplicates by the validated sources actually linked in view. |
| `data/regulated/stago_candidate_registry_review.json` | Open | 22 upstream candidate FEIs, distinct from the 9 known seed keys used by [#36][p36]. None promoted from this legacy set in this ledger; a missed registry match does not establish inactivity. Verify exact first-party identity, source date and scope individually. |
| `data/regulated/stago_catalogue_history.json` | Projected subset | 564 legacy candidate observations (229 REF strings); the new app shows 57 original-edition observations across 30 REF strings [#17][p17] [#34][p34], `#/products`. Candidate rows, including conflicting names, are not the same denominator and this is not 57/564. Recheck remaining edition+page+REF pairs from originals. |
| `data/regulated/stago_fda_code_crosswalk.json` | Excluded | 5,261 upstream FEI/code overlaps do not identify exact product imports. No legacy match, code-to-HTS rule, SKU shipment or customs importer is admitted. A future link needs independently verified transaction and product evidence, not the classification overlap. |
| `data/regulated/stago_fda_family_material_evidence.json` | Open | Four legacy family evidence records across two cited documents; no direct transfer into the app. Exact 510(k) decisions [#30][p30] are not composition evidence. Any eligible public family fact needs original-page, scope, rights and safety review; no exact REF or current formulation carry-forward. |
| `data/regulated/stago_historical_fda_composition.json` | Excluded | Legacy historical composition file is not admitted as a current REF, supply-chain or legal finding. Keep its time/family claims separate from current label evidence; no automatic normalization or display of its composition detail. |
| `data/regulated/stago_historical_fei_review.json` | Open | 27 candidate FEIs from legacy name-review lines across 67 periods; the exact Irish FDA refusal-address reader [#44][p44] is a different source and not verification of these candidates. Original Shipment Details access and exact identifier verification remain open. |
| `data/regulated/stago_import_lines.json` | Open | Shipment Details official access block, [receipt][shipblock]. Legacy 7,679 FEI-selected + 1,164 name-review source lines are not reissued as new-app observations. **0 Shipment Details rows** in this app; unrelated refusal positives do not close this gate. |
| `data/regulated/stago_product_material_evidence.json` | Open | Eight legacy evidence links are not adopted. The existing independent [#40][p40] three exact device insert observations cover only simple equipment/pack facts, not the legacy material relationships or ingredient/analyte scope. Verify rights, exact identity, document revision and admissibility separately. |
| `data/regulated/stago_recent_fda_composition.json` | Excluded | Do not migrate legacy family or material associations as current exact SKU, ingredient or regulated exposure facts. A new independently reviewable, eligible primary-source fact would be a separate increment; do not merge analyte observations into ingredient evidence. |
| `data/regulated/stago_regulatory_site_evidence.json` | Open | 22 dated Pakistan regulator site rows at the pin plus two conflicts; no exact accepted mapping of these rows in the app. Vietnam role/site evidence is a separate jurisdiction and does not close this gate. Replay the Pakistan original or record its precise access gap; verify every REF/site/date and retain conflicts. |
| `data/stago/catalogues/product_master.json` | Projected subset | 129 legacy latest-US-file REF strings; 28 of those strings occur among the current app's 30 distinct catalogue REFs. This is key overlap only, not a 28/129 exact edition/name match. [#17][p17] [#34][p34] `#/products`: 57 admitted source observations, including 44/50 selected order-page edition pairs (six unresolved). |
| `data/stago/corporate_history.json` | Projected subset | Legacy 14 events and five alternate locations. Organization has independent bounded examples (e.g. BioCytex, HemoSonics, Albio, and the 2026 party-reported ownership change) [#21][p21] [#24][p24] [#39][p39]. New typed rows are not all legacy events reconciled and do not resolve alternate-location or ownership-chain gaps. |
| `data/stago/facility_registry.json` | Projected subset | 41 legacy rows including nine candidate FEIs; only the nine keys scoped the exact FDA replay. [#36][p36] [#37][p37] at `#/organization?country=US`: 7/9 candidate FEIs supported by exact FDA F-address records, two no-row at this vintage. Inspect remaining locations separately; not 7/41 verified physical sites or a group-owner attribution. |
| `data/stago/historical/2016-01.json` | Open | Upstream receipt (147 FEI-selected and eight name-review lines after 3,314,451 scanned) is not new-app original data. Representative Shipment Details original access blocked [receipt][shipblock]; no month coverage counted locally. |
| `data/stago/historical/2026-10.json` | Open | Upstream receipt (41 FEI-selected and one name-review line after 12,883,298 scanned) is not new-app original data. Same official-source gate [receipt][shipblock]; no month or shipment claimed. |
| `data/stago/historical/coverage.json` | Reference only | 67/130 monthly upstream member-validation receipts (66 whole ZIP hashes, 63 missing/failed); new app `#/trade` states only receipt coverage. Independent Shipment Details original access/replay is unresolved [receipt][shipblock]. Distinguish the two original refusal lines and separate country-month scoped check. |
| `data/stago/importer_relationships/normalized.json` | Open | Four normalized upstream declared relationships, not yet independently promoted. [#11][p11] is a hypothetical role screen; it does not verify these parties, roles, dates, external status or customs importer of record. Replay the exact official source keys and dates first. |
| `data/stago/published/510k.json` | Projected subset | 8/35 legacy decision keys occur in the independently verified [#30][p30] JPA subset, `#/products?q=K082248&country=US`. The separately admitted older K852848 is not counted in that intersection. Other decisions remain open. |
| `data/stago/published/enforcement.json` | Open | 27 upstream enforcement records; no admitted one-to-one enforcement projection in this baseline. Exact source/FEI/role/date/action proof before adding, and deduplicate across recall/enforcement where actually corroborated; never add both counts together. |
| `data/stago/published/recall.json` | Projected subset | [#47][p47] [#49][p49]: 7 of 43 inventory rows at exact recalling-firm FEI 2245451 (2025 initiations) reconcile to the bounded official response, across four reported event IDs. `#/organization?country=US&record=fda-facility-2245451`. No current status, affected site, REF/UDI or company-wide recall count. |
| `data/stago/published/registrationlisting.json` | Projected subset | Related weekly-file projection [#43][p43] at exact FEI 2245451: **12/117** listings at its scoped registration key, 23 name records / 15 distinct name strings; the 288 legacy rows are a separate snapshot/grain (no 12/288 claim). The other FEIs and record links are not reconciled. |
| `data/stago/refusals/public_evidence.json` | Projected subset | 2/2 exact direct FEI/date/product-code refusal observations represented at `#/trade` [#7][p7]; four of six archive groups independently replayed. [#13][p13] covers 240/240 scoped France/Ireland country-month checks for two exact identities, not the missing national ZIP groups. [#44][p44] adds one as-reported historical address, no new line. |
| `data/stago/regulatory/product_index.json` | Projected subset | 8/35 independently sourced direct premarket decision keys [#30][p30] and an independently sourced weekly listing reader [#43][p43]. Its **386** distinct FEI/name/code/application combinations are not the **288** separate legacy listing rows and are not resolved by the 12/117 selected weekly cohort. No crosswalk through name or mere overlap. |
| `data/stago/sds/index.json` | Reference only | [#38][p38] `#/evidence` unfiltered: both original manufacturer index PDFs checked (2/2). The 118 dated pointer rows / 73 REF strings are inventory totals from the pinned legacy normalized JSON, not row-level checks against those PDFs. Zero individual SDS originals or ingredient claims admitted in the bounded probe. No copy of the index database or missing-ingredient conclusion. |
| `data/stago/udi/catalogue.json` | Projected subset | Exact DI + public record-key intersection **4/162** [#25][p25], `#/products?q=87111&country=US`. Read distinct versions/labeler fields, not four products or market approvals. Remaining keys require independently verified record-specific scope. |
| `data/stago/verified_510k_examples.json` | Projected subset | **6/9** exact K-number keys intersect current independently replayed decision cohort [#30][p30]. Other original PDFs/keys not accepted through this ledger. Separate exact imported decision fields from upstream associated REF or composition examples. |

## Acceptance checks by implementation logic

| Legacy logic / intent | Checked in TradeIntelligence at the comparison commit | Still open / deliberately not inherited |
| --- | --- | --- |
| Dataset admission and evidence traceability | Pinned replay plus exact source eligibility, source/claim ID uniqueness and shape; release validator rejects invalid source/grain, counts and dates. Company counts use the same filtered release as the Source Register. Separate in-app glossary, publication-era source access labels and archive limits [#10][p10] [#42][p42] [#48][p48]. | Compare unverified data only after obtaining public originals, exact provenance and rights; source discovery or registry presence is not independent verification. |
| Interactive filters, evidence links, keyboard / Back | Shareable search, evidence jurisdiction and record hash round trip; related links disclose intentional scope broadenings; same-tab evidence, source register, known no-results treatment and mobile keyboard tested [#7][p7] [#42][p42] [#48][p48]. | Legacy filter facets and export-scope equivalence are not asserted. Trade archive availability does not change with company filters; historical tariff has separate edition/code filters. |
| Identifier / party / document joins | Exact FEI/address slice, exact REF+edition+page, exact DI/public key, exact K number and separately scoped registration-listing role/ID are tested [#25][p25] [#30][p30] [#34][p34] [#37][p37] [#43][p43]. External-partner taxonomy requires affirmative date-covering independence; no listed partner [#21][p21] [H feasibility receipt][hgap]. | No wholesale port of `regulated-relationships.js`: no implicit product-to-material, FEI/code-to-SKU transaction or FDA-to-HTS join. Unresolved actors stay role-only outside the external list. |
| Observed trade and source context | Exact refusal lines, date-bound as-filed address, numeric reference lookup, and explicit coverage/denominator distinctions [#13][p13] [#32][p32] [#44][p44]. | Independent Shipment Details source access and month replay remain open; no physical shipment counts, origin, rate, importer-of-record, routing or volume inferred from FDA refusals. |
| Conditional rules and tariff reference | Narrow hypothetical FDA role/UDI screens fail closed for unknowns; dated source references remain separate from company results [#11][p11] [#50][p50] [#31][p31]. | No broad, current or company-specific legal/compliance, eligibility, product/classification or calculated-duty parity. |
| Maps and exports | Organization, Trade and Products keep the verified textual record geography and source grain. | No evidence-qualified geography/map consumer verified. Legacy Leaflet toggles/layers, scoped Stago CSVs, and Regulated Materials CSV/JSON downloads have no verified new-app equivalent. If added, prove exact selected records, separate geography grains, authorized source rights and no false movement; exclude sensitive or unverified fields. |
| Build / live confidence | Versioned release and four-asset manifest checks; approved staged and live byte verification are separate; [#46][p46] supplies a fail-closed verifier and browser checklist. | This comparison is not a Pages verification, a 60-second human comprehension study, or approval of the final client release. |

## Close the largest remaining gates in source order

1. Continue originals that can be reviewed without access changes: bounded exact catalogue/DI/decision cohorts and legal entity/site records. Test the specific source identity, scope and merge grain before calling a row covered.
2. Keep SDS bibliographies separate while admissible individual originals remain unresolved. For Pakistan site records, other agency events and importer declarations, first produce a source-only identity/rights and field-replay receipt; then test the separate reader or qualifying relationship.
3. Reopen Shipment Details monthly ingestion only when the official original is openly accessible; separately preserve refusal ZIP coverage and the narrowed FR/IE report checks. Do not fill gaps with legacy estimates or assume zero.
4. For a map or export increment, define the exact published grain, geographic precision and provenance and verify UI/export scope. A visually similar view or aggregate is not data parity.

## 2026-12-02 delta after the frozen comparison

Compared with `254920a`, the following bounded work is on [TradeIntelligence main at `ea60bd28`](https://github.com/jhennessy-pharm3r/TradeIntelligence/commit/ea60bd28f82c0d499293b8ee677049410027d853). The inventory still covers the **same two pinned ImportDemo entry points**, `stago.html` and `regulated-materials.html`, at `d9f53ce`. No new upstream version was compared, and the 34 historical dispositions above are unchanged. Read this as a separate dated delta, not a deployment, parity percentage or gate closure.

| Earlier path or shared behavior | What is now verified in the bounded main build |
| --- | --- |
| Download controls across the two legacy pages | [#59][p59] (`2f86ee02`) adds [scoped Evidence Library CSV and JSON](../lanes/i-scoped-evidence-export.md) from the canonical findings actually in view. Empty results cannot generate files. It is not field-for-field legacy export parity and does not export supporting readers, raw originals or shipment rows. |
| Geography: `data/geo/countries_110m.geojson` and country navigation | The [two-entrypoint map audit](../lanes/cim-verified-facility-map-scope.md) established different country/filter behavior in the two legacy UIs. [#63][p63] (`ea8ee5e8`) adds [four optional, independently pinned Natural Earth country outlines](../lanes/cim-filed-address-country-navigator.md) for seven exact FDA filed-address observations; the two unresolved FEIs remain unassigned. It replaces neither the legacy 237-feature basemap nor the legacy layer/filter logic. No site points, country of operation, origin or route inference. |
| Enforcement: `data/stago/published/enforcement.json` | [#53][p53] → [#55][p55] (`fb382ba0`): [7 of 27 exact legacy candidate keys](../lanes/c-g-fda-enforcement-reader.md) verified as FDA Enforcement Report companions to seven existing product recall records under four already known event IDs. Twenty unassessed. The individual report has no proven FEI; the recall's FEI is not copied. No extra events, affected site or current status. |
| Declared roles: `data/stago/importer_relationships/normalized.json` | [#54][p54] → [#56][p56] (`c6ffa7ac`): [one of four candidate pairs](../lanes/gh-fda-declared-pair-reader.md) verified as two directed reports from one FDA weekly snapshot, displayed only on the two exact FDA identities. Three unassessed. No per-row effective date or importer of record, partner affiliation, trade or shipment proof. |
| Pakistan roles: `data/regulated/stago_regulatory_site_evidence.json` and related non-U.S. product discovery | [#65][p65] → [#70][p70] (`5b6b46ce`): [three exact dated DRAP role-table observations](../lanes/b-h-i-pakistan-reported-roles-reader.md) available under Pakistan Organization. They are not three product decisions or a verified match to the 22 legacy site rows and two conflicts. Separately, [#69][p69] → [#72][p72] (`10c66821`) renders [four exact Health Canada licence-device pairs and nine identifier labels](../lanes/d-j-i-canada-mdall-equipment-reader.md); no equivalence to the legacy product index, cross-market identity, current authorization or company footprint. |
| Product identifiers: `data/stago/udi/catalogue.json` and `data/stago/published/510k.json` | [#86][p86] (`5cf5dc08`) adds [four exact equipment DIs](../lanes/d-i-accessgudid-canonical-reader.md) with explicit null catalogue fields. Together with the four prior software records, **8 exact DI + public record-key pairs** intersect the fixed 162 indexed rows, not eight verified products or a portfolio estimate. [#102][p102] → [#104][p104] (`ea60bd28`) [reads three exact GGN decisions](../lanes/fda-ggn-decisions-reader.md) (two 2001, one 2013) alongside, not inside, the eight canonical JPA matches. At this dated snapshot, **11 distinct keys of the pinned 35** have one of these exact evidence paths (8 canonical + 3 supporting); the remaining 24 were not established by this check. FDA bulk/HTML forms are not separate decisions, DI/REF joins or proof of current authorization. |
| Corporate history and national context (no legacy path promotion) | [#98][p98] (`7ecc549a`) adds [one UK Companies House incorporation identity](../lanes/uk-stago-company-register-reader.md), not verification of a legacy location, owner or current activity. [#100][p100] (`248280bb`) adds [one August 2026 vintage U.S. Census/BEA end-use aggregate](../lanes/k-i-ft900-market-context-reader.md) to Global trade. It is national non-company context, not a legacy movement path, company total, HTS or duty treatment. |

**Still actionable.** Start with unresolved exact catalogue edition/page/REF and DI/key cohorts, the remaining FDA and DRAP candidates at their source grain, and any eligible individual SDS original (two checked index PDFs do not verify an SDS). Keep Canada, UK and the national aggregate separate from any legacy row join. Preserve the distinction between observed as-filed location and verified physical site: no site points or product-to-location path without an expressly applicable original.

**Access or evidence still unavailable.** No resolution of the recorded [FDA Shipment Details block][shipblock] is shown by this comparison: reattempt only from openly accessible official originals, starting with the January 2016 member and byte checks. The 67 upstream receipts are not app observations; the 63 missing/failed periods are unknown, and the scoped FR/IE refusal probe does not replace the missing national refusal archive groups. No date-covering independence for an unresolved external party may be inferred from a role, absent name or asset agreement.

**Deliberately excluded.** Do not transfer the three frozen legacy artifacts (FDA code/FEI-to-trade overlaps and the two composition shortcut files), seed assumptions, apparent current authorizations, fabricated coordinates, or unqualified relationships. Unsupported full legacy CSV/export and map layers remain comparison gaps, not promises. The manual stage `82a1fcc`, earlier live demo `3ce989d`, and the separate uncoached human-comprehension gate are not changed by this documentation.

## Later 2026-12-02 snapshot: the fixed FDA decision candidate set

In [TradeIntelligence main at `cbdaab7`](https://github.com/jhennessy-pharm3r/TradeIntelligence/commit/cbdaab7e57516cd9864295d77400394e7396aa06), the exact keys in the unchanged `data/stago/published/510k.json` at `d9f53ce` reconcile to **35 distinct in-app evidence paths: 8 canonical JPA 510(k), 26 supporting 510(k), and one separate supporting De Novo**. The earlier 11-key snapshot and all 34 path dispositions remain historical. The legacy filename and its `k_number` field do not determine pathway; older K852848 is outside this fixed set.

| Exact cohort | Main app scope and FDA source evidence |
| --- | --- |
| 8 JPA canonical 510(k) | Ordinary U.S. Products/evidence findings under [#30](../lanes/fda-premarket-identities.md), verified against the 510(k) archive. Individual audit links are not individual HTML byte receipts. |
| 26 supporting 510(k) | [#109](../lanes/fda-remaining-510k-reader.md) provides one U.S. Products reader: **3 GGN** have the FDA archive and individually pinned FDA detail pages ([#102](../lanes/d-i-fda-ggn-decisions.md)); the other **23** were reconciled to the FDA bulk archive only ([#107](../lanes/d-i-fda-other-510k.md)). Two FDA formats do not create another decision. |
| 1 supporting De Novo | [#108](../lanes/d-i-fda-den180017.md) verified DEN180017 on its individual De Novo detail, not as a K-number archive record. [#110](../lanes/fda-den180017-reader.md) reads it separately at `#/products?q=DEN180017&country=US`, using the same U.S. scope switch. Browser Back preserves the URL-owned search and jurisdiction ([exact QA](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334534922)). |

One in-app evidence path per key does not mean 35 independently captured HTML pages, 35 canonical findings, full product or legacy logic parity, a current approval, or DI/REF, ownership, trade or other crosswalks. Supporting readers do not contribute to canonical findings, sources or exports. [#111](../lanes/d-i-accessgudid-options.md) is a separate three-label source receipt, not part of the 35 decisions or a new app count at this snapshot.

Separately, [#105](../lanes/f-i-cfr-807-39-archive.md) and [#112](../lanes/f-i-cfr-807-39-reader.md) verify and show the FDA registration-versus-approval distinction under Regulatory Exposure, using the 2025 official annual CFR and two dated editorial eCFR checks. This is a historical supporting reference that leaves the optional role screen and legacy rule-disposition row unchanged; neither current law, a continuous effective interval nor a company assessment follows. [Integrated QA](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/112#issuecomment-7334641101) is Git/build evidence, not staged or live verification. This snapshot makes no change to the queued artifact, public demo, or separate human-comprehension gate.

## Exact FDA UDI and Trade checkpoint at main `1d7756d` (2026-12-02)

The same lock passed again at [this exact runtime](https://github.com/jhennessy-pharm3r/TradeIntelligence/commit/1d7756d6c3b79d726487b0017c0dc7ca3f3059dd). The two-entry-point inventory remains **34 unique data paths**; the 34 historical dispositions above are unchanged. The current build and the active Pages workflow pin are different.

- **UDI:** Out of the 162 fixed comparator DI + public record-key pairs, 11 appear in the canonical release (legacy row ordinals 12, 13 and 26–34) and four distinct pairs appear only in the [supporting Products reader](../lanes/d-i-accessgudid-tcoag-equipment-reader.md) (108, 109, 111 and 112). All 15 pair matches require both exact strings, with no canonical/supporting overlap. This is not 15 products, a REF crosswalk, current availability, or a coverage estimate for all Stago labels. The other 147 fixed pairs have no exact reader-pair match in this audit, not a source finding of absence.
- **Trade:** The [2011–13 archive disclosure](../lanes/g-2011-13-filed-fei-audit-reader.md) presents the archive fingerprint, year counts and exact two-identity screen (129,639 lines, no exact matches). This is not a new company refusal line, group-wide zero, origin, route, rate or shipment evidence. The two Germany-selected monthly report intervals and the France/Ireland selection are separate checks. The two missing national archives and independent FDA Shipment Details replay are still open.
- **In-app QA:** Exact production build manifest SHA-256 `9764eca8d75ef2bd4703c5085a7a6aed7966110895e0116babe9246d61b71be0`. Forty targeted Chromium checks passed across 18 canonical source classes, supporting Trade, FEI and device labels, and route history. The validated canonical release remains 110 findings, 40 sources, 27 original-byte receipts, and unchanged exports. This check does not verify the live deployment, second browser, or human executive acceptance.

Replay the UDI comparison against local pinned Git objects (read-only; outputs aggregate counts and comparator ordinals only):

```sh
node scripts/audit-importdemo-udi-parity.mjs /path/to/ImportDemo
```

## Reproduce the path count

Run the read-only pin audit and the existing test. The second command checks the inventory, not data eligibility.

```sh
node scripts/audit-importdemo-parity.mjs /path/to/ImportDemo docs/parity/importdemo-runtime-lock.json --check
node --test tests/importdemo-parity.test.mjs
```

The 22 supporting artifacts are linked evidence, not additional runtime path rows. This check fails on a missing, extra or repeated path an unrecognized status or a missing, duplicate or misdirected Markdown reference:

```sh
node --input-type=module - <<'JS'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const lock = JSON.parse(fs.readFileSync('docs/parity/importdemo-runtime-lock.json'));
const expected = new Set(lock.entryPoints.flatMap(e => [...e.data, ...e.linkedData].map(x => x.path)));
const doc = fs.readFileSync('docs/parity/importdemo-path-disposition.md', 'utf8');
const rows = [...doc.matchAll(/^\| `(data\/[^`]+)` \| ([^|]+) \|/gm)];
assert.equal(rows.length, 34);
assert.equal(new Set(rows.map(m => m[1])).size, 34);
assert.deepEqual(new Set(rows.map(m => m[1])), expected);
const dispositions = ['Projected subset', 'Reference only', 'Open', 'Excluded'];
assert(rows.every(m => dispositions.includes(m[2])));
assert.deepEqual(dispositions.map(status => rows.filter(m => m[2] === status).length), [11, 9, 11, 3]);
const definitions = [...doc.matchAll(/^\[([\w-]+)\]: (\S+)$/gm)];
const targets = new Map(definitions.map(([, label, href]) => [label, href]));
assert.equal(targets.size, definitions.length, 'duplicate reference definitions');
for (const [, label] of doc.matchAll(/\[[^\]\n]+\]\[([\w-]+)\]/g)) {
  assert(targets.has(label), `unresolved reference: ${label}`);
}
for (const [label, href] of targets) {
  const pr = /^p(\d+)$/.exec(label);
  if (pr) assert.equal(href, `https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/${pr[1]}`);
}
JS
```

A changed disposition should cite the exact tested source key, route, replay and review receipt in [master issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1).

[p7]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/7
[p10]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/10
[p11]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/11
[p13]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/13
[p17]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/17
[p21]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/21
[p24]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/24
[p25]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/25
[p26]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/26
[p29]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/29
[p30]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/30
[p31]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/31
[p32]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/32
[p34]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/34
[p36]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/36
[p37]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/37
[p38]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/38
[p39]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/39
[p40]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/40
[p42]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/42
[p43]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/43
[p44]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/44
[p46]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/46
[p47]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/47
[p48]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/48
[p49]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/49
[p50]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/50
[shipblock]: https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7325537019
[hgap]: https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7328323608
[p53]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/53
[p54]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/54
[p55]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/55
[p56]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/56
[p59]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/59
[p63]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/63
[p65]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/65
[p69]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/69
[p70]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/70
[p72]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/72
[p86]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/86
[p98]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/98
[p100]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/100
[p102]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/102
[p104]: https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/104
