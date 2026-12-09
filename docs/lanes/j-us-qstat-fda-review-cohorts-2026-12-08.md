# FDA QStat K251404: keep evidence cohorts and comparator results separate

This supplements the [decision and receipt-date audit](j-us-qstat-k251404-receipt-date-audit-2026-12-08.md). Both documents refer to the same 510(k), not another product, catalogue record, or clearance. The agency's review and the manufacturer's summary are separate sources.

| Original and locator | Selected source observation | Boundaries |
| --- | --- | --- |
| [FDA decision summary, p. 2](https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf#page=2), indications | The added indication is for adult peripartum obstetric procedures. | Do not attribute this QStat change to QPlus, extend it to children, or apply it outside this dated U.S. decision. |
| [FDA decision summary, p. 12](https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf#page=12), ROTEM delta comparison | Seven U.S. sites; 308 obstetric patients, separately from 14 healthy non-pregnant participants used for prepared samples. | Site names, purchase, installation, import and routine use were not established. This is not a 322-patient obstetric cohort. |
| [FDA decision summary, pp. 12–13](https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf#page=12), QStat/ROTEM lysis agreement | Agency narrative reports 99% overall; the p. 13 agreement table shows 242 concordant classifications among 245 compared samples. | Sample-level agreement is not a patient's clinical outcome, a treatment recommendation, or a population-wide accuracy claim. |
| [Applicant 510(k) summary, PDF p. 10](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K251404.pdf#page=10), clinical test summary | Applicant describes 322 eligible participants at seven U.S. sites and gives 92% overall agreement for the named QStat/ROTEM lysis comparison. | Preserve 92% and 99% with their individual source and scope; applicant summary does not show the matching denominator or analysis set, so the difference is unresolved. Do not average them or select one as a general result. |
| [FDA decision summary, p. 13](https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf#page=13), separate TEG comparison | 60 samples at two sites; the agency says the limited comparison did not meet predefined acceptance criteria. | That is a comparator-specific finding, not a negative device clearance outcome. The lysis table here has 57 classifications, all in the negative row and column. It does not demonstrate agreement for positives. |
| [FDA decision summary, pp. 14–15](https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf#page=14), reference and display reader studies | The reference study used 129 healthy pregnant participants across three sites. The separate display reader study had nine clinician readers. | Neither count adds to the 308 obstetric patients; no site-level allocation is supplied. |

The FDA review does not print clinical registry IDs. Do not use a similar study title, population, or matching headcount to join the unnamed FDA sites to a named trial or promote research locations into commercial customers. This audit does not resolve the existing receipt-date discrepancy or exact cartridge UDI/catalogue hold.

**Source attribution and reuse.** U.S. Food and Drug Administration, agency decision summary, and HemoSonics, LLC, applicant summary as hosted by FDA. Checked December 8, 2026 UTC. Following [FDA's website policy](https://www.fda.gov/about-fda/about-website/website-policies), retain links and paraphrased observations; no scans, study dataset, clinical guidance, original applicant text, or directory entries are republished. The source audit adds no canonical product, site, evidence count, export or map data. The separate user-facing comparison preserves source roles and counts without treating them as a new clearance.

Two ordinary HTTPS captures of each PDF were byte-identical. A December 9, 2026 independent recapture of both FDA-hosted originals matched the pinned bytes and page-level checks, including the separate lysis tables. Replay the original bytes offline with Python and Poppler:
```sh
python -B lanes/qstat-fda-assessment-20261208/replay.py CAPTURE_DIRECTORY
```
