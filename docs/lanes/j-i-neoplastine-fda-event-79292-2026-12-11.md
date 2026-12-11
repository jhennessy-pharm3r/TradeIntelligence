# Separate the October 2017 FDA Néoplastine event from July 2018

The [FDA enforcement API for event 79292](https://api.fda.gov/device/enforcement.json?search=event_id:79292&limit=100) returned four Class II product records. The firm initiation field is October 25, 2017; the FDA enforcement report field is March 21, 2018. The [individual FDA record for Z-1066-2018](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=161826) independently prints the October date and a March 15, 2018 create date. The two March dates are different source fields.

| Exact catalogue number | FDA record | Literal lots | Quantity in commerce |
|---|---|---:|---|
| 00374 | Z-1066-2018 | 2 | 1,636 kits |
| 00375 | Z-1067-2018 | 3 | Not reported |
| 00605 | Z-1068-2018 | 2 | Not reported |
| 00606 | Z-1069-2018 | 8 | Not reported |

There are 15 distinct printed lot codes, including suffixes. Preserve month-only expiry precision and the original printed text. Do not attach the 1,636 kits to another catalogue number or identify it as imports or delivery. The four references and 15 lot codes do not overlap literally with the two products in [FDA event 80826](j-i-neoplastine-fda-event-80826-2026-12-11.md).

FDA's Z-1066-2018 entry links the 00374 recall to 510(k) [K922040](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K922040). The application's official page confirms a 1992 decision for American Bioproducts Co. The same application number is reported for another catalogue number in the later FDA event; a shared application does not mean the products or recalls are the same. Neither dated FDA record establishes current authorization or a shipment.

One API event, one detailed recall page and one premarket page each matched two successful captures byte-for-byte. The other product rows above are bounded to the API event, not separate individual HTML verification. No raw HTML, original API records or personal fields are republished. Source only; no runtime or export change.

```sh
lane=lanes/j-i-neoplastine-fda-event-79292-20261211
prior=lanes/j-i-neoplastine-fda-event-80826-20261211/receipt.json
python -B "$lane/replay.py" "$CAPTURE_DIRECTORY" "$prior" | cmp - "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```
