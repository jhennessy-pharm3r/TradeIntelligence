# C02/C04 — ordinary FDA recall event 92007, recalling-firm evidence only

Data provided by the U.S. Food and Drug Administration ([openFDA](https://open.fda.gov), [terms and public-domain/CC0 data policy](https://open.fda.gov/terms/)). The exact [FDA recall event query](https://api.fda.gov/device/recall.json?search=res_event_number%3A%2292007%22&limit=20) reported and returned **three distinct device recall records for one FDA event**. All three are ordinary equipment (same source product code) and identify the same reported recalling firm and top-level FEI, not a nested harmonized FEI. FDA's source fields separately date firm initiation and FDA posting. The 510(k) references are what FDA lists on each recall record, not independent model, variant, UDI or approval joins.

The frozen ImportDemo recall input has 43 records, three matching this event; this confirms the already held discovery set, not an independent primary publisher or three new events. Earlier exact recall evidence targets 2025, not this 2023 event. Two separate captures of the API body were byte-identical. Two captures of the one successful exact CDRH detail byte-match and corroborate only the firm/role, FEI, record, event and date labels. The public CDRH interface is the same FDA source family, not a second event. The exact next direct detail request returned 400, was not retried and is not counted as a downloaded original. Other indexed detail viewing is not byte verification. The reported CDRH row is bibliographic/select-field corroboration only; [FDA website policy](https://www.fda.gov/about-fda/about-website/website-policies) distinguishes agency site content and linking from other materials. We do not claim reuse rights for the CDRH page as a whole or any third-party submissions.

This lane identifies no physical site, product-component/material, manufacturer status, current authorization, portfolio extent, ownership, failure mode, distribution, or shipment. It discloses no raw documents, contact or address, serials, technical descriptions, or clinical information. It is not a complete recall history, coverage beyond this FDA query path, or an active recall tracker. No application or publication pins changed.

## Replay

```sh
python -B lanes/c02-fda-ordinary-recall-92007/replay.py --upstream /path/to/existing/ImportDemo --fetch-official
python -B -m unittest discover -s lanes/c02-fda-ordinary-recall-92007 -v
```

If authorized exact originals are available separately, the optional `--originals` directory contains `recall-event.json` and `199406.html`. No source body is kept by this lane. A new digest is a new vintage, not a replacement for the reported capture.
