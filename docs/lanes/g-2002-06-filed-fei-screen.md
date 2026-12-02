# G: original 2002–2006 FDA refusal archive, two exact later filed identities

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7342616708) · source-only `dot/g-original-2002-06-filed-fei-screen`.

## Original source and what is new

[FDA's 2002–2006 original ZIP](https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2002-2006.zip) was already acquired and replayed in the [#5 archive inventory](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/lanes/g/release.json). No new ZIP was acquired and no second endpoint was queried. This new check uses that exact retained local original, 7,115,257 bytes, SHA-256 `443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2`, and one member `REFUSAL_ENTRY_2002_2006.csv`, 18,980,031 bytes, SHA-256 `febf742c57a64ea9dbbcc7e021459a47f0c940560c0a8cb6652e40a472d485ba`, CRC32 `8b9dfd48`. The member is not UTF-8; Latin-1 reads its bytes without replacement, and both target labels are ASCII. No language or encoding attribution is made for other names. The structured refusal CSV is the only evidence member inspected for this screen.

The new cohort uses two exact `F` address-record anchors from the [independently verified FDA filed identity receipt](../../lanes/c-fda-identity/registration-identity-receipt.json) (SHA-256 `4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd`):

| Screened FEI and name as later filed | Source location |
| --- | --- |
| `2245451` / **DIAGNOSTICA STAGO, INC.** | `Registration.txt`, logical record 71 including header, filed address country US |
| `3001573851` / **Diagnostica Stago - Gennevilliers** | `Registration.txt`, logical record 29207 including header, filed address country FR |

The FDA member packaging date is **2026-11-30**, not a site or name date for 2002–06. The first pair is outside the cohort in [the separate 2011–2013 original screen](g-2011-13-filed-fei-screen.md); the second tests a different, nonoverlapping period. Neither is among the [two published #5 refusal pairs](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/5), and neither published record is in this 2002–06 member.

The full original member is screened without a country filter using `MFG_FIRM_FEI_NUM` and `LGL_NAME` compared on exact FEI and complete label, trimming only outer whitespace and ignoring name case. No partial-name aliases or address join. The two country fields above belong to the later address anchors, not a refusal origin or supply route. The source date counted is `REFUSAL_DATE`, not a shipment or entry date.

## Bounded result

| Refusal year | Unique original CSV lines checked | Exact lines for 2245451 pair | Exact lines for 3001573851 pair | Other FEI/name candidates across both pairs |
| --- | ---: | ---: | ---: | ---: |
| 2002 | 16,989 | 0 | 0 | 0 |
| 2003 | 17,611 | 0 | 0 | 0 |
| 2004 | 20,262 | 0 | 0 | 0 |
| 2005 | 19,763 | 0 | 0 | 0 |
| 2006 | 16,786 | 0 | 0 | 0 |

**91,411** unique original lines (recorded refusal dates **2002-01-01** to **2006-12-29**) reconciled to entry/document/line/suffix plus refusal date, with no malformed or duplicate key accepted. There were no same-FEI/different-name, same-name/other-FEI or same-name/no-usable-FEI candidates for the exact pairs. No new refusal record was admitted and no historical address, company-wide zero, alias continuity, operation, customs role, movement, shipment or rate follows. This does not change any national ZIP availability or Shipment Details coverage.

## Replay

```sh
PYTHONDONTWRITEBYTECODE=1 python3 lanes/g-2002-06-filed-fei/replay.py \
  --zip /path/to/exact-2002-2006.zip --output /tmp/g-2002-06-filed-fei.json
cmp /tmp/g-2002-06-filed-fei.json lanes/g-2002-06-filed-fei/receipt.json
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s lanes/g-2002-06-filed-fei -v
```

[Receipt](../../lanes/g-2002-06-filed-fei/receipt.json) SHA-256 `a14f6a4d2f98549c483dd6a9b06593848b93b2e12ffe0edb81736d5012d55c06`, 3,998 bytes. Two separate offline invocations regenerated exact bytes; four focused tests cover full pair, identity ambiguities, a non-ASCII control name, malformed/duplicate rows, pinned original/source and coverage. Access to the reviewed original is necessary; another byte version, an ambiguity or malformed source fails closed, not zero. No raw originals, unrelated names, row keys, technical fields, archive or data uploads, canonical, app, workflow, STATUS, pin, stage or deployment changes.
