# Bounded FDA medical-device import alert heading screen

On 2026-12-11 UTC, two ordinary captures of the FDA’s numerical alert index and each of five explicitly listed alerts matched byte-for-byte. The supplied source metadata records the index date for each alert, not the date a named firm was listed.

| FDA alert | Index revision date as printed | Red List firm heading observations |
| --- | --- | ---: |
| [89-04](https://www.accessdata.fda.gov/cms_IA/importalert_241.html) | 2026-11-20 | 180 |
| [89-08](https://www.accessdata.fda.gov/cms_IA/importalert_244.html) | 2026-11-10 | 1,055 |
| [89-16](https://www.accessdata.fda.gov/cms_IA/importalert_601.html) | 2026-12-07 | 6 |
| [89-17](https://www.accessdata.fda.gov/cms_IA/importalert_1156.html) | 2026-05-05 | 13 |
| [99-34](https://www.accessdata.fda.gov/cms_IA/importalert_1125.html) | 2026-12-01 | 73 |

The bounded screen did not find any of the 16 included name terms among 1,327 displayed Red List headings. Some headings repeat within or between lists, so the count is not a count of distinct companies. Terms include historical names and research leads; their inclusion is not a corporate identity or current ownership finding. The previously screened 89-16 list is shown again as a source witness, not a new list or finding.

This result does not verify FEI identity or match all suppliers, legal names, products, periods, or regulatory requirements. It is not evidence of no FDA activity, unrestricted trade, accepted shipment, or any current legal conclusion. It does not add or modify public findings, maps, downloads, or an in-app regulatory assessment.

Replay with Python 3 and lxml against the original double captures: `python -B replay.py CAPTURE_DIRECTORY --expect receipt.json`. The receipt supplies exact FDA URLs, HTTP-bound byte counts, and SHA-256. Originals are not republished.
