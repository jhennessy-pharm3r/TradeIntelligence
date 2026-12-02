# G: exact two-pair screen in the 2007–2010 original FDA refusal archive

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7343126917) · `dot/g-original-2007-10-filed-fei-screen`.

## Distinct original and fixed scope

The [official FDA 2007–2010 ZIP](https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2007-2010.zip) was already acquired and checked in the [#5 original archive receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/lanes/g/release.json). This replay used the exact retained original, **5,444,528 bytes**, SHA-256 `50e5b988e5a9bef44087691232365e50ba67c2da55b9f45de706cb4ac40b988c`. The single refusal evidence member, `REFUSAL_ENTRY_2007_2010.csv`, is 14,478,610 bytes, SHA-256 `29ceed6b44ad36d5b0d987b9c666e8428b25ed03df19fd14656a4a895394f125`, CRC32 `95dcd705`. The hash and declared inventory are validated before parsing the refusal member; the other member is not used. No new archive probe or request.

This is a new original interval between the separate [2002–2006 receipt](g-2002-06-filed-fei-screen.md) and [2011–2013 receipt](g-2011-13-filed-fei-screen.md). It predeclares the same two exact pairs as the 2002–2006 screen and reuses only that pinned matching method, not its rows. Its independent FDA [later filed identity anchors](../../lanes/c-fda-identity/registration-identity-receipt.json) are `Registration.txt`, logical record 71 (FEI `2245451`, **DIAGNOSTICA STAGO, INC.**) and logical record 29207 (FEI `3001573851`, **Diagnostica Stago - Gennevilliers**), both type `F`. The member's 2026-11-30 packaging date is not evidence of identity, effective dates, addresses, or operations in 2007–2010.

Search `MFG_FIRM_FEI_NUM` plus full `LGL_NAME` together; trim outer whitespace, ignore name case only, no aliases/country filter/address matching. Counts use recorded `REFUSAL_DATE`, not an entry or shipment date. Require distinct entry/document/line/suffix/date keys with no accepted malformed or duplicate records.

## Bounded result

| Recorded refusal year | Unique source lines checked | Lines with unusable manufacturer FEI | Exact pair or alternate FEI/name candidates for the two targets |
| --- | ---: | ---: | ---: |
| 2007 | 16,263 | 30 | 0 |
| 2008 | 16,716 | 69 | 0 |
| 2009 | 16,578 | 180 | 0 |
| 2010 | 18,553 | 177 | 0 |

**68,110** distinct source lines, recorded refusal dates **2007-01-03** through **2010-12-31**. Neither exact pair matched, and neither produced a same-FEI/different-name, same-name/different-FEI or same-name/no-usable-FEI candidate. **456** lines carried no usable numeric manufacturer FEI (455 literal `0` and one blank); all records had a nonblank manufacturer label. These lines cannot be matched by exact FEI/name. Storage of a nonblank label is not identity validation, and a missing/zero FEI does not exclude any company. These are row-level source limitations, not a rate or a shipment denominator.

The original has no separately published refusal observation from #5 to use as a positive match. Three actual source controls use only record position, date and field-presence booleans: data rows 1 and 68,110 have usable FEIs and nonblank names without matching a scoped variant; data row 598 has a nonblank name and an unusable FEI. No unrelated names, raw row keys, product fields or other records are republished. Synthetic tests cover true matches, same-FEI other names and same-name different or missing FEIs. No historical address is joined and no refusal is newly admitted. This does not establish company-wide absence, historical identity, a site, role, origin, movement, shipments or rates. It leaves other archives, both missing ZIPs and Shipment Details unchanged.

## Replay

```sh
PYTHONDONTWRITEBYTECODE=1 python3 lanes/g-2007-10-filed-fei/replay.py \
  --zip /path/to/exact-2007-2010.zip --output /tmp/g-2007-10-filed-fei.json
cmp /tmp/g-2007-10-filed-fei.json lanes/g-2007-10-filed-fei/receipt.json
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s lanes/g-2007-10-filed-fei -v
```

[Minimal deterministic receipt](../../lanes/g-2007-10-filed-fei/receipt.json): 5,275 bytes, SHA-256 `7b8b8ae679c094d223fc2bd43228ca8f8255cd63d459a395d6ae6be65760785e`. Two separate offline invocations reproduced exact bytes and four focused tests passed. A changed input or newly detected candidate requires review, not a substituted result. No app, source projection, exports, STATUS, workflow, stage or live change.
