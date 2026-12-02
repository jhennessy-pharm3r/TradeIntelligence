# G / P0: Germany-selected FDA legacy refusal-report screen, 2014–2018

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7340751617) · Source-only branch `dot/g-de-legacy-refusal-2014-18`.

## Original archive versus visible report

FDA's [Import Refusals information](https://www.fda.gov/industry/fda-import-process/import-refusals) points to the public [legacy report](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm). Its [download selector](https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm?action=facades.intro) still advertises [Import_Refusal_2014-2018.zip](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2014-2018.zip). On 2026-12-02 UTC the exact link returned **HTTP 404 HTML**, 17,737 bytes, SHA-256 `e49125b35874947bf03fcee5bfc055000b543c7c38d17077056582e3e8d336c6`. No original national ZIP was acquired. The [public legacy form script](https://www.accessdata.fda.gov/scripts/ImportRefusals/JS/pageJS/intro.js) documents the precise read-only public summary and selection requests used here. Requests were sequential and paced, without credentials, alternate hosts, redirects, cookies or the modern dashboard/API. Denial or throttling halts the replay; invalid, unavailable and unreconciled results do not become zeros.

This dated screen covers **Germany-selected** results only for January 2014 through December 2018, distinct from [Germany-selected 2019–23](g-de-legacy-refusal-report.md) and the previously screened France/Ireland 240 country/month bins documented in the prior [coverage handoff](g-scoped-coverage-ui.md). Its strict identity target is FDA manufacturer FEI **3003943960** plus reported name **TCOAG DEUTSCHLAND GMBH**, identified independently from the [filed FDA identity receipt](../../lanes/c-fda-identity/registration-identity-receipt.json); comparison is full-string case-insensitive name plus exact FEI, no inferred aliases. It keeps the exact Germany summary count and matching single primary table, excludes duplicate mobile tables, and checks distinct entry/document/line/suffix/date keys within each displayed month. Only row counts, source-response hashes and target match metadata are retained; no raw rows, keys, other organizations, addresses or product text are republished.

## Boundary control and exact result

**Positive control: December 2013** is outside the targeted period. The known official 2011–13 ZIP already verified in [the original archive receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/lanes/g/release.json), 6,584,413 bytes, SHA-256 `5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638`, member `REFUSAL_ENTRY_2011_2013.csv`, CRC32 `251dadc5`, yielded **44/44** exact Germany-selected displayed line keys and associated FEI/name pairs against the legacy report. There were no unmatched keys or differing FEIs/names on matching keys. This tests an adjacent source boundary; it does not certify that 2014–18 legacy output is equivalent to the missing ZIP.

**60/60** Germany-selected months reconciled to the source and **2,360** displayed refusal lines were screened, with **0** exact scoped matches and **0** same-FEI different-name rows in those screened results. **0** target months were unknown within the scoped report. These are report-line counts, not archive-wide coverage and not unique shipment counts.

| Germany-selected displayed report year | Months reconciled / attempted | Lines screened | Exact FEI/name matches | Unknown months |
| --- | ---: | ---: | ---: | ---: |
| 2014 | 12/12 | 526 | 0 | 0 |
| 2015 | 12/12 | 498 | 0 | 0 |
| 2016 | 12/12 | 497 | 0 | 0 |
| 2017 | 12/12 | 570 | 0 | 0 |
| 2018 | 12/12 | 269 | 0 | 0 |

[Source receipt](../../lanes/g-de-legacy-refusals-2014-18/receipt.json): 44,167 bytes, SHA-256 `78e4379f6c40328df50598fac44d20d261998fb9b37a64c3fabae14cf4557af2`. The national ZIP coverage gap remains open independently of these checked bins. Germany as selected in this report is not a verified physical origin, site or route. A nonmatch in checked rows does not establish zero company-wide refusals or absence of trade. FDA refusal records are not shipment totals, customs importer-of-record evidence, product proof, or rates. No app, canonical exports, stage, workflow or deployment changes.

## Replay

With the exact above official 2011–13 ZIP already in an authorized workspace (ordinary official download is documented in the original archive receipt):

```sh
PYTHONDONTWRITEBYTECODE=1 python3 lanes/g-de-legacy-refusals-2014-18/replay.py \
  --captured-on "$(date -u +%F)" --control-zip /path/to/exact-2011-2013.zip \
  --output /tmp/de-2014-18-replay.json --progress
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s lanes/g-de-legacy-refusals-2014-18 -v
```

The report can change; a different capture date or body fingerprint is a distinct vintage, not silent substitution. Five focused tests compare pinned inventory reconstruction, unknown vs screened empty, denial handling, distinct covered months and boundary source controls. Independently sampling the live report does not require repeating the entire sweep: import the replay module, call `legacy.month_report(period, public_fetch)` for the limited target months, and compare with `report_bins`. Receipt publication does not resolve the separate 2019–23 national ZIP or FDA Shipment Details access gaps. To close the 2014–18 ZIP gap, obtain lawfully accessible issuer-published original bytes and independently verify format, source vintage, row grain, completeness and source admission.
