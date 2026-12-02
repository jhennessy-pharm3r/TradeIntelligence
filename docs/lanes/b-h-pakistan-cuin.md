# B/H: bounded Pakistan same-identifier evidence

[Issue #1 lane](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330768616), branch `dot/pakistan-cuin-identity-receipt`. Source-only follow-on to the separate [DRAP role receipt](b-c-h-j-pakistan-drap-roles.md). No application, source release, shared pin, workflow, staging or deployment change.

| Exact source and locator | Bounded observation | Date semantics |
| --- | --- | --- |
| Securities and Exchange Commission of Pakistan (SECP), [List of Companies by Auditors 2/2 PDF](https://www.secp.gov.pk/document/list-of-companies-by-auditors-file-2-of-2/?wpdmdl=40505#page=38), physical p. 38, CUIN row; field header p. 1 | **63262**, **MARTIN DOW MARKER SPECIALITIES (PRIVATE) LIMITED**. The separate neighboring **MARTIN DOW MARKER LIMITED** (437) and **MARTIN DOW MARKERS LIMITED** (3558) fail the identifier match. | **2019-04-30** belongs to the row's auditor-appointment field. It is not a naming, acquisition, incorporation, as-of ownership or legal-status date. The [archive item](https://www.secp.gov.pk/document/list-of-companies-by-auditors-file-2-of-2/) is a historical auditor list, not a current company extract. |
| [Martin Dow Specialities About page](https://www.martindowspecialities.com/about-us), legal information block | **0063262**, **Martin Dow Specialities (Private) Limited**. | **2007-10-29** is the company's self-reported incorporation date, not a verified name-effective date or proof of the name used in 2007. |
| SECP [Companies Regulations compilation, Form 4](https://www.secp.gov.pk/wp-content/uploads/2026/04/Companies-Regulations-2024-updated-upto-25.07.2025-Reviewed-14042026.pdf#page=129), physical p. 129, field 1.1 | Seven boxes under the CUIN label, reproduced via a small local grayscale crop. Preserve both strings as printed; left-pad **only the checked numeric archive value** to compare it with the seven-character self-reported string. | Format support only. No generalized identity inference, nor proof of legal name or current status. |

This is a **same-identifier lead for the two named sources**, not a certified legal name-change chain. The 2025 DRAP rows report a separate establishment key and do not provide this CUIN. Do not equate the DRAP role record with either CUIN observation, infer control at either 2025 meeting, treat the parties as outside the Stago group, or admit an external trading partner.

## Keep historical context distinct

- The Competition Commission of Pakistan's [Annual Report 2017, chapter 6](https://cc.gov.pk/assets/images/Downloads/annual_report/annual_report_2017.pdf#page=47), physical p. 47 (chapter header p. 46), lists two separate share-acquisition entries under Martin Dow Limited: **Merck Specialities (Private) Limited** (item 24) and **Merck (Private) Limited** (item 25). 2017 is the report label, not a verified publication, transaction or closing date. Neither listed item supplies a CUIN, so no continuity or crosswalk to the SECP or DRAP records is asserted.
- The group's [Our Journey timeline](https://www.martindow.com/about-us/) marks **2021** as the year of an identity launch for Martin Dow Specialities Ltd. This is a company-reported milestone, not a certificate, legal-rename effective date, or dated ownership proof. A separate historic regulator extract/change certificate and date-covering legal ownership evidence would be needed to close those gaps.

## Provenance and replay

[Receipt](../../lanes/b-h-pakistan-cuin/receipt.json) contains five first-party source references (three PDF, two HTML), exact fingerprints and file sizes, and an allowlisted fact projection. Retrieved **2026-12-02 UTC**. Both acquisitions of each PDF were byte-identical. The two captures of each HTML page had the same length and differed only in the 40-character value of the exactly identified hidden `XID` input. Both raw SHA-256 values are recorded, never the values of that field. Offline replay accepts only exact pinned raw captures. Online replay can report a separate **content-equivalent variant** if exactly one such input has the reviewed structure and the whole content after replacing only those 40 characters matches the independently pinned digest. A changed page, changed input structure, a second such field, or any PDF byte change fails rather than weakening source checks.

```sh
python -B lanes/b-h-pakistan-cuin/replay.py --fetch
python -B lanes/b-h-pakistan-cuin/replay.py --originals /path/to/the/five/exact/captures
python -B -m unittest discover -s lanes/b-h-pakistan-cuin -v
node --test tests/pakistan-cuin-receipt.test.mjs
```

Python 3 and Poppler `pdftotext`/`pdftoppm` suffice for CPU-only replay. No original raw files, images, contacts, tax data, auditors' names, addresses, or commercial claims are republished; no general display right is asserted. **Result:** one bounded identifier comparison and zero legal-rename, affiliation, present-status or partner claims. No inference about commercial roles, activities or ownership; beyond these source rows remains unassessed.
