# J/F: Canadian equipment licence evidence is not interchangeable

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7353138099) · [source receipt](../../lanes/j-f-ca-licence-record-scope/receipt.json). No existing exact rule duplicated: the [previous Canada reader](d-j-i-canada-instruments-reader.md) presents device rows under MDALL, not an establishment-licence evidence distinction. This draft is a source-only, non-executable-in-app reference and tested offline model for ordinary nonhazardous equipment. No company or actual product lookup, rule applicability, legal advice, status answer or procedure.

| Record kind | What this record is | What it is not |
| --- | --- | --- |
| Medical device licence listing (MDALL) | A Health Canada product-level listing. Its active and archived search surfaces are separate. [Medical Devices Regulations, s. 26](https://laws-lois.justice.gc.ca/eng/regulations/SOR-98-282/page-2.html#s-26) identifies the device as the object of the licence it describes. [Health Canada overview](https://www.canada.ca/en/health-canada/services/drugs-health-products/medical-devices/licences/overview.html). | Not the establishment licence or an inference about current status from a historical row, identifier, absence, or incomplete query. |
| Medical device establishment licence listing (MDEL) | A Health Canada establishment-level listing. The legal provision names a licence of a different grain. [Medical Devices Regulations, s. 44](https://laws-lois.justice.gc.ca/eng/regulations/SOR-98-282/section-44.html#s-44) · [Health Canada listing introduction](https://health-products.canada.ca/mdel-leim/?wbdisable=false). | Not a product list, product approval, confirmed premises/activity, or a substitute for the device record. |

Justice Laws labels both captured provisions **current to 2026-11-12**, **last amended 2026-10-01**, and page modified **2026-11-26**. The MDALL overview shows page date **2009-02-05**; the MDEL listing marks **2021-03-30** in structured page metadata. These are different date kinds; **2026-12-02 UTC** is the capture date. None establishes an individual provision’s effective interval, a licence’s validity interval, evergreen guidance, or a legal conclusion. Exceptions, special pathways, required actions and applicability are deliberately not modeled.

The model classifies only a hypothetical record’s relationship to an expressly labeled evidence question. Different grains or a mismatched identity are scope conflicts. Missing inputs, invalid dates, a capture/modification date substituted for an observation, or different record/question days remain insufficient. Archived evidence is historical only when explicitly observed on the exact requested day; a later filing or observation cannot be used to reconstruct what was known earlier. Earlier observations do not carry forward. Matching type, exact hypothetical identity and explicit same-day evidence yield only “same-type evidence,” never compliance or active status. No company data, prerequisite inferred, extra rule authority, or live screen.

Six public official originals returned HTTP 200. The [Reproduction of Federal Law Order](https://laws-lois.justice.gc.ca/eng/regulations/SI-97-5/page-1.html) distinguishes accurate nonofficial reproduction, while [Canada.ca terms](https://www.canada.ca/en/transparency/terms.html) distinguish third-party and commercial/non-commercial rights. The project publishes narrow original factual paraphrases and links only, not government page text, images, raw bytes or third-party content. The exact originals remain private review inputs; no redistribution or standalone legal text. A new source version must be reviewed and byte-pinned separately.

```sh
lane=lanes/j-f-ca-licence-record-scope
python -B "$lane/replay.py" "$ORIGINALS"
CA_LICENCE_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

No build, dependency, app, canonical claims, export, workflow, Pages or deployment changes. Independent review required before considering an in-app reference.
