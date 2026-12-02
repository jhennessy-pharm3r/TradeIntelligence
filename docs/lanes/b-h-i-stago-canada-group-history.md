# B/H/I: Stago Canada's reported organizational history

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7334709579) · branch `dot/stago-canada-reported-group-history` · source-only, no deployment.

Three original corporate statement locators from one first-party publisher. The [Stago history](https://webca.stago.com/en/about-stago/stago-the-coagulation-company/stago-history/) reports that Stago Canada was established in **2008**, year precision only. The corporate About subsection of a [July 4, 2016 Stago release](https://webca.stago.com/en/products-services/new-products/detail/article/diagnostica-stago-announces-canadian-launch-of-its-second-max-generation-analyzer-the-sta-r-maxr/) calls it a Canadian **affiliate** of the French Diagnostica Stago company. An [undated corporate profile](https://webca.stago.com/en/about-stago/stago-the-coagulation-company/) captured on December 2, 2026 calls it a Canadian **subsidiary**. The version spelled with alternate French/English punctuation is kept as printed on each source.

These statements do not establish an incorporation day, government registration number, an exact ownership interval or percentage, legal conversion, current status, or a verified immediate equity holder. The two relationship terms are not reconciled into a merger, authorization, commerce, shipment, physical premises, legal name normalization or a third-party relationship. This evidence belongs in Organization under issuer-reported corporate history, not Trading Partners. No product launch, clinical, technical, performance/availability information, phone, addresses, contact details, images, original pages or substantive source prose are retained. No whole-document reuse rights claimed.

## Replay

[Receipt](../../lanes/b-h-i-stago-canada/receipt.json) pins three ordinary public HTML responses, their lengths and original-byte hashes. Use the exact URLs and file names, temporarily outside Git; match the corporate locator on the dated publication without following or extracting its product links/technical contents. An altered website wrapper or wording requires separate review.

```sh
lane=lanes/b-h-i-stago-canada
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
STAGO_CANADA_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

Three corporate observations, one subject as described, zero legally verified status or ownership conclusions, zero app records admitted. Four focused tests, including exact original replay. Next: independent check of the selected original bytes; then consider a bounded Organization supporting view before broader official company-register confirmation.
