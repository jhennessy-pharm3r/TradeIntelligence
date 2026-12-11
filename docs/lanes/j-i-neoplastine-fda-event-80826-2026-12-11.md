# FDA event 80826: two product records with distinct lots and quantities

The [FDA event results](https://www.accessdata.fda.gov/SCRIPTs/cdrh/cfdocs/cfres/res.cfm?event_id=80826&start_search=1) contain two product rows, not two recall events. The [earlier four-authority audit](j-i-neoplastine-july-2018-2026-12-11.md) pinned the 00667 U.S. product record and kept the 00666 sibling out of that bounded comparison. This follow-up pins two original public FDA enforcement API responses as well as the two-row event index.

| FDA event 80826 product | Device identifier printed in FDA lot codes | Listed lots | Exact lot and expiry in the worldwide appendix | Quantity in commerce, per FDA record |
|---|---|---:|---:|---:|
| Z-2994-2018 / 00666 | 03607450006667 | 2 | 2 | 5 kits |
| Z-2993-2018 / 00667 | 03607450006674 | 14 | 13 | 24,043 kits |

The two 00666 U.S. lots are 251426 and 251763, both shown under that reference in the worldwide appendix. They are not in the 00667 record, and the Canadian notice RA-67412 did not print REF 00666. The 00667 unmatched qualifier remains in the original comparison. The FDA event index names September 7, 2018 as its recall posting date; the public enforcement records separately print September 19 as their report date. The earlier 00667 product detail also prints a September 7 creation date; keep the three field names distinct even where their dates agree. Both enforcement records print July 24 as firm initiation and the reported distribution wording is nationwide.

The two quantities are not combined or assigned to other products, markets or individual lots. Worldwide lot scope does not prove local distribution. No trade, current authorization or runtime data is admitted. Exact public API locators are in the receipt; the API dataset metadata dates the checked vintage December 2, 2026. Raw responses, contacts and documents remain outside the repository.

```sh
lane=lanes/j-i-neoplastine-fda-event-80826-20261211
prior=lanes/j-i-neoplastine-july-2018-20261211/receipt.json
python -B "$lane/replay.py" "$CAPTURE_DIRECTORY" "$prior" "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```
