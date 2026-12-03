# C02 — Historical TCOAG UK Companies House identity

**Source-only.** [Companies House company 04524238](https://find-and-update.company-information.service.gov.uk/company/04524238) shows **TCOAG UK LIMITED** with the prior name **TRINITY BIOTECH (UK SALES) LIMITED**. The prior-name period is **2002-09-02 to 2010-06-09**. The same overview independently reports **incorporated 2002-09-02** and **dissolved 2013-12-24**. The exact [filing-history index](https://find-and-update.company-information.service.gov.uk/company/04524238/filing-history) confirms:

| Source display | Date | Treatment |
| --- | --- | --- |
| RESOLUTIONS / RES15 description | 2010-05-04 | Name-change resolution date described by the index, not the later filing/name boundary |
| RESOLUTIONS and CONNOT index rows | 2010-06-09 | Registry filing dates; the overview also ends the previous-name period here |
| GAZ1(A) | 2013-09-10 | First indexed Gazette notice for voluntary strike-off, not dissolution |
| GAZ2(A) | 2013-12-24 | Final indexed Gazette notice, also the overview's dissolution date |

This is **not** [Companies House 05335357](https://find-and-update.company-information.service.gov.uk/company/05335357), DIAGNOSTICA STAGO UK LTD, the exact and separate identity already covered by the [earlier UK evidence](uk-stago-company-register-receipt.md) and [reader](uk-stago-company-register-reader.md) (#96 and #101). Same industry, historical names or locations do not justify an identity/address join. The new packet does not republish the peer's prior observations. No street, postcode, registered address, contact, officer/person data, actual activity, site, FEI, ownership/supplier relationship, or shipments are projected. No runtime or canonical records admitted.

## Seller-reported transaction chronology, separate from registry identity

The SEC is publisher/host and Trinity Biotech plc is the filer and speaker. The following dates are scoped to the relevant passages and are not separate acquisitions, official registry dates or an authenticated UK legal closing or share-transfer date:

| Exact issuer filing | What its reported date refers to |
| --- | --- |
| [May 5 press release in Form 6-K](https://www.sec.gov/Archives/edgar/data/888721/000095012310045235/c00481e6vk.htm), first release and opening paragraph | **2010-05-05** is the date on the announcement that the sale had closed. The sentence does not date the legal closing. |
| [July 29 results release in Form 6-K](https://www.sec.gov/Archives/edgar/data/888721/000095012310070156/c03995e6vk.htm), Quarter 2 Results revenue paragraphs 1 and 4 | The **2010-07-29** release reports **2010-04-30** as the effective date of the product-line divestiture in its revenue explanation, including the end-of-first-month comparison. It does not give a dated UK stock-transfer instrument or an exact acquiring legal entity or registration number. |
| [FY 2010 Form 20-F](https://www.sec.gov/Archives/edgar/data/888721/000095012311035540/c15519e20vf.htm), financial statements Note 9(b) | **2010-04-30** describes the transfer of a tax-accounting item following purchases. The note includes the former UK company name, but it does not establish the date of a UK legal closing or an ID-level join. No tax values are projected. |

The [already documented SEC exhibit](https://www.sec.gov/Archives/edgar/data/888721/000095012311035540/c15519exv10wc.htm), clause **15.7(c)**, allows Stago to nominate wholly owned affiliates for the share- and/or asset-purchaser roles subject to timely notice and a confirmation that it remains jointly and severally liable with those purchasers. This conditional role language is a link-only reference checked in the official rendered source; no new agreement or attachment download belongs to this packet. No actual nominee, completed notice or verified exact buyer is established. The [earlier corporate transition receipt](../../lanes/h-b-trinity-transition/receipt.json) already records the May announcement and different period-level issuer phrasing. Do not re-count those observations or promote this use-specific April date to the existing canonical acquisition finding.

## Originals and reuse

Six exact HTML endpoints in each of two ordinary HTTPS passes, all HTTP 200 (**12 requests, six byte-identical pairs**) on **2026-12-03 UTC**. The new [receipt](../../lanes/c02-tcoag-uk-historical-register/receipt.json) pins returned bytes, SHA-256 and field/row/paragraph locators for this capture vintage, not the bytes of a previous retrieval. No previous SEC digest is superseded by these separate response pins. No indexed PDF, transaction exhibit, officer/charges list or raw body is included. Only administrative fields and narrow, paraphrased seller chronology are retained; not whole records or issuer collateral. Attribute [Companies House copyright and reuse guidance](https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright) and [SEC EDGAR permissions guidance](https://www.sec.gov/about/webmaster-frequently-asked-questions), distinguishing public registry facts from filed third-party materials.

```sh
lane=lanes/c02-tcoag-uk-historical-register
python -B "$lane/replay_tcoag_uk.py" "$CAPTURE_A"
python -B "$lane/replay_tcoag_uk.py" "$CAPTURE_B"
TCOAG_UK_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

Both actual original-directory replays and all six tests passed. Reuse this packet only after independent exact-source review; never infer a physical site, operating role, exact buyer, date of legal share transfer, legal relationship to 05335357, or succession.
