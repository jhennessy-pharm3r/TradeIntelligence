# Exact D-Di label, FDA decisions, and recall links

The previously held exact-product relationship for FDA K964728 can now be qualified as **a reference on one dated label record and on one FDA recall record**. This is not a decision on current clearance ownership. [The prior archive audit](../audits/stago-fda-all-partition-gap-replay-2026-12-04.json) paired K964728 with a 1997 applicant record and listing references but left exact product identity and current holder unresolved.

| Public source | What it actually links |
|---|---|
| [AccessGUDID label data for primary DI 03607450005158](https://accessgudid.nlm.nih.gov/devices/03607450005158), FDA Premarket Submission table | Label submitter data gives model **00515** and lists K141144, K162227 and K964728. The separate catalogue-number field is blank. |
| [FDA recall detail Z-0205-2026, event 97596](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=216040), 510(k) Number and Code Information | FDA links all three decision IDs on this record, alongside REF 00515 and the same DI. That field is not specific to a lot. |
| [FDA recall detail Z-1585-2026, event 98362](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=218462), same fields | FDA links **only K162227** on this later record, with the same REF and DI. Do not copy the other two links onto it. |

The three FDA decision pages preserve their own historical applicants and dates: [K141144](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K141144), Diagnostica Stago, September 3, 2014; [K162227](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K162227), Diagnostica Stago, December 10, 2016; [K964728](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K964728), **American Bioproducts Co.**, June 26, 1997. The [previously verified former-name declaration](https://www.accessdata.fda.gov/cdrh_docs/pdf5/K051054.pdf#page=1) provides company history, not blanket ownership of all historical filings.

## Why the public search alone is incomplete

In the captured FDA index, searching by [K141144](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?start_search=1&knumber=K141144) returns only detail 216040; [K162227](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?start_search=1&knumber=K162227) returns only 218462; [K964728](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?start_search=1&knumber=K964728) returns none. These are observations of the search interface on the capture date, not absence of other recall links. Preserve the explicit links on the two detail records and the label-submitter list as separate source fields.

The [pinned HTML originals](../../lanes/j-i-ddi-510k-recall-lineage-20261211/source-pins.json) replay offline. The audit adds no runtime rows, current holder, current authorization, lot assignment, quantity, importer or shipment. It does not identify the distinct D-Di Plus REF 00662 as REF 00515, and it does not extend FDA decision references to the Canadian notice.
