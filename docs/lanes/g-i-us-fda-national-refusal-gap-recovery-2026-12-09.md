# Recovered original FDA national refusal archives for 2014–2018 and 2019–2023

The two direct national archive URLs that previously returned HTTP 404 responded normally on December 9, 2026 UTC. Two ordinary ZIP captures per period returned identical bytes. This replaces an access gap for these original archives, not the separate Shipment Details gap, and does not imply every FDA refusal is present in either source.

| Official archive | Distinct source lines | Earliest and latest recorded refusal | Unusable manufacturer FEIs |
| --- | ---: | --- | ---: |
| [2014–2018](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2014-2018.zip) | 90,182 | 2014-01-02 to 2018-12-31 | 76 |
| [2019–2023](https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2019-2023.zip) | 76,819 | 2019-01-02 to 2023-12-30 | 3 |

The two archives contain **167,001** distinct source keys in total, with no duplicate within or between the two periods. Neither archive contained a match for the 10 selected or 30 candidate manufacturer FEIs, and the separate bounded full-token name screen produced no additional candidate. This does not establish zero company-wide refusals, historical identity continuity or the meaning of the 79 unusable FEIs. Archive dates and FDA-reported manufacturer countries do not establish actual shipment routes, completion, imports, sales, or customs importer-of-record.

The independent SQL replay reproduced the same totals, date bounds, and zero exact FEI hits. It also compared **360 earlier France, Ireland and Germany country-month counts** against the newly accessible national files. All **360 counts** agreed: France 3,114, Ireland 900 and Germany 4,112, or 8,126 lines across those checked bins. This is agreement of counts, not proof of identical row membership. Do not add the scoped legacy report lines to the national archive totals.

[Source receipt](../../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/receipt.json) and [independent SQL reconciliation](../../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/independent-sql-proof.json) pin both ZIP and CSV hashes, the original packaging time, and the compared bounded manufacturer/country scope. The prior France/Ireland report is pinned at repo commit `2c5990cea0750d5f9ceccb327bebf0a314b5c895`, `lanes/g/refusal-gap-probe.json`; the two Germany report receipts remain separate. Raw source files and unrelated rows are not redistributed. No new canonical refusal row, product identity, corporate relationship, export, map, or site is admitted. Prior fixed-vintage audits remain visible.

## Reproduce

With both pinned originals and the independently downloaded `{period}.repeat.zip` copies in `CAPTURE_DIRECTORY`:

```sh
git show 2c5990cea0750d5f9ceccb327bebf0a314b5c895:lanes/g/refusal-gap-probe.json > /tmp/fda-fr-ie-report.json
python -B lanes/g-fda-national-refusal-2014-2023-recovered-20261209/replay.py \
  "$CAPTURE_DIRECTORY" docs/audits/data-consolidation-baseline-2026-12-03.json public/data/release.json
python -B lanes/g-fda-national-refusal-2014-2023-recovered-20261209/verify-independent.py \
  "$CAPTURE_DIRECTORY" docs/audits/data-consolidation-baseline-2026-12-03.json /tmp/fda-fr-ie-report.json \
  lanes/g-de-legacy-refusals-2014-18/receipt.json lanes/g-de-legacy-refusals/receipt.json
```
