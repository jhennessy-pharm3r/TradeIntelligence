# CanadaBuys: federal Stago Canada contract-history evidence

Source-only continuation of the Stago Canada research. This lane is distinct from Québec SEAO and preserves the existing [Canadian analyzer award](g-j-canada-dnd-stago-analyzer-2026-12-10.md) as one procurement. There is no runtime, deployment request, public findings register, or download change.

## Scope of verified records

The complete June 2023-onward extract plus all 19 listed fiscal CSVs contain 535,766 row observations. This is a file-row denominator, not a distinct-contract count across the overlapping years. The exact Stago Canada supplier screen found 34 observations under 31 distinct contract-and-revision keys across nine contracts, including the already covered 2017 analyzer award. Three revision keys repeat between a fiscal extract and the complete extract. All 13 individually captured contract-history pages for the two featured cases matched the structured CSV on the tested value and date fields. Two linked award pages clarify the cases' descriptions. There were no malformed row widths or held name matches in these packages.

## What the records say

- **National Individual Standing Offer W6369-19A026/001/PV**, for coagulation analyzer consumables: the [linked award notice](https://canadabuys.canada.ca/en/tender-opportunities/award-notice/w6369-19a026/001/pv) and nine history pages point to the same base key and Stago Canada entity. [Revision 000](https://canadabuys.canada.ca/en/tender-opportunities/contract-history/w6369-19a026/001/pv-000) prints the 2018-11-05 award date; [revision 007](https://canadabuys.canada.ca/en/tender-opportunities/contract-history/w6369-19a026/001/pv-007) on 2023-05-25 is headed “Amend 006,” and [revision 008](https://canadabuys.canada.ca/en/tender-opportunities/contract-history/w6369-19a026/001/pv-008) on 2024-11-06 is headed “Amend 007.” Revision numbers are the structured record keys, not the heading numbering. The online record and total show CAD 0.00; they do not say no purchases were made. The publisher says separately that call-ups against standing offers are not amendments and were removed from its updated contract-history dataset.
- **W7702-206189/001/CAL**, laboratory equipment and supplies repair: the [initial history record](https://canadabuys.canada.ca/en/tender-opportunities/contract-history/w7702-206189/001/cal-000) records CAD 9,240.00. The [2023-03-20 revision 003](https://canadabuys.canada.ca/en/tender-opportunities/contract-history/w7702-206189/001/cal-003) displays CAD 18,480.00 in the header and CAD 36,960.00 in the separately labeled total, consistent with the total on the [award page](https://canadabuys.canada.ca/en/tender-opportunities/award-notice/w7702-206189001cal). Intermediate records print their own values. Their sum is not used to reconstruct the total. Neither source identifies an exact serviced model or confirms repair completion, delivery, or payment.
- The November 2026 complete extract prints **CW2405418** (preventative maintenance) once under the original and once under amendment 001, with a record-amount field of CAD 11,247.60 and total field of CAD 22,495.20 on each date. **CW2426592** is a separate task-authorization-based contract for coagulation analyzer services and consumables; the record and total fields are CAD 53,374.42, dated 2026-06-01. No task, assay reference, model, order or shipment is inferred.

## Bounds and replay

The [CanadaBuys catalogue](https://open.canada.ca/data/en/dataset/4fe645a1-ffcd-40c1-9385-2c771be956a4) labels these CSV resources Open Government Licence – Canada. The [2026 publisher documentation](https://donnees-data.tpsgc-pwgsc.gc.ca/ba2/ac-cb/co-ch/soutien-support-eng.html) records changes to original amounts, amendment dates, duplicates and administrative updates. Pre-2023 null instrument or activity labels stay null; no missing publication is treated as a negative finding. Source rows are grouped only by exact contract number and amendment key; every package witness and field disagreement remains separate. The same contract must not be counted again when this evidence points to an existing record. The combined legacy archive is not represented as downloaded or tested.

See [receipt](../../lanes/g-j-ca-federal-stago-contracts-20261211/receipt.json) for source file SHA-256, byte count and exact locators. Logical CSV row ordinals exclude the header and are not byte lines; the HTML witness locators name the actual fields. No raw documents, contacts, personal information, unrelated suppliers, or manufacturer/shipper/tariff claims are redistributed.

Replay on Python 3.12 with curl and lxml from the lane directory:

```sh
python -m unittest -v test_audit.py
python capture.py /path/to/captures
python audit.py /path/to/captures --expect receipt.json
```

The publisher may replace mutable CSV or HTML bytes. A replay mismatch is not cleared by silently accepting the newer file: record a new dated vintage and review it. The original captures are not part of the repository or application.
