# G/C: two exact filed FDA identities screened in the 2011–2013 original refusal archive

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7342168884) · source-only `dot/g-original-refusal-verified-fei-cohort`. Offline replay of previously acquired official bytes; this does not publish a new refusal line or alter the app.

## Scope and original

[FDA's 2011–2013 original ZIP](https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2011-2013.zip) was already verified in the [#5 original archive receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/lanes/g/release.json). This replay took the retained, exact 6,584,413 bytes (SHA-256 `5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638`). The `REFUSAL_ENTRY_2011_2013.csv` member is 26,278,822 bytes, SHA-256 `baa87cd79546f5f2120e0c79a209ade9c8e67f5f00b29b83ba64c50ed7afe677`, CRC32 `251dadc5`. The ZIP and CSV lengths, hashes, member inventory and CRC validate before screening. The other ZIP member supplies no evidence in this check.

| Independently verified FDA identity pair | Later filed facility-address source anchor |
| --- | --- |
| FEI `3001573851` + **Diagnostica Stago - Gennevilliers** | `Registration.txt` logical record 29207 with header, type `F`, reported address country FR |
| FEI `3003943960` + **TCOAG DEUTSCHLAND GMBH** | `Registration.txt` logical record 1413 with header, type `F`, reported address country DE |

The [reviewed weekly FDA identity receipt](../../lanes/c-fda-identity/registration-identity-receipt.json) (SHA-256 `4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd`) supplies the filed names and address record anchors. Member packaging date **2026-11-30** is not an exact effective date, and the 2026 filing does not establish a name, role or address in 2011–2013. Match only exact `MFG_FIRM_FEI_NUM` and full `LGL_NAME` after trimming field-edge whitespace and comparing names case-insensitively. Do not match aliases, partial names, addresses, or organizational associations. The national CSV was screened without a country filter; the reported countries in the table are from the later facility records, not refusal-country attributions. A historical refusal address was not checked for these targets because neither had an exact pair in the source.

## Exact bounded results

| FDA refusal year in the member | Distinct source lines checked | Exact lines for Gennevilliers pair | Exact lines for Lemgo pair | Ambiguity candidates across these two pairs |
| --- | ---: | ---: | ---: | ---: |
| 2011 | 84,752 | 0 | 0 | 0 |
| 2012 | 23,413 | 0 | 0 | 0 |
| 2013 | 21,474 | 0 | 0 | 0 |

All **129,639** source lines (2011-01-03 to 2013-12-31) reconciled by entry/document/line/suffix plus exact refusal date. No duplicate or rejected source row. In all three years, each specific pair also had no same-FEI/different-name, same-name/different-FEI or same-name/no-usable-FEI candidates. These are no-match observations within one checked member using two later filed identity strings, not no refusals for a company, no operations, an absence of aliases or an estimate of shipments or rates.

The preexisting #5 **Taverny** refusal (2012-07-13, data row 97576, physical line 97577 at the end of the record) reproduces the same exact current canonical observation ID `fda-refusal-line-ee838b169652dd678ca0` as a **control only**. Neither already published refusal is part of the new cohort, and the control is not admitted or counted again. The published 2014–2023 country report screens are different source scopes. The missing 2014–18 and 2019–23 national ZIPs, other archive groups and FDA Shipment Details were not reprocessed, recovered or assigned zeros. A refusal line does not establish physical movement, operating site, customs importer, company relationship, rate or completed shipment.

## Replay and next gate

```sh
PYTHONDONTWRITEBYTECODE=1 python3 lanes/g-2011-13-filed-fei/replay.py \
  --zip /path/to/exact-2011-2013.zip --output /tmp/g-2011-13-filed-fei.json
cmp /tmp/g-2011-13-filed-fei.json lanes/g-2011-13-filed-fei/receipt.json
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s lanes/g-2011-13-filed-fei -v
```

[Minimal receipt](../../lanes/g-2011-13-filed-fei/receipt.json): 3,848 bytes, SHA-256 `e6203d89263160fb1491fe71e34904d1fc832bc86356b773dad473c2c9c649a3`. Two separate complete invocations on retained bytes reproduced this JSON byte for byte. The receipt contains no unselected manufacturers, addresses, source composite keys, product names, raw original rows, ZIP or new app data. The replay rejects unexpected vintage, ambiguous/invalid rows in the original, or newly matched combinations until separately reviewed. For wider coverage, independently verify a distinct exact archived cohort and applicable time-vintage identity, or lawfully acquire an unresolved original. Keep absent archives and unknown periods separate. No canonical release, exports, workflow, stage or deployment changes.
