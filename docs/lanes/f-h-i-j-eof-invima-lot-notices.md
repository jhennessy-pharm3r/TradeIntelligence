# F/H/I/J — separate EOF and INVIMA notices sharing a printed lot

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331625228) · branch `dot/eof-invima-lot-notices-receipt` · main `55ab3ebf2f1917a836d09067c775426f9a13c488`. Source-only; no release claims, runtime sources, metrics, app, pins, staging or deployment edit.

## Exact and distinct notices

| Official source | Action and independently checked source dates | Label and exact identifiers |
| --- | --- | --- |
| Greek EOF public posting and [original decision PDF, p. 1](https://www.eof.gr/wp-content/uploads/2026/07/%CE%91%CE%9D%CE%91%CE%9A%CE%9B%CE%97%CE%A3%CE%97-%CE%99%CE%A0-STAGO-89087.pdf#page=1) | Recall decision **89087**, decision header dated **17 July 2026**. The exact linked official posting shows **20 July 2026** separately; posting metadata is `2026-07-20T10:39:33+03:00`. | **Kits STA- C.K. Prest**, as printed in the Greek PDF subject; lot **272955**. No Greek product REF admitted. |
| [INVIMA public alert](https://www.invima.gov.co/alertas-sanitarias/sta-ck-prest-5) and [its exact PDF, p. 1](https://www.invima.gov.co/alertas-sanitarias/9999/pdf#page=1) | Colombian health alert **254-2026**. The direct web page's publication label is **20-08-2026** and the PDF issue line is separately **20 August 2026**. These matching dates are distinct source fields, not an inferred effective date or recall decision. | **STA® - C.K. PREST® 5**, lot **272955**; REF **00597**, including leading zero, only from the Colombian PDF's explicit REF/code field. |

The Greek decision lists **MAGIRAS DIAGNOSTICS S.A.** in its Greek-market distribution label; this is the exact source-reported role, not a dated relationship, parent or verified Trading Partner. The Colombian notice attributes to the named importers, **ANNAR DIAGNOSTICA IMPORT S.A.S** and **DISTRIQUIMICOS ALDIR S.A.S**, a statement that the affected product had not been marketed in Colombia. The note begins at the bottom of PDF p. 1, continues at the top of p. 2, and is separately present on the official web page. This is an importer-attributed statement, not independent verification of market absence, import activity or movement. No regulator directions, technical/clinical descriptions, product materials or specifications, addresses or person/contact fields are projected.

These source documents print the same literal lot **272955** and related but not identical display labels. Preserve two jurisdiction/action-grain observations; do not infer one worldwide event, a common REF or exact variant, legal identity, ownership/affiliation, a clinical conclusion, current scope/effectiveness of either notice, commercial role outside these records, trade or shipment.

## Original bytes and narrowly verified rendering variation

[Receipt](../../lanes/f-h-i-j-eof-invima-lots/receipt.json) records capture times (2026-12-02 UTC), exact sizes and SHA-256 for source-only use. The EOF official HTML directly links the exact Greek decision; the INVIMA direct page directly links `/alertas-sanitarias/9999/pdf`. The source dates come from these original pinned fields rather than a crawler date.

| Original | Bytes | SHA-256 |
| --- | ---: | --- |
| EOF PDF | 401,842 | `4ab80aadee2a49f29dee4a956a1d1834f436763e93ae0e65342404486eacf001` |
| EOF posting | 143,318 | `664223a7316304f0796e01d0a1169c82104ff219496f781dd5aabb5bbcf261e7` |
| INVIMA PDF | 1,140,015 | `aa9baf96f47e5617405554b3ae8f76ed684e80e60e1635a244413d2136d36b70` |
| INVIMA alert HTML, first capture | 116,404 | `c03a7b8acb874234a785f51f4cdd2d874530a686fc970f5aa86c3b31b8d1af88` |
| INVIMA alert HTML, independent repeat | 116,365 | `796e4ff68420d2a5409acbb0aba30e4008da454759bf9b1d1869037b9dbadac0` |

Two acquisitions of both PDFs and EOF HTML were byte-identical. Two INVIMA HTML captures differed only in the single reviewed per-request token field and one non-evidentiary footer image placeholder. Their raw hashes remain separate; neither token value nor HTML is retained. An online replay may accept a separately labeled render-equivalent result only after both exact field patterns and the normalized **entire remaining body** match the reviewed fingerprint; changing evidence text, the field shapes/cardinality or any other bytes fails. A further direct HTML capture passed this body check, and an unapproved render shape failed closed during an online retrieval. Use exact saved captures rather than relaxing the envelope. Offline replay requires one of the two exact raw HTML pins and all three other exact pins. The official PDFs and HTML are not republished or asserted broadly licensed; source links and attributed short factual metadata only (see [EOF site terms](https://www.eof.gr/oroi-xrisis/)). Failure to access exact originals is not a reason to promote another version.

## Replay and validation

Requires Python 3, Poppler `pdftotext`, and curl only for a fresh retrieval.

```sh
python -B lanes/f-h-i-j-eof-invima-lots/replay.py
python -B lanes/f-h-i-j-eof-invima-lots/replay.py --originals /path/to/four/reviewed/captures
python -B -m unittest discover -s lanes/f-h-i-j-eof-invima-lots -v
node --test tests/eof-invima-lot-notices-receipt.test.mjs
```

Tests cover the exact local authority link and dates, page-bound importer attribution, wrong lot/label/action and REF leakage, and changed or additional non-evidence fields. No source appendix, repost, original technical prose, or expanded cohort is admitted. A later app reader requires separate scope approval and a minimum metadata projection.
