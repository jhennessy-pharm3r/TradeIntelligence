# G/I: fixed FDA original refusal screen, January 2024–October 2026

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7343457265) · `dot/g-original-2024-fixed-filed-fei-screen`.

## Original and bounded cohort

The [#5 original archive receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/lanes/g/release.json) identified the [official FDA rolling-name ZIP](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip). This replay used the exact retained original: 6,773,157 bytes, SHA-256 `3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a`. Its refusal member `REFUSAL_ENTRY_2024-Oct2026.csv` is 21,426,294 bytes, SHA-256 `b05ff1b47ccd85b7f211c50c1aa92644625754dd69ec406180dd056c5970dbd5`, CRC32 `87d108f3`, ZIP member packaging timestamp 2026-11-05 23:30:10 (unzoned). Packaging is not the data endpoint. No new original or online request was made. A different rolling vintage fails closed.

This is a distinct original interval. Alongside the existing [2002–2006](g-2002-06-filed-fei-screen.md), [2007–2010](g-2007-10-filed-fei-screen.md) and [2011–2013](g-2011-13-filed-fei-screen.md) receipts, it gives a bounded exact-name/FEI screen on each of the four already verified FDA source members. The 2011–2013 cohort differs. Do not combine the searches or infer complete national coverage: the 2014–2018 and 2019–2023 originals remain missing, the country-selected legacy reports remain separate, and Shipment Details was not accessed.

The two [reviewed #161 exact later filed pairs](g-2007-10-filed-fei-screen.md) are **DIAGNOSTICA STAGO, INC.** / `2245451` and **Diagnostica Stago - Gennevilliers** / `3001573851`, from FDA `Registration.txt` logical records 71 and 29207 (header included). The FDA anchor member packaging date of 2026-11-30 is separate from the refusal dates. It does not prove identity, addresses or activity in the screened interval. Compare `MFG_FIRM_FEI_NUM` and full `LGL_NAME` only (trim outer whitespace, fold name case; no alias/address/country selection).

## Fixed replay results

| Recorded refusal year | Unique source lines | Unusable manufacturer FEIs | Exact or alternate FEI/name candidates for the two pairs |
| --- | ---: | ---: | ---: |
| 2024 | 23,356 | 0 | 0 |
| 2025 | 36,450 | 0 | 0 |
| 2026 (through October 23 in this original) | 44,147 | 0 | 0 |

**103,953** accepted records, **103,953** distinct entry/document/line/suffix/date keys, no incomplete required keys, malformed rows, duplicate full keys, blank names or zero/blank/other unusable manufacturer FEIs. The checked original contains 34 nonempty month bins; the first and last **recorded refusal dates** are **2024-01-02** and **2026-10-23**. This is not a complete October, full-year 2026 or an up-to-date observation; dates and periods outside this member are unmeasured here, not zero. Nonblank names and usable FEI format do not independently authenticate identity. Neither exact pair nor a same-FEI/different-name, same-name/different-FEI or same-name/no-usable-FEI variant was present for this bounded scope. No historical address was joined.

The separately [previously admitted Irish refusal](c-historical-refusal-address.md), record `fda-refusal-line-ca5a98fe036e92e7ea23`, 2026-04-21, logical data record 50,318 and physical line 50,319 at record end, reproduces its existing opaque key, as-filed manufacturer identity and locator. This is a positive replay control only, outside either target pair, not a new/refiled refusal. The receipt discloses only its existing ID, date and locator, never address/technical fields or unrelated original rows. It does not establish company-wide absence, origin, site operation, importer-of-record, movements, shipments or rates. **No new refusal records were admitted.**

## Reproduction

```sh
PYTHONDONTWRITEBYTECODE=1 python3 lanes/g-2024-fixed-filed-fei/replay.py \
  --zip /path/to/exact-FDA-2024-present.zip --output /tmp/g-2024-fixed-filed-fei.json
cmp /tmp/g-2024-fixed-filed-fei.json lanes/g-2024-fixed-filed-fei/receipt.json
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s lanes/g-2024-fixed-filed-fei -v
```

[Minimal receipt](../../lanes/g-2024-fixed-filed-fei/receipt.json): 5,189 bytes, SHA-256 `ef2338672c6db57c27837d4d496e186a6a9cddf22fb253ef265885a3af58ade3`. Two offline original replays reproduced identical bytes and four focused tests passed. A variant or candidate fails the public replay pending independent review; no raw ZIP/CSV, app data, exports, STATUS, workflow, stage or deployment was changed.
