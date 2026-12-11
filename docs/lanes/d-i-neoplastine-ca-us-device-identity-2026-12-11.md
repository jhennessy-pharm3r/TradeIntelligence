# Néoplastine U.S. device IDs and Canadian catalogue-identifier records

## U.S. label records

| Model as filed | Exact AccessGUDID primary DI | FDA decision recorded for historical applicant American Bioproducts Co. |
|---|---|---|
| 00666 | [03607450006667, CI 10](https://accessgudid.nlm.nih.gov/devices/03607450006667) | [K922565](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K922565), December 7, 1992 |
| 00667 | [03607450006674, CI Plus 10](https://accessgudid.nlm.nih.gov/devices/03607450006674) | [K922040](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K922040), June 23, 1992 |

The two NLM records name Diagnostica Stago in the labeler/company field; each catalogue-number field is blank and each separate model field contains the five-character value. Both public records were first published September 15, 2016 and show an April 8, 2021 public version. These are reporting and 510(k) fields, not current sales, shipment, manufacturing, or current holder evidence. The two FDA identifiers match the separate products in the [earlier recall-event audit](j-i-neoplastine-fda-event-80826-2026-12-11.md).

## Canadian identifiers

The public Health Canada identifier query is a substring screen. The captures returned 71 rows for [00666](https://health-products.canada.ca/api/medical-devices/deviceidentifier/?device_identifier=00666&lang=en&type=json) and 73 for [00667](https://health-products.canada.ca/api/medical-devices/deviceidentifier/?device_identifier=00667&lang=en&type=json); exact string filtering leaves 6 and 9. Five of the six 00666 rows join to Stago. The sixth is an unrelated device with the same literal identifier and is excluded. All nine exact 00667 results join to a Stago parent licence; this does not mean nine products or nine recalls.

- Four 00667 identifier rows show no recorded identifier end date, under parent licences 14320, 14329, 72389 and 83441. Reverse lookups reproduce all four. They include the separately named STA, STA-R Evolution, STA Satellite and STA Coagulation systems.
- All five exact Stago 00666 identifier rows have a recorded identifier end date. Under licence 14320/device 1007606 and 83441/device 1009337, the device record has no end date and still names both items, but its 00666 identifier ended January 10, 2023 and December 30, 2022 respectively; the separate 00667 identifier does not show an end date. A named device record, identifier, and parent licence have different date fields.
- The later Canadian register contains four 00667 identifier date intervals and two 00666 intervals that span the notice start, July 18, 2018. All four of the 00667 rows without recorded end dates were first issued in 2019, under different device IDs from the four earlier rows. This is a comparison of printed dates, not a preserved 2018 licence snapshot. The Canadian notice still names only 00667.
- The exact U.S. 14-digit DI queries returned no rows in this Canadian lookup. Reconciliation is by the named product and exact local identifier, not a shared U.S. DI or a declaration of present Canadian availability.
- Four headings in the [July 2018 Health Canada notice](https://recalls-rappels.canada.ca/en/alert-recall/sta-system-analyzers-class-2-sta-and-sta-r-evolution-system-coagulation-system) match strings in this history after normalizing case and punctuation. The fifth prints STA Satellite – Neoplastine CL in the notice and STA Satellite – Neoplastine CI in the register. It is a same-reference comparison, not an exact name match. These comparisons do not turn one notice into five events or establish that each identifier was in force on the notice date.

Thirty-one original-source pairs matched byte-for-byte. The receipt retains bounded names, identifiers and dated fields; no originals, addresses or personal fields are republished. No raw unrelated cases, current legal applicability, Canadian quantity, shipment or new public finding is admitted.

```sh
lane=lanes/d-i-neoplastine-ca-us-device-identity-20261211
python -B "$lane/replay.py" "$CAPTURE_DIRECTORY" "$lane/receipt.json"
python -B -m unittest discover -s "$lane" -v
```
