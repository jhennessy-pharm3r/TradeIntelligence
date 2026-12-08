# FDA QStat K251404: decision scope and receipt-date discrepancy

Checked 2026-12-08 UTC. The existing [direct-application receipt](../audits/stago-direct-application-original-receipt-2026-12-04.json) already matches archive record 80433. This check adds page-level evidence and a date discrepancy, not a new application, device listing, UDI, commercial attribution or record count.

| Source | Exact location | What it establishes |
| --- | --- | --- |
| [FDA 510(k) index](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K251404) | K251404, Date Received and Decision Date | Index receipt date May 6, 2025; substantial-equivalence decision August 25, 2025; applicant HemoSonics, LLC, product code QFR. |
| [openFDA 510(k) result](https://api.fda.gov/device/510k.json?search=k_number:K251404&limit=1) | results[0].date_received and .decision_date | May 6 and August 25, 2025, respectively. Repeats the FDA structured record; it is not independent corroboration of the actual receipt date. |
| [FDA decision letter](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K251404.pdf#page=1) | PDF page 1, letter date and submission block | Decision letter dated August 25, 2025. The submission block marks May 6 as its dated field and July 24 as its received field. |
| [Indications and sponsor summary](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K251404.pdf#page=4) | PDF pages 4–5, 7–8 | The U.S. filing extends the prior QStat clearance to peripartum obstetric patients. The sponsor identifies K240045 as predicate, describes the original K213917 clearance and lists the HS-002 analyzer in the product comparison. |

Keep the structured receipt date and the letter's received date as separate source fields; resolved receipt date remains unknown. The decision date is consistent. K240045 and K213917 are distinct filings, not extra catalogue products. HS-002 is an analyzer model, not a QStat cartridge identifier or a bridge to the [Japanese PMDA record](j-jp-quantra-pmda-qstat-notification-2026-12-08.md). This check does not establish a current listing, exact U.S. catalogue or UDI join, shipment, site installation or equivalence of national indications. K251404 retains its held exact-product mapping.

Two ordinary HTTPS GETs per source on the check date returned matching bytes for each source, with no redirects or retries:

| Format | Bytes | SHA-256 |
| --- | ---: | --- |
| FDA index HTML | 38,722 | `5ed8b78e33335b2d75c9e2d0f1589736c60c174b1b1d53e250b80b291df7cdb6` |
| FDA 10-page PDF | 2,645,106 | `56e40d89dfed04fe8c479a2a343a0db7e8d664cef724603c993217866e3c8358` |
| openFDA single-record JSON response | 1,791 | `b05fe504bc91acb89dfae5e89245522618ccf40c98de008cbc44cee7608fc116` |

Only factual source fields and attribution are retained here; original bytes are not redistributed.
