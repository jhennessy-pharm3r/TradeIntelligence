# H/B: Trinity–Stago historical transition services

[Master issue scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333884682) · `dot/trinity-stago-transitional-services-receipt` · source-only, no app or staged/public release change.

Trinity Biotech plc’s FY2011 and FY2012 Forms 20-F report that the Trinity Group provided transitional services to **Diagnostica Stago** under an agreement it reported entering in April 2010. That is one historical issuer-reported direction of service, not two agreements, a confirmed effective or termination date, or a current supplier relationship. The EDGAR indexes date the filings separately: April 6, 2012 for the FY2011 report and April 5, 2013 for FY2012. Exact locators and SHA-256 are in the [receipt](../../lanes/h-b-trinity-transition/receipt.json).

The divestiture is separate, and already has a scoped canonical seller-report finding. The later reports date it to April 2010 and use **Diagnostica Stago SAS** in a divestiture caption. The earlier FY2010 20-F describes the sale as May 2010; the contemporaneous Form 6-K carries a May 5 announcement of completed disposal. This does not resolve the legal closing date, does not re-date the canonical finding, and does not change the April **reported TSA entry month** in the later reports. The March 10 purchase-and-sale execution version identifies **Stago International S.A.S.** in its preamble and references a **draft** TSA in section 5.8(a); it is not an executed TSA proof. These legal labels are different as printed; none is normalized into the service-role recipient. No other assets, shares or company-wide acquisition inferred.

The corporate/relationship portions of the 20-Fs and the purchase agreement offer transaction and governance context, but no positive identification of both exact legal parties to the signed TSA, their effective/termination dates or their separately controlled status for that arrangement in April 2010. Do not infer independence from omitted names or an asset sale. Nothing enters Trading Partners. A contemporaneous executed TSA and affirmative date-matched evidence for exact entities would be the next admission gate. No external contact, financial/contract terms, product, techniques, materials, site, compliance, import or shipment projection.

Seven public EDGAR pages fetched twice (14 HTTP 200 captures, seven matched digest pairs; five substantive issuer forms/exhibits and two index pages). Two role disclosures reconcile to one observed role; three separate documents supply transaction context; the remaining two are date indexes. No runtime sources, findings or partner rows added. Under [SEC public filing reuse guidance](https://www.sec.gov/about/webmaster-frequently-asked-questions), retain only attributed nonpersonal facts/locators, not full source content or attachments.

Replay with Python 3.10+ using the exact URLs and local filenames in the receipt; never commit originals:

    python -B lanes/h-b-trinity-transition/replay.py "$RAW_DIR" | cmp - lanes/h-b-trinity-transition/receipt.json
    TRINITY_SEC_ORIGINALS="$RAW_DIR" python -B -m unittest discover -s lanes/h-b-trinity-transition -v

The six-test suite run on each original set covers source pins, filing date vs period, legal-label and chronology controls, role-direction rejection, draft/contract distinction, and firm partner hold. Independent review next. No changes to the canonical release, workflows, stages or upstream.
