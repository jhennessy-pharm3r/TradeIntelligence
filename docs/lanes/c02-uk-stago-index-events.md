# C02 — DIAGNOSTICA STAGO UK LTD filing-index dates

**Source-only.** The [Companies House filing index, page 1](https://find-and-update.company-information.service.gov.uk/company/05335357/filing-history?page=1) supplies three selected administrative filing rows for **DIAGNOSTICA STAGO UK LTD, 05335357**. This date evidence is distinct from the [original UK incorporation receipt](uk-stago-company-register-receipt.md), which had only the NEWINC event and overview data. It is not about dissolved historical [TCOAG UK LIMITED, 04524238](c02-tcoag-uk-historical-register.md).

| Form and bounded index fact | Date the index displays for filing | Distinct date in the index description | Index locator |
| --- | --- | --- | --- |
| CS01, confirmation-statement date | 2026-08-28 | 2026-01-17 | `table#fhTable`, 1-based data row 1 |
| CS01, confirmation-statement date | 2026-01-23 | 2026-01-18 | `table#fhTable`, 1-based data row 7 |
| SH01, share-allotment date | 2022-01-25 | 2021-12-20 | `table#fhTable`, 1-based data row 18 |

The two CS01 entries describe distinct January dates and are both present at capture; neither identifies what changed, whether one corrected or superseded the other, or whether equity or ownership moved. The SH01 title supplies only the date that its index description attributes to the allotment. None dates current ownership, identifies any shareholders, establishes operations, or verifies an operational location, a trade relationship or shipment. No statement content, financial amounts, individuals, addresses, raw pages, filing links or supporting documents are admitted. Twenty-two other rows are outside this selected page-one cohort; no complete filing history is claimed.

## Official source, rights and replay

Source: **Companies House**, selected factual first-page index metadata; two normal HTTP 200 captures on **2026-12-04 UTC**, one byte-identical pair. The [receipt](../../lanes/c02-uk-stago-index-events/receipt.json) pins capture date, size, SHA-256 and row locator. No original HTML, document image or text is included in Git. No underlying form PDFs were fetched.

[Companies House reuse guidance §§2.1–3](https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright) distinguishes Companies House-produced information under the Open Government Licence 3.0 from material supplied to the register that can involve third-party rights. Credit Companies House and retain only short factual index dates, form codes and legal identity. No copyright claim or permission is inferred for third-party forms/text or insignia. No runtime, export, canonical records or release files changed.

```sh
lane=lanes/c02-uk-stago-index-events
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
UK_INDEX_EVENT_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```
