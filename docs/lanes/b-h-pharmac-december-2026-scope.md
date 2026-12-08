# New Zealand: December 2026 hospital-device list coverage

[Pharmac's Hospital Medical Devices List](https://www.pharmac.govt.nz/hospital-devices/devices-list) publishes full and changes-only workbooks for December 2026. Its page says the list covers the categories Pharmac manages following a mid-2026 division of responsibilities. It places diagnostic and laboratory equipment (including point-of-care testing) and laboratory consumables under Health NZ. This makes the current Pharmac workbook a poor proxy for national coverage of Stago coagulation devices.

| December 2026 workbook | Rows after title and header | Rows containing the literal Stago |
| --- | ---: | ---: |
| All products | 192,489 | 0 |
| New additions and changes | 1,745 | 0 |

The search was case-insensitive across supplier, brand, both device-name fields and additional information; a row counts once if several fields match. It was not an exhaustive brand, identifier or subsidiary search. The two workbooks overlap in intent and their row totals are not added. The result does not establish delisting, absence from Health NZ, current contract status, purchase, authorization, delivery or shipment. The separate [September 2024 nonexclusive listing decision](b-h-pharmac-decision.md) remains historical evidence and is unchanged.

[Source receipt](../../lanes/b-h-pharmac-december-coverage/receipt.json) records exact file URLs, sheet names, dates and digests. Two ordinary downloads each returned identical bytes. Attribution: **Pharmac | Te Pātaka Whaioranga**. Only aggregate findings are recorded; no workbook, row data, prices, contact information or new app records are redistributed.

Run the read-only verification with Python and openpyxl, using the two originals under their short receipt names:

```sh
python -B lanes/b-h-pharmac-december-coverage/replay.py /path/to/originals
python -B -m unittest discover -s lanes/b-h-pharmac-december-coverage -v
```
