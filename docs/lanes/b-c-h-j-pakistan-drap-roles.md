# B/C/H/J: exact representative Pakistan DRAP role rows

[Lane claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330606158), branch `dot/pakistan-drap-role-receipt`; follows the [public-original access receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7330492974). This source-only receipt does not modify the app, source-release pins or deployment.

| Original DRAP Medical Device Board minutes | Meeting date | Agenda/table header on PDF page | Reviewed physical page and printed row |
| --- | --- | --- | --- |
| [92nd meeting](https://www.dra.gov.pk/wp-content/uploads/2025/08/document.pdf#page=6) | 2025-06-30 | III(a), p. 4 | p. 6, row 6 |
| [93rd meeting](https://www.dra.gov.pk/wp-content/uploads/2025/08/document-2.pdf#page=27) | 2025-07-16 | III, p. 18 | p. 27, rows 20 and 21 |

The June source controls occur in one printed row before row 7; they do not make two decisions. The July controls are in two separate row intervals, not one shared row. The preceding partial continuation on July p. 27 and the next June row are not part of this projection. The issue's four model controls were checked only as scope anchors; none are included as product identifiers, and the receipt counts **three role-table observations**, not regulator decisions or unique entities.

The importer column reports **M/s Martin Dow Specialties (Pvt) Limited**, with locator **ELI-00160**. The separately labeled legal manufacturer is **Diagnostic Stago S.A.S.** The manufacturing-site label is **DIAGNOSTICA STAGO S.A.S.**, and that block prints **Taverny**. The visible country field belongs to the legal-manufacturer block; the site block does not separately label a country, so the site country is null. Pakistan is the regulator jurisdiction, not a site country. No street address is projected. Source-specific spelling, case and role remain distinct instead of inferring a canonical legal entity or facility match.

## Name and affiliation remain unresolved

A separate [DRAP establishment listing, indexed p. 7, row 160](https://www.dra.gov.pk/wp-content/uploads/2025/07/List-of-Establishment-License-under-MDR-2017-Import-1.pdf#page=7) displays **Martin Dow Marker Specialities (Pvt) Ltd.** with the same locator. It is a separate indexed name-variant lead, not an admitted entity join, verified name change, license claim, or third original in this receipt. The [Martin Dow public group listing](https://www.martindow.com.pk/group-companies) uses **Martin Dow Specialities (Pvt.) Ltd.**; that separate corporate statement does not establish the exact filed entity's legal parent or date-continuous affiliation. The Stago legal-manufacturer/site spelling difference is also unresolved, not a corporate-identity assertion. **No verified external trading partner is added.** These dated roles do not establish current status, legal ownership, contracts, permit or product validity, issuance, a customs importer of record, actual movement, or shipments.

## Original provenance and replay

The [role-only receipt](../../lanes/b-c-h-j-drap-role/receipt.json) records 2 exact official URLs and byte pins, retrieved **2026-12-02 UTC**, matching the earlier access receipt. Both originals are required: the June PDF is 3,331,352 bytes (227 pages), SHA-256 `d82099caf4dc51e3256d131f6b25afa0b2fb0c17383104ddc700582a30b85738`; July is 3,195,888 bytes (209 pages), SHA-256 `de1b5c121be1f0832876d61d78913d9790f265671f30465058857fc9de72162b`. Only factual role/name, date and locator fields are reused. Neither raw file nor document text, screenshots, contact/household details, fees, composition, product details or other fields are republished; no broader display rights asserted.

Poppler's bounding-box extract separates the original table rows, columns and normal-sized glyphs from the rotated watermark/text overlay; the July labels were also checked visually in local cropped page renders. The parser requires the agenda heading, continuous matching PDF footer/site scope, exact role cells and printed row boundaries. Changed or ambiguous captures require review, not a fallback to legacy page text or a name match.

```sh
python -B lanes/b-c-h-j-drap-role/replay.py
python -B lanes/b-c-h-j-drap-role/replay.py --originals /path/to/folder-with-DRAP-92.pdf-and-DRAP-93.pdf
python -B -m unittest discover -s lanes/b-c-h-j-drap-role -v
node --test tests/drap-role-receipt.test.mjs
```

Python 3 and Poppler `pdftotext` are sufficient for local CPU-only replay. Online acquisition additionally uses curl and public original availability; the publisher URLs are mutable. No active license/approval, broader Pakistan coverage, or present role was evaluated. Any app integration or dated entity/parent resolution is a separate review.
