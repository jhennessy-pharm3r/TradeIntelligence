# D/I: Canada-hosted Stago catalogue REF 87509

[Master tracker claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7340768802) · [source-only receipt](../../lanes/d-i-ca-catalogue-module/receipt.json).

Stago's Canada-hosted English PDF titled **Catalog** on the cover prints **87509 — Instrument Transfer Module** on one checked **To order** line at *physical PDF page 8*. The name and complete identifier were also verified visually on the selected row only. The frozen ImportDemo candidate calls this file `ca-2025`; embedded file creation is 2025-02-14. Neither is a verified printed edition date, document publication date, market scope or product activity date. The receipt pins the original URL, exact byte length, SHA-256 and physical locator. Two ordinary public retrievals on 2026-12-02 UTC were HTTP 200 and byte-identical (14,283,619 bytes).

Compared against the 564 candidate rows of frozen ImportDemo catalogue history and the existing canonical 57 catalogue observations / 30 distinct REF strings. There are already U.S.-hosted 2024 and North America 2025 source observations for this REF. This is **one new exact source/REF observation**, not a new REF or model match to either entry. The whole history was not reviewed. **Page-count discrepancy:** the frozen comparator's `source_pages` says 29 for this same original hash, while Poppler reports 55 physical pages in both captures. The reason was not established. The original physical locator is independently verified; the discrepancy is not silently converted into missing pages, coverage or a second edition.

Selected bibliographic facts and the short line identity only, attributed to Stago. No rights asserted for the whole catalogue, marketing text or illustrations; no originals, crops, product features, compositions, quantities, materials, setup or methods redistributed. No claim of availability, device approval, model/software compatibility, company or site relationships, trade or shipment. Source-only; no app or canonical additions, workflow, staging, live deployment or upstream updates.

## Replay

Save the PDF privately as `ca-2025.pdf` (URL in the receipt), then run with exact Git objects and Poppler:

    git show d618bf755530950490c2c85b0cf395c765d1228a:public/data/release.json > "$ADMITTED"
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/regulated/stago_catalogue_history.json > "$COMPARATOR"
    lane=lanes/d-i-ca-catalogue-module
    python -B "$lane/replay.py" --pdf "$PDF" --upstream "$IMPORTDEMO" --admitted "$ADMITTED" | cmp - "$lane/receipt.json"
    CA_MODULE_ORIGINAL="$PDF" CA_MODULE_COMPARATOR="$COMPARATOR" CA_MODULE_ADMITTED="$ADMITTED" python -B -m unittest discover -s "$lane" -v

Verification rejects different source bytes, wrong comparators, invalid name/REF pairs or order-table positioning, duplicates, and any previously admitted original. Only the cover and one selected item page are examined.
