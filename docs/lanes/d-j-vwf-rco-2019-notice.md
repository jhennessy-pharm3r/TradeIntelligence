# STA VWF:RCo: dated manufacturer field notice

[Swissmedic hosts the original manufacturer notice, PDF page 1](https://fsca.swissmedic.ch/mep/api/publications/Vk_20190129_02/documents/1#page=1). The letter is dated January 28, 2019 and identifies manufacturer action RC-18-0003, STA VWF:RCo reference 01191 and four lots: 202469, 202470, 202473 and 202474. The manufacturer described a test result issue and revised the instructions for use. The letter date is not a Swiss publication or legal effective date, and the notice is not evidence of a product withdrawal or current distribution.

The [verification receipt](../../lanes/d-j-vwf-rco-2019-notice/receipt.json) retains the original hash and lot-level expiry dates. Two ordinary direct downloads matched in full. An apparent Polish version remains an indexed lead: the direct URL returned HTML rather than the original PDF. The [openFDA device recall and enforcement queries](../../lanes/d-j-vwf-rco-2019-notice/receipt.json) did not establish a matching U.S. record. The broader lot searches returned nine recall results and one enforcement result, all unrelated Boston Scientific records. A lot number alone is not a product identifier. These search results cannot exclude U.S. distribution. No shipment, buyer, lot quantities, current regulatory status, app or FDA record-count changes are inferred.

Only factual identifiers and provenance are recorded. The original PDF, contact details and use instructions are not reproduced. To replay with Python and Poppler's pdftotext installed:

```sh
python -B lanes/d-j-vwf-rco-2019-notice/replay.py /path/to/original.pdf
python -B -m unittest discover -s lanes/d-j-vwf-rco-2019-notice -v
```
