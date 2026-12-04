# J/I: one Australian TGA public ARTG summary

[Master issue claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7341779710) · [receipt](../../lanes/j-i-au-artg-436771/receipt.json) · source-only.

The [TGA record](https://www.tga.gov.au/resources/artg/436771) indexes **ARTG 436771**. Its publicly linked *Public Summary* (original TGA EBS URL pinned in the receipt), physical page 1, names **Diagnostica Stago Pty Ltd** under **Sponsor** and **Tcoag Ireland Ltd** in the **Manufacturers** name column. It labels the entry **Instrument/analyser IVDs**, not an exact model or item. The separate **ARTG Start Date** and **Products table Effective Date** both display **23 January 2024**. The latter is the value in the specified table, not a second dated action or a claim about current status. The footer's report-production day as displayed is **2 December 2026 (AEDT)**, not either registry date. TGA's indexed [ARTG dates explanation](https://www.tga.gov.au/products/regulations-all-products/about-australian-register-therapeutic-goods-artg/searching-australian-register-therapeutic-goods-artg) is context only; it distinguishes the date an entry was added from a change's effective date. The public HTML record and reference both returned HTTP 503 in direct retrieval and are not original-byte evidence.

Two ordinary PDF requests on 2026-12-02 UTC returned HTTP 200. Generation time differs in the report footers; captures differ in size/hash (851,116 and 851,114 bytes) but the allowlisted projection is identical. Exact **413010** is a separately obtained same-caption PDF negative control, not a second admitted record; a matching caption or sponsor never decides an identity. The hashes, byte lengths and URLs pin all three originals, no repin on new generations. One selected registry entry, no broader coverage or count of products.

Credit Commonwealth of Australia, Therapeutic Goods Administration. The [TGA copyright notice](https://www.tga.gov.au/about-us/using-our-website/copyright) is not an open redistribution licence; this receipt records minimal factual identifiers, names, dates and audit metadata only. It does not ship original documents, reproductions, government marks, contact, addresses, content about use or requirements, methods or product details; no commercial rights claim or endorsement. Separate rights review before any broader use. No current approval, legal advice, status, site/FEI, ownership, partner, REF/DI or trade inference; no other-market join. No application, canonical, STATUS, workflow, demo candidate, Pages or upstream changes.

## Replay

Save the three pinned originals in a private directory using the receipt's paths. The PDF service generates responses on request, so newly retrieved bytes may not match the two historical captures; do not silently replace pins. Poppler and Python suffice for offline replay:

    lane=lanes/j-i-au-artg-436771
    python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
    ARTG_436771_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v

Checks cover the same-caption official negative, sponsor/manufacturer boundaries and names, exact independent date fields, production footer, minimized projection and wrong/fresh bytes.
