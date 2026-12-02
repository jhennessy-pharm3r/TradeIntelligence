# C/H/I/L · Public FacilityTest and ImportDemo source eligibility

[Master issue lane](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7356250964). Read-only source handoff against [FacilityTest `2aea8d8`](https://github.com/jhennessy-pharm3r/FacilityTest/tree/2aea8d8b31b932d46ca78e05099eec5098bb5b49), [ImportDemo `d9f53ce`](https://github.com/jhennessy-pharm3r/ImportDemo/tree/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf), and TradeIntelligence base `d22564ec10d97ec7a0e204e6c05bbe0f71c3852a`. This is a new metadata and eligibility ledger, not an exposure adapter, UI view, private service, claims upgrade, or deployment. No upstream edits or original authority row rehosting.

## Two new public catalogue screens, one unchanged candidate denominator

Replayed all **41** previously frozen ImportDemo discovery keys across **20** inventory country labels and matched them 1:1 to the previous [eligibility ledger](b-c-h-organization-facility-eligibility.md). Historical dispositions remain 9 administrative support, 9 historical/context, 6 held/unavailable, 17 not admitted. This is the earlier roster snapshot, not a claim that all later Organization research has the same coverage. Inventory geography is not a physical site, an issuer's jurisdiction, ownership, an affiliation interval, or a partner.

| Pinned public FacilityTest catalogue | Reproduced bounded screen | Date, authority key, rights |
|---|---|---|
| [Canada NPRI compact 2024 export](https://github.com/jhennessy-pharm3r/FacilityTest/blob/2aea8d8b31b932d46ca78e05099eec5098bb5b49/web/registry/canada-npri.json) | 7,715 rows; one exact normalized seed label (candidate `STAGO-027`); zero exact name-field hits | 2024 reporting year; upstream extraction 2026-10-21T19:07:07Z. NPRI reporting-location key is neither legal company ID nor FDA FEI. [ECCC applicable catalogue metadata](https://open.canada.ca/data/en/dataset/3b7dd693-52dc-4e55-828f-37c8172f009b) lists Open Government Licence – Canada. Facts and metadata only, no reporting values or geometry copied. |
| [Ireland EPA LEAP licence profile export](https://github.com/jhennessy-pharm3r/FacilityTest/blob/2aea8d8b31b932d46ca78e05099eec5098bb5b49/web/registry/ireland-leap.json) | 6,708 rows; `STAGO-007` and `STAGO-009` contribute one identical normalized query label, not the same entity or establishment; zero exact name-field hits | Upstream extraction 2026-11-30T19:29:59Z, not a licence effective date. Profile GUID is the source key; profile numbers are not unique (one collision group in this export). [Ireland EPA public Open Data API documentation](https://data.epa.ie/api-list/leap-open-data/) is a metadata reference only; separate raw correspondence rights and lawful display are not assessed. |

These counts replay **the pinned compact public JSON files only**, not all official source vintages or a live API. Tests used only the exact normalized `name` and `company` labels, not partial-name/fuzzy/address matching or direction-of-trade assumptions. No raw seed label, other source rows, repeated address, sensitive category or contact is projected. A detected same-name row fails closed for separate legal-key/role review. Nonmatches are not evidence of unlicensed activity, missing companies, absent sites, no hazard, no Canadian reporting, or no Irish licence.

## Four distinct public hazard-source **metadata** references; no hazard values admitted

| Source | Publisher scope and separate vintage/grain | Exact upstream report and hold |
|---|---|---|
| FEMA NFHL layer 28 | [FEMA technical guidance](https://www.fema.gov/sites/default/files/documents/fema_national-flood-hazard-layer_112021.pdf) and [public GIS index](https://gis.fema.gov/). Effective flood maps are edition- and location-specific. | [Frozen QA run](https://github.com/jhennessy-pharm3r/FacilityTest/actions/runs/39987050225): six windows, 34 reported polygons, four generalized in that exact artifact. No national polygon corpus or verified local effective-map answer; spatial-asset reuse and all site joins remain unevaluated. |
| USDA Forest Service WHP2023 rasters | [Archived national landscape edition](https://research.fs.usda.gov/firelab/products/dataandtools/wildfire-hazard-potential-archived-products), 2023 (4th ed., archive update July 17, 2024; model inputs largely 2020), 270 m, continuous/classified, CONUS/AK/HI. | Pinned upstream documentation records six TIFFs and an original archive checksum; this lane did not retrieve or replay those assets. Pixel scale is not address accuracy, mapped operation, a current forecast or insured loss. |
| USDA Forest Service WHP2023 geographic summaries | [Publisher metadata](https://research.fs.usda.gov/firelab/products/dataandtools/wildfire-hazard-potential) and [USFS native source details](https://research.fs.usda.gov/sites/default/files/2024-06/firelab-whp2023_cls_conus_metadata.pdf): county/state/postal/management source grains must stay separate from pixels. | Upstream records 35,304 rows across four summary types and original bundle SHA. Aggregate area scope is not a matched company/site or hazard geometry. No workbook contents rehosted. |
| NOAA Storm Events Details | [NOAA/NCEI event scope](https://www.ncei.noaa.gov/access/storm-events-database/faq) and [website/use caveats](https://data.ngdc.noaa.gov/ngdcinfo/privacy.html). U.S. and adjoining waters, official significant-weather record; points not event footprints. | Pinned 2026-11-26 upstream staged status: 282,051 rows, four separate editions 2023–2026. This does not prove calendar year 2026 complete, repeat acquisition of raw weather products, or durable access to their temporary artifact. No event file, narrative, or facility outcome obtained here. |

Public publisher documentation/status and upstream fetch/testing do not confer all raw-data rights, establish current applicability or authorize invoking an authenticated FacilityTest service. No asset coordinates, PII, ZIP or parcel boundaries, regional counts applied to companies, overlays, values, risk scores, payouts, or operating sites appear in the ledger.

## No-link controls and next gate

- Three previously admitted U.S. FDA FEIs are exact **administrative filed addresses** with separate packaging dates, not verified operating sites, eligible coordinate evidence or current roles. Their regional source geography alone proves no link.
- Existing German Lemgo class A evidence stays exactly a **mapped business address**, with its distinct ALKIS secondary revision date. It is also outside the selected U.S. hazard-source geography. That state is not “no hazard.”
- Two Irish candidates sharing a normalized query (their existing FDA and historical reference scopes are unaffected), one additional U.S. roster-only lead, and the Canadian candidate stay **unassessed location**. No co-location, affiliation, operating activity, legal identity transition, date or external-partner claim is minted.
- A future integration requires an independent exact legal/operating-site identity with dated activity, permitted current location evidence and accuracy/coverage limits, authoritative asset reuse rights, pinned effective product geometry/vintage, eligible source coverage, and a separately authorized spatial review. This batch runs **zero** hazard queries; no candidate hazard value is known.

[Source pins](../../lanes/c-l-facilitytest-source-eligibility/source-pins.json) cover seven actual Git blobs (six FacilityTest and one ImportDemo, SHA-256 and immutable Git commits), plus separately fenced prior TradeIntelligence receipts. The [machine ledger](../../lanes/c-l-facilitytest-source-eligibility/receipt.json) is source-only.

```sh
python3 -B lanes/c-l-facilitytest-source-eligibility/replay.py --originals "$FACILITYTEST_METADATA_ORIGINALS"
FACILITYTEST_METADATA_ORIGINALS="$FACILITYTEST_METADATA_ORIGINALS" python3 -B -m unittest discover -s lanes/c-l-facilitytest-source-eligibility -v
```

No application source, runtime, workflow, release, export, repository status, stage or Pages changes.
