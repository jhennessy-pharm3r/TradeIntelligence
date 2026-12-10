# EUDAMED: comparison coverage, not a portfolio count

Scope: three exact EUDAMED manufacturer IDs in the Commission extract refreshed December 9, 2026. The original file is pinned in the existing identity receipt. The four reviewed Product 360 comparison families are linked in public demo #649. The original extract and the non-displayed candidate rows are not republished.

| Manufacturer as filed | Extract rows | Primary IDs in the extract | Rows shown in comparisons | Primary IDs shown | Extract rows not displayed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Diagnostica Stago | 220 | 220 | 22 | 22 | 198 |
| Tcoag ireland ltd | 69 | 61 | 23 | 15 | 46 |
| Hemosonics LLC | 5 | 5 | 5 | 5 | 0 |
| Total across the three manufacturer IDs | 294 | 286 | 50 | 42 | 244 |

Count a source record by manufacturer ID, primary ID, basic identifier and version. Count a primary ID once per manufacturer. The eight paired Tcoag identifiers explain the difference between the 50 shown rows and 42 shown identifiers. An extract row not displayed is a candidate for review, not evidence of exclusion by a regulator, a commercial product, or non-availability. Showing all five HemoSonics rows does not mean the file covers the full manufacturer portfolio. Neither the 50 supporting records nor the 244 candidates are added to the app’s 122 published findings or downloads.

The row reconciliation compares exact identifiers and references, not similar trade names, and keeps all audit files apart from published canonical data. Run `python lanes/d-i-eudamed-comparison-coverage-20261210/replay.py <pinned-EUDAMED.csv.gz>` to check the full original against the four existing narrow receipts.
