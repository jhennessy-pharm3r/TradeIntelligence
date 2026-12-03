# Next phase status — operational resume tracker

**Mandate:** [DEVELOPMENT_MANDATE.md](DEVELOPMENT_MANDATE.md) · [Master issue #1](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1) · [Detailed release history](STATUS.md)
**Baseline inspected:** 2026-12-03, main `5ec26fad0ac1427eadbc9e4af54b0e06c1847906` before mandate documentation commit. Refresh on every active session; do not assume these states remain current.
**Overall:** IN PROGRESS — public demo; not final client-ready V1.

## Resume first

1. Fetch fresh main/PRs/Actions and release-requests/public-demo.json; verify exact current public runtime and active claims before changing any release request.
2. Review #297 geometry and #296 material/readiness; resolve remaining review/CI gates, coordinate integration. #294/#295 already merged with successful main Quality, absent from last verified runtime at baseline.
3. Stage exact integrated main, inspect manifest and real-browser map/page screenshots, deploy eligible approved increment through existing release workflow, verify served assets and routes. Do not wait for unrelated external data.
4. Create updated machine-readable Stago per-dataset and per-source-key/partition reconciliation ledger. Start organization/facility and product crosswalks in parallel with unified Company Overview layout; link eligible existing data before collecting redundant sources.
5. Update this file, STATUS.md and issue #1 with actual outcomes and next action.

## Verified release snapshot

| Item | Baseline / proof |
|---|---|
| Live site | [TradeIntelligence](https://jhennessy-pharm3r.github.io/TradeIntelligence/) |
| Last verified deployment | [47162358901](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47162358901), package/deploy/verify-live-map all success |
| Runtime commit | `51107e51980dc4c9ee4d99aa0b60aec6d95053f2` |
| Manifest SHA-256 | `86c568b0359455a6a749a51afc167388f2b647d9d6187f863742e5d4ce06307b` |
| Exact runtime Quality | [47161187640](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47161187640) |
| Baseline main Quality | [47162657127](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47162657127) success |
| Combined tariff/NDC Quality | [47162069382](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47162069382) success |
| Candidate geography | [#297](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/297), head 7d2808b2f7ba5e953eade5eb9e72a150d71a38d4; [Quality 47162161793](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47162161793) and [47162181140](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47162181140) success; independent review/merge/live not verified |
| Candidate readiness | [#296](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/296); current candidate review/CI/merge not verified |
| Upstream pin | [ImportDemo ea81fd5](https://github.com/jhennessy-pharm3r/ImportDemo/tree/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b), 216 tracked blobs / 132 allowlisted assets |

The reviewing environment did not perform a fresh direct live browser visit; deployment job and source/CI receipts support the baseline. Obtain new real screenshots of all routes in subsequent work.

## Workstream tracker

States: NOT STARTED / IN PROGRESS / BLOCKED / VALIDATED / MERGED / STAGED / DEPLOYED VERIFIED / ACCEPTED. A deployed subset is not completion of its entire lane. Counts are different grains and are not additive.

| ID / priority | Deliverable | State at baseline | Next executable action / evidence |
|---|---|---|---|
| R01 P0 | Commercial market workspace | DEPLOYED VERIFIED (subset) | [#292](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/292); [market deployment](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47160991716); check latest served route and geography |
| R02 P0 | Stago historical trade | DEPLOYED VERIFIED (grouped upstream subset) | [#293](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/293); link reported manufacturer profiles, verify route and scope on next release |
| R03 P0 | Tariff catalogue | MERGED | [#294](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/294); stage/deploy and verify #/tariffs |
| R04 P0 | NDC registry directory | MERGED | [#295](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/295); stage/deploy and verify #/market?view=registry |
| R05 P0 | Market geography repair | VALIDATED (branch CI only) | #297 review and merge; verify 135/137 origin geometry, full counts, two unmapped codes, real map |
| R06 P0 | Exact material readiness context | IN PROGRESS | #296 review CI, integrate eligible work, verify export and linked sources |
| R07 P0 | Combined verified release | IN PROGRESS | Coordinate active request, exact main QA, staged manifest, deploy, check all updated served routes |
| D01 P0 | Complete ImportDemo migration/coverage ledger | IN PROGRESS | Existing 216-blob inventory and 34-path ledger; refresh record-key dispositions and live route evidence |
| D02 P0 | Stago legal entities and ownership | IN PROGRESS | Reconcile 14 corporate events, all affiliates, local registries and historical date edges |
| D03 P0 | Stago facilities and identifiers | IN PROGRESS | Reconcile 41 address records and 10 known/historical FEIs plus candidates; exact facility profiles |
| D04 P0 | Global product master | IN PROGRESS | Reconcile 129 US REFs, 564 dated observations/218 name conflicts and regional variants |
| D05 P0 | Registration/UDI/application graph | IN PROGRESS | Reconcile 162 UDI keys, 386 product-index combinations, 288 listing records, 35 direct 510(k) records, international cohorts |
| D06 P0 | Original SDS/IFU & document links | BLOCKED (individual originals unresolved; other research possible) | 118 index pointers/73 REFs, zero upstream individual SDS; legitimate source lookup; document exact access/rights gaps |
| D07 P0 | Material/component graph | IN PROGRESS | Separate exact variant, family/history, analyte and candidate material evidence; link admissible facts |
| D08 P0 | Historical archive/identity reconciliation | IN PROGRESS | 128/131 receipt months; independent replay/access, 3 missing months, historical FEI review |
| D09 P0 | Recalls, inspections, enforcement | IN PROGRESS | Reconcile 43 recall/27 enforcement upstream rows, inspection records, dedupe by source/event key |
| D10 P1 | Partner roles and group relationships | IN PROGRESS | Group vs independent vs review leads, source dated role and product links |
| D11 P1 | Regulatory rule library and assessment | IN PROGRESS | Material × jurisdiction × activity workflow; verify conditions/exceptions/effective dates; add source augmentation |
| D12 P1 | Global market/device/IVD and tariff expansion | IN PROGRESS | Expand scoped categories/periods, registry crosslinks, authoritative tariff dates and measures |
| D13 P2 | FacilityTest public risk context | IN PROGRESS | Verified site eligibility and safe geographic exposure overlays; no proprietary risk score |
| U01 P0 | Shared shell/search/filter/context | IN PROGRESS | Define common route/filters and reusable profile drawer; preserve deep links/back |
| U02 P0 | Company Overview | IN PROGRESS | Replace evidence-first layout with Stago 360 and six business questions |
| U03 P1 | Companies & Facilities | IN PROGRESS | Consolidate directories, roles, facility profiles, ownership/event tabs |
| U04 P1 | Products & Materials | IN PROGRESS | Consolidate catalogue, materials, registrations, documents; product passports |
| U05 P1 | Trade Activity | IN PROGRESS | Historical trends, map, meaningful names, filterable groups, secondary coverage |
| U06 P1 | Trading Partners | IN PROGRESS | External/group/review views, profile links |
| U07 P1 | Regulatory Exposure / Material Assessment / Sources | IN PROGRESS | Material-first business workflow, gap and next-action outputs, source augmentation |
| U08 P0 | Atlas | IN PROGRESS | Genuine online basemap retained; map shading fix and integrated linked layers |
| U09 P1 | Global market and registry | IN PROGRESS | Improve Company/Product 360 and distinct market scope |
| U10 P1 | Tariffs and historical reference | IN PROGRESS | Consolidated workspace and effective-dated reference UI |
| U11 P1 | Evidence and data coverage | IN PROGRESS | Consolidate records and methods into a searchable library; technical detail one click away |
| Q01 P0 | All-route visual and interaction QA | IN PROGRESS | Fresh screenshots 320/390/768/1440/1920, responsive and cross-filter tests, browser history, real map/fallback |
| Q02 P0 | Security/data rights/reproducibility | IN PROGRESS | Exact manifest/allowlist, no private data, source integrity, no unsupported links |
| Q03 P0 | Participant acceptance and final client release | NOT STARTED (formal acceptance) | Manual device/assistive-tech and uncoached 60-second test, owner acceptance, final deployment |

## Measured source baseline and known blockers

- Market: 291,602 selected line observations / 82,875 grouped intersections / 19,029 reported manufacturer FEIs / 13,957 codes / 137 origins; Aug–Oct 2026, reviewed upstream. Market group is not Stago.
- Stago-related FEI archive subset: 4,094 grouped exact observations / 13,239 FEI-selected line occurrences / 2,257 separate name-review occurrences / 15,461 distinct payload-row keys across both classes; 128 of 131 publisher months with upstream receipts. July 2021, March 2025, November 2026 unresolved. No verified specific SKU/material/HTS shipment associations in upstream audit.
- Canonical release: 122 claims, 50 sources, separate from newer supplemental readers. Canonical trade/coverage fields may describe older bounded population; reconcile presentation without overwriting grain.
- Original SDS/IFU availability and reuse permissions, historical FEI identity, official refusal archives 2014–2018/2019–2023 and independent original Shipment Details replay remain constrained. Distinguish blocked originals from valid upstream reviewed data.
- Full Stago coverage, complete source-specific regulatory applicability, final participant usability/physical-device/manual assistive-technology acceptance not established.
- No private client information or Pharm3r proprietary scores published; private intake requires separate approval and secure infrastructure.

## Session update template (append a concise entry and revise affected rows)

- Date/UTC:
- Task IDs and lane/branch/PR:
- Fresh main and actual production runtime:
- Work implemented (files, source counts, grain, accepted/held/excluded, UI routes):
- Tests and exact run/manifest/served browser evidence:
- Status changes (including merged vs staged vs live):
- Blockers, attempts, scope and independent work possible:
- Next executable action, dependency and claim:
- Issue #1 / STATUS.md / lane handoff links:

## Milestones

- 2026-12-03: Owner approved comprehensive Stago integration and client-facing redesign. Review and implementation plan recorded in [issue comment 7386845516](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7386845516). Permanent mandate and operational tracker introduced; documentation only, no new app release claimed. Next: resume R05/R06/R07 and D01 against fresh state.
