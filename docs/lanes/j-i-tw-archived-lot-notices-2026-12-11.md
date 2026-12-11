# Two older Taiwan lot notices: matched source evidence, separate local quantities

## 2017 Asserachrom VWF:CB, REF 00239 / lot 114710(RE)

The [Taiwan FDA notice 23666](https://www.fda.gov.tw/tc/siteListContent.aspx?id=23666&sid=4275) already reports two affected boxes. The [German regulator-hosted manufacturer letter RC-17-0001, PDF p. 1](https://www.bfarm.de/SharedDocs/Kundeninfos/EN/08/2017/04115_17_kundeninfo_EN.pdf?__blob=publicationFile#page=1) names the same REF and lot. The cover is a template, leaving the city and exact date unfilled. The host alone does not show German distribution.

[Colombia INVIMA RDR1705-6, p. 1](https://www.invima.gov.co/alertas-sanitarias/11553/pdf#page=1), notified May 5, 2017, independently names the same REF and lot, cites registration INVIMA 2012RD-0002300, and lists ANNAR DIAGNOSTICA IMPORT S.A.S. as importer in that notice. The [consolidated INVIMA index, p. 6](https://www.invima.gov.co/legacy-files/dispositivos_reactivos_diagnostico_in_vitro/ALERTAS-INTERNACIONALES-2017-ACTUALIZADO-A-13-DE-MAYO-DE-2019.pdf#page=6) marks that alert closed in its May 13, 2019 update. This is the alert’s status, not the registration’s current status. Neither source shows a shipment, quantity or current importer role in Colombia. The later Taiwan device identifier is not printed in these 2017 sources.

## 2025 D-Di Plus, REF 00662 / DI 03607450006629

The [German regulator-hosted manufacturer letter RC-25-0036, PDF p. 1](https://www.bfarm.de/SharedDocs/Kundeninfos/EN/08/2025/42894-25_kundeninfo_en.pdf?__blob=publicationFile#page=1), dated September 5, 2025, prints the two exact lots 271330 and 271410 with the same DI and REF. This corroborates the identifiers, not the 373 affected units reported solely in [Taiwan FDA notice 49657](https://www.fda.gov.tw/TC/siteListContent.aspx?id=49657&sid=4275). Keep this older pair separate from 2026 notice 50785.

Four source originals were captured twice on December 11, 2026 UTC, with exact matched byte pins in the receipt. The French ANSM archive returned a maintenance HTML page rather than the PDF in this capture; no new French original is admitted. The two local Taiwan totals apply separately to the identified notices, in different units, and are not added or attributed to other countries. No current authorization, material composition, customs importer-of-record, shipment, data count, source media or runtime change.

Replay from the repository root with `python -B lanes/j-i-tw-archived-lot-notices-20261211/replay.py CAPTURES lanes/tw-fps-vwf-import-notices-20261208/receipt.json lanes/tw-ddi-plus-import-notices-20261208/receipt.json --expect lanes/j-i-tw-archived-lot-notices-20261211/receipt.json`. Capture names: `de2017-a.pdf`, `co2017-a.pdf`, `co2019-a.pdf`, `de2025-a.pdf`, and corresponding `-b` versions.
